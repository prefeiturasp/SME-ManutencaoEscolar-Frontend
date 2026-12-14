import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ExcluirSolicitacaoDreModal } from "../components/form/dre/ExcluirSolicitacaoDreModal";
import { excluirSolicitacaoDreAction } from "../services/excluirSolicitacaoDre.api";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), sucesso: vi.fn(), erro: vi.fn() }));
vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("@/components/ui/toast-custom", () => ({
  toastSucesso: mocks.sucesso,
  toastErro: mocks.erro,
}));

beforeEach(() => vi.clearAllMocks());

it("envia DELETE com UUID codificado para a rota da DRE", async () => {
  vi.mocked(requisicaoAutenticada).mockResolvedValueOnce(undefined);
  await excluirSolicitacaoDreAction("sol/1");
  expect(requisicaoAutenticada).toHaveBeenCalledWith({
    method: "DELETE",
    url: "/solicitacoes-manutencao/deletar-solicitacao-dre/sol%2F1/",
  });
});

function renderizar() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidar = vi.spyOn(client, "invalidateQueries");
  render(
    <QueryClientProvider client={client}>
      <ExcluirSolicitacaoDreModal uuid="sol1" />
    </QueryClientProvider>,
  );
  return invalidar;
}

it("abre a modal de confirmação e permite cancelar sem excluir", async () => {
  renderizar();
  const usuario = userEvent.setup();
  await usuario.click(screen.getByRole("button", { name: "Excluir" }));
  const dialogo = screen.getByRole("alertdialog", { name: "Confirmação de exclusão" });
  expect(dialogo).toHaveTextContent(
    "Deseja realmente excluir esta solicitação? Todas as informações e fotos anexadas serão removidas permanentemente. Esta ação não pode ser desfeita.",
  );
  await usuario.click(within(dialogo).getByRole("button", { name: "Cancelar" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  expect(requisicaoAutenticada).not.toHaveBeenCalled();
});

it.each([true, false])("confirma a exclusão e trata o resultado: sucesso=%s", async (sucesso) => {
  if (sucesso) vi.mocked(requisicaoAutenticada).mockResolvedValueOnce(undefined);
  else vi.mocked(requisicaoAutenticada).mockRejectedValueOnce(new Error("Falha"));
  const invalidar = renderizar();
  const usuario = userEvent.setup();
  await usuario.click(screen.getByRole("button", { name: "Excluir" }));
  const dialogo = screen.getByRole("alertdialog", { name: "Confirmação de exclusão" });
  await usuario.click(within(dialogo).getByRole("button", { name: "Excluir Solicitação" }));
  if (sucesso) {
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/solicitacao_manutencao"));
    expect(invalidar).toHaveBeenCalledWith({
      queryKey: ["solicitacoes-manutencao"],
      refetchType: "none",
    });
    expect(mocks.sucesso).toHaveBeenCalledWith({
      titulo: "Sucesso!",
      descricao: "A solicitação foi excluída com sucesso.",
    });
  } else {
    await waitFor(() => expect(mocks.erro).toHaveBeenCalled());
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(invalidar).not.toHaveBeenCalled();
  }
});
