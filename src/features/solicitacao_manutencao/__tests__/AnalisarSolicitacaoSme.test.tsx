import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import type { LoginUser } from "@/features/login/types/login.types";
import { AnalisarSolicitacaoPorPerfil } from "../components/form/compartilhados/AnalisarSolicitacaoPorPerfil";
import { AnalisarSolicitacaoManutencaoPage } from "../components/form/sme/AnalisarSolicitacaoManutencaoPage";
import { ConfirmarDecisaoSmeModal } from "../components/form/sme/ConfirmarDecisaoSmeModal";
import { ConfirmDialog } from "@/components/ui/confirmaDialogo";

const { buscar, aprovar, reprovar, revisar, push, sucesso } = vi.hoisted(() => ({
  buscar: vi.fn(),
  aprovar: vi.fn(),
  reprovar: vi.fn(),
  revisar: vi.fn(),
  push: vi.fn(),
  sucesso: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/ui/toast-custom", () => ({ toastSucesso: sucesso }));
vi.mock("@/components/ui/confirmaDialogo", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/components/ui/confirmaDialogo")>();
  return { ...original, ConfirmDialog: vi.fn(original.ConfirmDialog) };
});
vi.mock("../services/solicitarRevisaoSme.api", () => ({ solicitarRevisaoSmeAction: revisar }));
vi.mock("../services/reprovarSolicitacaoSme.api", () => ({
  reprovarSolicitacaoSmeAction: reprovar,
}));
vi.mock("../services/aprovarSolicitacaoSme.api", () => ({ aprovarSolicitacaoSmeAction: aprovar }));
vi.mock("../services/buscarSolicitacaoManutencao.api", () => ({
  buscarSolicitacaoManutencaoAction: buscar,
}));
vi.mock("../components/form/compartilhados/DetalhesSolicitacaoManutencao", () => ({
  DetalhesSolicitacaoManutencao: () => <p>Detalhes exibidos</p>,
}));
vi.mock("../hooks/useHistoricoSolicitacaoManutencao", () => ({
  useHistoricoSolicitacaoManutencao: () => ({ isPending: false, isError: false, data: [] }),
}));
vi.mock("../components/form/dre/AnalisarSolicitacaoManutencaoPage", () => ({
  AnalisarSolicitacaoManutencaoPage: () => <p>Análise DRE</p>,
}));
afterEach(() => useUsuarioStore.setState({ usuario: null }));
function renderizar(perfil: string) {
  useUsuarioStore.setState({ usuario: { perfil: { codigo: perfil } } as LoginUser });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AnalisarSolicitacaoPorPerfil uuid="sol1" />
    </QueryClientProvider>,
  );
}
it("abre o histórico na análise da SME", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  renderizar("SME");
  await userEvent.click(await screen.findByRole("button", { name: "Histórico da solicitação" }));
  expect(screen.getByText("Esta solicitação ainda não possui histórico.")).toBeInTheDocument();
});
it("abre a análise da SME e permite selecionar a decisão", async () => {
  buscar.mockResolvedValue({
    situacao: "aguardando_analise_gme_sme",
    criado_por_nome: "Maria",
    criado_em: "2026-10-07T11:25:06",
    atualizado_por_nome: "João",
    atualizado_em: "2026-10-21T11:34:01",
  });
  renderizar("SME");
  expect(await screen.findByRole("heading", { name: "Decisão da GME/SME" })).toBeInTheDocument();
  expect(buscar).toHaveBeenCalledWith("sol1");
  expect(screen.getByText("INSERIDO por Maria em 07/10/2026 às 11:25")).toBeInTheDocument();
  expect(screen.getByText("ALTERADO por João em 21/10/2026 às 11:34")).toBeInTheDocument();
  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  expect(screen.getByRole("option", { name: "Reprovado GME/SME" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "Necessidade de revisão (DRE)" })).toBeInTheDocument();
  await user.click(screen.getByRole("option", { name: "Aprovado GME/SME" }));
  expect(screen.getByRole("combobox", { name: "Situação" })).toHaveTextContent("Aprovado GME/SME");
  expect((screen.getByLabelText("Data de alteração") as HTMLInputElement).value).toMatch(
    /^\d{2}\/\d{2}\/\d{4}$/,
  );
});
it("mantém a análise da DRE para o perfil DRE", () => {
  renderizar("DRE");
  expect(screen.getByText("Análise DRE")).toBeInTheDocument();
});
it("aprova com observações após confirmação", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  aprovar.mockResolvedValue({ success: true, data: { detail: "Solicitação aprovada." } });
  renderizar("SME");
  expect(await screen.findByRole("button", { name: "Salvar" })).toBeDisabled();
  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Aprovado GME/SME" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  expect(screen.getByRole("button", { name: "Aprovar solicitação" })).toBeDisabled();
  await user.type(screen.getByLabelText("Observações"), "  Aprovação conferida  ");
  await user.click(screen.getByRole("button", { name: "Aprovar solicitação" }));
  expect(aprovar).toHaveBeenCalledWith(
    expect.objectContaining({
      uuid: "sol1",
      situacao: "aprovada_gme_sme",
      observacoes: "Aprovação conferida",
      data_alteracao: expect.any(String),
    }),
    expect.anything(),
  );
  await waitFor(() => expect(push).toHaveBeenCalledWith("/solicitacao_manutencao"));
});
it("mantém o modal aberto quando a aprovação é recusada", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  aprovar.mockResolvedValue({
    success: false,
    title: "Erro",
    message: "Solicitação indisponível.",
  });
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Aprovado GME/SME" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.type(screen.getByLabelText("Observações"), "Conferido");
  await user.click(screen.getByRole("button", { name: "Aprovar solicitação" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Solicitação indisponível.");
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
});
it("informa quando os dados de autoria não estão disponíveis", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  renderizar("SME");
  expect(
    await screen.findByText("INSERIDO por Não informado em Não informado"),
  ).toBeInTheDocument();
  expect(screen.getByText("ALTERADO por Não informado em Não informado")).toBeInTheDocument();
});
it("bloqueia a análise da SME fora da situação permitida", async () => {
  buscar.mockResolvedValue({ situacao: "aprovada_gme_sme" });
  renderizar("SME");
  expect(await screen.findByRole("alert")).toHaveTextContent("não está disponível para análise");
});

it("mostra erro inesperado na aprovação", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  aprovar.mockRejectedValueOnce(new Error("falha"));
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Aprovado GME/SME" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.type(screen.getByLabelText("Observações"), "Conferido");
  await user.click(screen.getByRole("button", { name: "Aprovar solicitação" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Não foi possível aprovar a solicitação",
  );
  await user.click(screen.getByRole("button", { name: "Voltar e revisar" }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
});
it("permite tentar novamente após erro ao carregar a solicitação", async () => {
  buscar
    .mockReset()
    .mockRejectedValueOnce(new Error("falha"))
    .mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  renderizar("SME");
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar");
  await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(await screen.findByRole("heading", { name: "Decisão da GME/SME" })).toBeInTheDocument();
});
it("restringe diretamente a tela de análise ao perfil SME", () => {
  useUsuarioStore.setState({ usuario: { perfil: { codigo: "UE" } } as LoginUser });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AnalisarSolicitacaoManutencaoPage uuid="sol1" />
    </QueryClientProvider>,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("apenas para a GME/SME");
});
it("valida observação vazia e permite fechar o modal", async () => {
  const fechar = vi.fn();
  render(
    <ConfirmarDecisaoSmeModal
      onFechar={fechar}
      onConfirmar={vi.fn()}
      processando={false}
      erro=""
    />,
  );
  const campo = screen.getByLabelText("Observações");
  await userEvent.click(campo);
  await userEvent.tab();
  expect(await screen.findByText("Campo obrigatório")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
  expect(fechar).toHaveBeenCalledOnce();
});

it("exibe o título quando a API retorna erro sem mensagem", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  aprovar.mockResolvedValueOnce({ success: false, title: "Aprovação bloqueada", message: "" });
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Aprovado GME/SME" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.type(screen.getByLabelText("Observações"), "Conferido");
  await user.click(screen.getByRole("button", { name: "Aprovar solicitação" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Aprovação bloqueada");
});
it("impede confirmações duplicadas e fechamento durante o envio", async () => {
  let concluir!: (resultado: { success: boolean; data: { detail: string } }) => void;
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  aprovar.mockReset().mockReturnValueOnce(
    new Promise((resolve) => {
      concluir = resolve;
    }),
  );
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Aprovado GME/SME" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.type(screen.getByLabelText("Observações"), "Conferido");
  const confirmar = vi.mocked(ConfirmDialog).mock.lastCall![0].onConfirm;
  await act(async () => {
    void confirmar();
    void confirmar();
  });
  await waitFor(() => expect(aprovar).toHaveBeenCalledTimes(1));
  act(() => {
    vi.mocked(ConfirmDialog).mock.lastCall![0].onOpenChange(true);
    vi.mocked(ConfirmDialog).mock.lastCall![0].onOpenChange(false);
  });
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  await act(async () => concluir({ success: true, data: { detail: "Aprovada" } }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
});

it("reprova com justificativa e redireciona após confirmação", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  aprovar.mockClear();
  push.mockClear();
  reprovar
    .mockReset()
    .mockResolvedValue({ success: true, data: { detail: "Solicitação reprovada." } });
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Reprovado GME/SME" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  expect(screen.getByRole("alertdialog", { name: "Reprovar solicitação" })).toBeInTheDocument();
  const botao = screen.getByRole("button", { name: "Reprovar solicitação" });
  expect(botao).toBeDisabled();
  await user.type(screen.getByLabelText("Justificativa"), "  Dados insuficientes  ");
  await user.click(botao);
  await waitFor(() =>
    expect(reprovar).toHaveBeenCalledWith(
      expect.objectContaining({
        uuid: "sol1",
        situacao: "reprovada_gme_sme",
        observacoes: "Dados insuficientes",
        data_alteracao: expect.any(String),
      }),
      expect.anything(),
    ),
  );
  expect(aprovar).not.toHaveBeenCalled();
  await waitFor(() => expect(push).toHaveBeenCalledWith("/solicitacao_manutencao"));
});

it("mantém a reprovação aberta e exibe erro da API", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  reprovar
    .mockReset()
    .mockResolvedValue({ success: false, title: "Erro", message: "Reprovação indisponível." });
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Reprovado GME/SME" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.type(screen.getByLabelText("Justificativa"), "Dados insuficientes");
  await user.click(screen.getByRole("button", { name: "Reprovar solicitação" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Reprovação indisponível.");
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
});

it("mostra erro inesperado ao reprovar e permite tentar novamente", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  reprovar
    .mockReset()
    .mockRejectedValueOnce(new Error("Falha inesperada"))
    .mockResolvedValueOnce({ success: true, data: { detail: "Solicitação reprovada." } });
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Reprovado GME/SME" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.type(screen.getByLabelText("Justificativa"), "Dados insuficientes");
  await user.click(screen.getByRole("button", { name: "Reprovar solicitação" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Não foi possível reprovar a solicitação",
  );
  await user.click(screen.getByRole("button", { name: "Reprovar solicitação" }));
  await waitFor(() => expect(reprovar).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
});

it("solicita revisão para DRE com justificativa", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  aprovar.mockClear();
  reprovar.mockClear();
  push.mockClear();
  revisar.mockReset().mockResolvedValue({ success: true, data: { detail: "Revisão solicitada." } });
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Necessidade de revisão (DRE)" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  expect(screen.getByRole("alertdialog", { name: "Solicitar revisão" })).toHaveTextContent(
    "A solicitação será devolvida à Diretoria Regional de Educação",
  );
  const botao = screen.getByRole("button", { name: "Devolver para DRE" });
  expect(botao).toBeDisabled();
  const campo = screen.getByLabelText("Justificativa");
  expect(campo).toHaveAttribute("placeholder", "Indique o que necessita ser alterado...");
  await user.type(campo, "  Corrigir os dados  ");
  await user.click(botao);
  await waitFor(() =>
    expect(revisar).toHaveBeenCalledWith(
      expect.objectContaining({
        uuid: "sol1",
        situacao: "necessidade_revisao_dre",
        observacoes: "Corrigir os dados",
        data_alteracao: expect.any(String),
      }),
      expect.anything(),
    ),
  );
  expect(aprovar).not.toHaveBeenCalled();
  expect(reprovar).not.toHaveBeenCalled();
  await waitFor(() => expect(push).toHaveBeenCalledWith("/solicitacao_manutencao"));
});

it("mantém a revisão aberta após erro e permite tentar novamente", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  revisar
    .mockReset()
    .mockResolvedValueOnce({ success: false, title: "Erro", message: "Solicitação indisponível." })
    .mockResolvedValueOnce({ success: true, data: { detail: "Revisão solicitada." } });
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Necessidade de revisão (DRE)" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.type(screen.getByLabelText("Justificativa"), "Corrigir dados");
  await user.click(screen.getByRole("button", { name: "Devolver para DRE" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Solicitação indisponível.");
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Devolver para DRE" }));
  await waitFor(() => expect(revisar).toHaveBeenCalledTimes(2));
});

it("informa erro inesperado ao solicitar revisão", async () => {
  buscar.mockResolvedValue({ situacao: "aguardando_analise_gme_sme" });
  revisar.mockReset().mockRejectedValueOnce(new Error("Falha"));
  renderizar("SME");
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Decisão da GME/SME" });
  await user.click(screen.getByRole("combobox", { name: "Situação" }));
  await user.click(screen.getByRole("option", { name: "Necessidade de revisão (DRE)" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.type(screen.getByLabelText("Justificativa"), "Corrigir dados");
  await user.click(screen.getByRole("button", { name: "Devolver para DRE" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Não foi possível solicitar a revisão",
  );
});
