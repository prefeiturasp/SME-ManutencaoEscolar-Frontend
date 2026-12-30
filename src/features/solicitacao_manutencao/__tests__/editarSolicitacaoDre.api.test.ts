import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { beforeEach, expect, it, vi } from "vitest";
import { editarSolicitacaoDreAction } from "../services/editarSolicitacaoDre.api";
import type { EditarSolicitacaoDreParams } from "../types/solicitacaoManutencao.types";

vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));
const requisicao = vi.mocked(requisicaoAutenticada);
const dados: EditarSolicitacaoDreParams = {
  uuid: "s/1",
  unidade_educacional: "ue1",
  servidor_responsavel_ue: "responsavel1",
  tipo_atendimento: "comum",
  servicos: [
    {
      uuid: "servico1",
      servico: "outros",
      servico_especifico: "Reparo",
      local_reparo: "Sala",
      descricao: "Conserto",
      arquivos: [{ uuid: "anexo1" }, { arquivo: [new File(["foto"], "foto.jpg")] }],
    },
  ],
};
beforeEach(() => {
  vi.clearAllMocks();
  requisicao.mockResolvedValue({ codigo: "001" });
});
it.each([false, true])("edita solicitação para UE com envio=%s", async (enviar) => {
  expect(await editarSolicitacaoDreAction({ ...dados, enviar })).toEqual({
    success: true,
    codigo: "001",
  });
  const chamada = requisicao.mock.calls[0][0];
  expect(chamada.method).toBe("PUT");
  expect(chamada.url).toBe(
    `/solicitacoes-manutencao/editar-solicitacao-dre/s%2F1/${enviar ? "?enviar=true" : ""}`,
  );
  const corpo = chamada.data as FormData;
  expect(corpo.get("unidade_educacional")).toBe("ue1");
  expect(corpo.get("servidor_responsavel_ue")).toBe("responsavel1");
  expect(corpo.has("devolutiva")).toBe(false);
  expect(corpo.get("servicos[0]uuid")).toBe("servico1");
  expect(corpo.get("servicos[0]servico")).toBe("");
  expect(corpo.get("servicos[0]servico_especifico")).toBe("Reparo");
  expect(corpo.get("servicos[0]arquivos[0]uuid")).toBe("anexo1");
  expect((corpo.get("servicos[0]arquivos[1]arquivo") as File).name).toBe("foto.jpg");
});
it("inclui a devolutiva no formulário de reenvio da DRE", async () => {
  await editarSolicitacaoDreAction({ ...dados, enviar: true, devolutiva: "Revisão concluída" });
  const chamada = requisicao.mock.calls[0][0];
  expect(chamada.url).toBe("/solicitacoes-manutencao/editar-solicitacao-dre/s%2F1/?enviar=true");
  expect((chamada.data as FormData).get("devolutiva")).toBe("Revisão concluída");
  expect((chamada.data as FormData).has("justificativa")).toBe(false);
});
it("envia dados da DRE sem unidade", async () => {
  await editarSolicitacaoDreAction({
    uuid: "1",
    diretoria_regional: "123",
    tipo_atendimento: "comum",
    servicos: dados.servicos,
  });
  const corpo = requisicao.mock.calls[0][0].data as FormData;
  expect(corpo.get("diretoria_regional")).toBe("123");
  expect(corpo.has("unidade_educacional")).toBe(false);
  expect(corpo.has("servidor_responsavel_ue")).toBe(false);
});
it("envia serviço novo do catálogo sem UUID e sem descrição específica", async () => {
  await editarSolicitacaoDreAction({
    uuid: "1",
    diretoria_regional: "123",
    tipo_atendimento: "comum",
    informacoes_adicionais: "Observação",
    servicos: [
      { servico: "catalogo", local_reparo: "Sala", descricao: "Reparo", arquivos: [] },
      { servico: "outros", local_reparo: "Pátio", descricao: "Reparo", arquivos: [] },
    ],
  });
  const corpo = requisicao.mock.calls[0][0].data as FormData;
  expect(corpo.has("servicos[0]uuid")).toBe(false);
  expect(corpo.get("servicos[0]servico")).toBe("catalogo");
  expect(corpo.get("servicos[0]servico_especifico")).toBe("");
  expect(corpo.get("informacoes_adicionais")).toBe("Observação");
  expect(corpo.get("servicos[1]servico")).toBe("");
});
it("retorna erros da API e propaga erros inesperados", async () => {
  requisicao.mockRejectedValueOnce(
    Object.assign(new Error("Inválido"), {
      isAxiosError: true,
      response: { status: 400, data: { detail: "Dados inválidos." } },
    }),
  );
  expect(await editarSolicitacaoDreAction(dados)).toEqual(
    expect.objectContaining({ success: false, status: 400 }),
  );
  requisicao.mockRejectedValueOnce(new Error("Sem conexão"));
  await expect(editarSolicitacaoDreAction(dados)).rejects.toThrow("Sem conexão");
});
