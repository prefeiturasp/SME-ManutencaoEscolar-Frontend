import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import type { LoginUser } from "@/features/login/types/login.types";
import { AnalisarSolicitacaoPorPerfil } from "../components/form/compartilhados/AnalisarSolicitacaoPorPerfil";

const { buscar, aprovar, push, sucesso } = vi.hoisted(() => ({
  buscar: vi.fn(),
  aprovar: vi.fn(),
  push: vi.fn(),
  sucesso: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/ui/toast-custom", () => ({ toastSucesso: sucesso }));
vi.mock("../services/aprovarSolicitacaoSme.api", () => ({ aprovarSolicitacaoSmeAction: aprovar }));
vi.mock("../services/buscarSolicitacaoManutencao.api", () => ({
  buscarSolicitacaoManutencaoAction: buscar,
}));
vi.mock("../components/form/compartilhados/DetalhesSolicitacaoManutencao", () => ({
  DetalhesSolicitacaoManutencao: () => <p>Detalhes exibidos</p>,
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
      decisao: "aprovada_gme_sme",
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
