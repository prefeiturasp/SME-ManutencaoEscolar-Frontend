import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import axios from "axios";
import { expect, it, vi } from "vitest";
import { criarSolicitacaoDreAction } from "../services/criarSolicitacaoDre.api";

vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));
const requisicao = vi.mocked(requisicaoAutenticada);

it.each([false, true])("envia a solicitação da DRE para a UE com enviar=%s", async (enviar) => {
  requisicao.mockResolvedValueOnce({ codigo: "SOL-003" });
  await criarSolicitacaoDreAction({
    unidade_educacional: "ue-uuid",
    servidor_responsavel_ue: "servidor-uuid",
    tipo_atendimento: "comum",
    servicos: [],
    enviar,
  });
  const chamada = requisicao.mock.calls.at(-1)?.[0];
  expect(chamada?.url).toBe(`/solicitacoes-manutencao/solicitacao-dre/${enviar ? "?enviar=true" : ""}`);
  const payload = chamada?.data as FormData;
  expect(payload.get("unidade_educacional")).toBe("ue-uuid");
  expect(payload.get("servidor_responsavel_ue")).toBe("servidor-uuid");
  expect(payload.has("diretoria_regional")).toBe(false);
});

it("não envia responsável em uma solicitação da própria DRE", async () => {
  requisicao.mockResolvedValueOnce({ codigo: "SOL-004" });
  await criarSolicitacaoDreAction({
    diretoria_regional: "108500",
    servidor_responsavel_ue: "servidor-uuid",
    tipo_atendimento: "comum",
    servicos: [],
  });
  const payload = requisicao.mock.calls.at(-1)?.[0].data as FormData;
  expect(payload.has("servidor_responsavel_ue")).toBe(false);
});

it("envia o formulário para a criação da solicitação DRE", async () => {
  requisicao.mockResolvedValueOnce({ codigo: "SOL-001" });
  const dados = {
    enviar: true,
    diretoria_regional: "108500",
    tipo_atendimento: "comum" as const,
    informacoes_adicionais: "Observação",
    servicos: [
      {
        servico: "outros",
        servico_especifico: "Pintura",
        local_reparo: "Sala",
        descricao: "Reparo",
        arquivos: [
          { arquivo: [new File(["imagem"], "foto.png", { type: "image/png" })] as [File] },
        ],
      },
    ],
  };
  expect(await criarSolicitacaoDreAction(dados)).toEqual({ success: true, codigo: "SOL-001" });
  expect(requisicao).toHaveBeenCalledWith({
    method: "POST",
    url: "/solicitacoes-manutencao/solicitacao-dre/?enviar=true",
    data: expect.any(FormData),
    headers: { "Content-Type": "multipart/form-data" },
  });
  const payload = requisicao.mock.calls.at(-1)?.[0].data as FormData;
  expect(payload.get("diretoria_regional")).toBe("108500");
  expect(payload.has("unidade_educacional")).toBe(false);
  expect(payload.get("tipo_atendimento")).toBe("comum");
  expect(payload.get("informacoes_adicionais")).toBe("Observação");
  expect(payload.get("servicos[0]servico_especifico")).toBe("Pintura");
  expect(payload.get("servicos[0]local_reparo")).toBe("Sala");
  expect(payload.get("servicos[0]descricao")).toBe("Reparo");
  expect(payload.get("servicos[0]arquivos[0]arquivo")).toBeInstanceOf(File);
});

it("envia somente o serviço selecionado quando não é outros", async () => {
  requisicao.mockResolvedValueOnce({ codigo: "SOL-002" });
  await criarSolicitacaoDreAction({
    diretoria_regional: "108500",
    tipo_atendimento: "urgente",
    informacoes_adicionais: "Reparo prioritário.",
    servicos: [
      {
        servico: "3f8e8e8e-0c9c-4da3-ac4c-23456789abcd",
        servico_especifico: "Troca de disjuntor",
        local_reparo: "Cozinha",
        descricao: "Disjuntor desarmando constantemente.",
        arquivos: [{ arquivo: [new File(["imagem"], "foto.png", { type: "image/png" })] }],
      },
    ],
  });
  const chamada = requisicao.mock.calls.at(-1)?.[0];
  expect(chamada?.url).toBe("/solicitacoes-manutencao/solicitacao-dre/");
  const payload = chamada?.data as FormData;
  expect(payload.get("servicos[0]servico")).toBe("3f8e8e8e-0c9c-4da3-ac4c-23456789abcd");
  expect(payload.has("servicos[0]servico_especifico")).toBe(false);
  expect(payload.get("servicos[0]arquivos[0]arquivo")).toBeInstanceOf(File);
});

it("retorna o erro da API e propaga falhas inesperadas", async () => {
  const erro = new axios.AxiosError("Falha");
  Object.assign(erro, { response: { status: 400, data: { detail: "Dados inválidos." } } });
  requisicao.mockRejectedValueOnce(erro);
  const dados = { diretoria_regional: "108500", tipo_atendimento: "comum" as const, servicos: [] };
  expect(await criarSolicitacaoDreAction(dados)).toMatchObject({
    success: false,
    message: "Dados inválidos.",
    status: 400,
  });
  requisicao.mockRejectedValueOnce(new Error("Sessão expirada"));
  await expect(criarSolicitacaoDreAction(dados)).rejects.toThrow("Sessão expirada");
});
