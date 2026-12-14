import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { EnviarSolicitacaoGmeSmeListaModal } from "../components/list/EnviarSolicitacaoGmeSmeListaModal";
import { ConfirmDialog } from "@/components/ui/confirmaDialogo";

vi.mock("@/components/ui/confirmaDialogo", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/components/ui/confirmaDialogo")>();
  return { ...original, ConfirmDialog: vi.fn(original.ConfirmDialog) };
});

const mocks = vi.hoisted(() => ({
  buscar: vi.fn(),
  editar: vi.fn(),
  push: vi.fn(),
  fechar: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/components/ui/toast-custom", () => ({ toastSucesso: vi.fn() }));
vi.mock("../services/buscarSolicitacaoManutencao.api", () => ({
  buscarSolicitacaoManutencaoAction: mocks.buscar,
}));
vi.mock("../services/editarSolicitacaoDre.api", () => ({
  editarSolicitacaoDreAction: mocks.editar,
}));

function detalhe() {
  return {
    uuid: "sol1",
    codigo: "58",
    situacao: "nao_enviado_gme_sme",
    tipo_atendimento: "comum",
    unidade_educacional: { uuid: "ue1" },
    servidor_responsavel_ue: { uuid: "r1", nome: "Maria" },
    diretoria_regional: null,
    informacoes_adicionais: "Observação",
    servicos: [
      {
        uuid: "sv1",
        servico_uuid: "tipo1",
        servico_especifico: "",
        local_reparo: "Sala",
        descricao: "Reparo",
        arquivos: [{ uuid: "foto1", arquivo: "/foto.jpg" }],
      },
    ],
  };
}
function preparar() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <EnviarSolicitacaoGmeSmeListaModal uuid="sol1" onFechar={mocks.fechar} />
    </QueryClientProvider>,
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.buscar.mockResolvedValue(detalhe());
  mocks.editar.mockResolvedValue({ success: true, codigo: "58" });
});

it("confirma e envia os dados salvos de uma UE para GME/SME", async () => {
  preparar();
  const modal = within(
    screen.getByRole("alertdialog", { name: "Envio de solicitação para GME/SME" }),
  );
  const botao = modal.getByRole("button", { name: "Enviar para GME/SME" });
  await waitFor(() => expect(botao).toBeEnabled());
  await userEvent.click(botao);
  await waitFor(() => expect(mocks.fechar).toHaveBeenCalled());
  expect(mocks.editar).toHaveBeenCalledWith(
    expect.objectContaining({
      uuid: "sol1",
      enviar: true,
      unidade_educacional: "ue1",
      servidor_responsavel_ue: "r1",
      servicos: [expect.objectContaining({ uuid: "sv1", arquivos: [{ uuid: "foto1" }] })],
    }),
    expect.anything(),
  );
});
it("envia solicitação da própria DRE com o código recebido no detalhe", async () => {
  mocks.buscar.mockResolvedValue({
    ...detalhe(),
    unidade_educacional: null,
    diretoria_regional: { codigo: "108500" },
    servidor_responsavel_ue: null,
  });
  preparar();
  const botao = screen.getByRole("button", { name: "Enviar para GME/SME" });
  await waitFor(() => expect(botao).toBeEnabled());
  await userEvent.click(botao);
  await waitFor(() => expect(mocks.editar).toHaveBeenCalled());
  expect(mocks.editar).toHaveBeenCalledWith(
    expect.objectContaining({ diretoria_regional: "108500", enviar: true }),
    expect.anything(),
  );
});
it("bloqueia o envio se a situação mudou", async () => {
  mocks.buscar.mockResolvedValue({ ...detalhe(), situacao: "aguardando_analise_gme_sme" });
  preparar();
  expect(await screen.findByRole("alert")).toHaveTextContent("Revise as informações");
  expect(screen.getByRole("button", { name: "Enviar para GME/SME" })).toBeDisabled();
});
it("mostra erro de envio e permite tentar novamente", async () => {
  mocks.editar.mockResolvedValueOnce({
    success: false,
    title: "Erro",
    message: "Solicitação indisponível",
  });
  preparar();
  const botao = screen.getByRole("button", { name: "Enviar para GME/SME" });
  await waitFor(() => expect(botao).toBeEnabled());
  await userEvent.click(botao);
  expect(await screen.findByRole("alert")).toHaveTextContent("Solicitação indisponível");
  await userEvent.click(botao);
  await waitFor(() => expect(mocks.fechar).toHaveBeenCalled());
});

it("abre a visualização ao revisar as informações", async () => {
  preparar();
  await userEvent.click(screen.getByRole("button", { name: "Revisar informações" }));
  expect(mocks.push).toHaveBeenCalledWith("/solicitacao_manutencao/visualizar/sol1");
});
it("permite tentar novamente ao falhar a consulta", async () => {
  mocks.buscar.mockReset().mockRejectedValueOnce(new Error("falha")).mockResolvedValue(detalhe());
  preparar();
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar");
  await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Enviar para GME/SME" })).toBeEnabled());
});
it("informa erro inesperado de envio e mantém o modal aberto", async () => {
  mocks.editar.mockRejectedValueOnce(new Error("falha"));
  preparar();
  const botao = screen.getByRole("button", { name: "Enviar para GME/SME" });
  await waitFor(() => expect(botao).toBeEnabled());
  await userEvent.click(botao);
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível enviar a solicitação");
  expect(mocks.fechar).not.toHaveBeenCalled();
});
it("usa o título quando o erro não tem mensagem", async () => {
  mocks.editar.mockResolvedValueOnce({ success: false, title: "Envio bloqueado", message: "" });
  preparar();
  const botao = screen.getByRole("button", { name: "Enviar para GME/SME" });
  await waitFor(() => expect(botao).toBeEnabled());
  await userEvent.click(botao);
  expect(await screen.findByRole("alert")).toHaveTextContent("Envio bloqueado");
});
it.each(["sem serviço", "sem anexo", "sem unidade ou diretoria"])("bloqueia envio com %s", async (cenario) => {
  const dados = detalhe();
  if (cenario === "sem serviço") dados.servicos = [];
  if (cenario === "sem anexo") dados.servicos[0].arquivos = [];
  if (cenario === "sem unidade ou diretoria") mocks.buscar.mockResolvedValue({ ...dados, unidade_educacional: null });
  else mocks.buscar.mockResolvedValue(dados);
  preparar();
  expect(await screen.findByRole("alert")).toHaveTextContent("Revise as informações");
  expect(screen.getByRole("button", { name: "Enviar para GME/SME" })).toBeDisabled();
});
it("envia outros serviços sem responsável e sem UUID existente", async () => {
  const dados = detalhe();
  mocks.buscar.mockResolvedValue({ ...dados, servidor_responsavel_ue: null, informacoes_adicionais: null,
    servicos: [{ ...dados.servicos[0], uuid: undefined, id: 7, servico_uuid: null, servico_especifico: "Reparo" }] });
  preparar();
  const botao = screen.getByRole("button", { name: "Enviar para GME/SME" });
  await waitFor(() => expect(botao).toBeEnabled());
  await userEvent.click(botao);
  await waitFor(() => expect(mocks.editar).toHaveBeenCalled());
  const payload = mocks.editar.mock.calls[0][0];
  expect(payload).not.toHaveProperty("servidor_responsavel_ue");
  expect(payload.servicos[0]).toMatchObject({ servico: "outros", servico_especifico: "Reparo" });
  expect(payload.servicos[0]).not.toHaveProperty("uuid");
});
it("envia serviço sem identificador e sem nome específico", async () => {
  const dados = detalhe();
  mocks.buscar.mockResolvedValue({ ...dados, servicos: [{ ...dados.servicos[0], uuid: undefined, servico_especifico: null }] });
  preparar();
  const botao = screen.getByRole("button", { name: "Enviar para GME/SME" });
  await waitFor(() => expect(botao).toBeEnabled());
  await userEvent.click(botao);
  await waitFor(() => expect(mocks.editar).toHaveBeenCalled());
  expect(mocks.editar.mock.calls[0][0].servicos[0]).toMatchObject({ servico: "tipo1", arquivos: [{ uuid: "foto1" }] });
  expect(mocks.editar.mock.calls[0][0].servicos[0]).not.toHaveProperty("uuid");
});
it("impede envios duplicados e fechamento enquanto envia", async () => {
  let concluir!: (resultado: { success: boolean; codigo: string }) => void;
  mocks.editar.mockReturnValueOnce(new Promise((resolve) => { concluir = resolve; }));
  preparar();
  await waitFor(() => expect(screen.getByRole("button", { name: "Enviar para GME/SME" })).toBeEnabled());
  const confirmar = vi.mocked(ConfirmDialog).mock.lastCall![0].onConfirm;
  act(() => { void confirmar(); void confirmar(); });
  await waitFor(() => expect(mocks.editar).toHaveBeenCalledTimes(1));
  act(() => { vi.mocked(ConfirmDialog).mock.lastCall![0].onOpenChange(true); vi.mocked(ConfirmDialog).mock.lastCall![0].onOpenChange(false); });
  expect(mocks.fechar).not.toHaveBeenCalled();
  await act(async () => concluir({ success: true, codigo: "58" }));
  await waitFor(() => expect(mocks.fechar).toHaveBeenCalled());
});
