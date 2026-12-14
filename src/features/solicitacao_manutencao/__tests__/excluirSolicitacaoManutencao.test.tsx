import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ExcluirSolicitacaoManutencaoModal } from "../components/form/ue/ExcluirSolicitacaoManutencaoModal";
import { excluirSolicitacaoManutencaoAction } from "../services/excluirSolicitacaoManutencao.api";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), sucesso: vi.fn(), erro: vi.fn() }));
vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("@/components/ui/toast-custom", () => ({
  toastSucesso: mocks.sucesso,
  toastErro: mocks.erro,
}));

beforeEach(() => vi.clearAllMocks());

it("envia DELETE com UUID codificado para a rota da UE", async () => {
  vi.mocked(requisicaoAutenticada).mockResolvedValueOnce(undefined);
  await excluirSolicitacaoManutencaoAction("sol/1");
  expect(requisicaoAutenticada).toHaveBeenCalledWith({
    method: "DELETE",
    url: "/solicitacoes-manutencao/deletar-solicitacao-ue/sol%2F1/",
  });
});

it.each([true, false])("confirma a exclusão e trata o resultado: sucesso=%s", async (sucesso) => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidar = vi.spyOn(client, "invalidateQueries");
  if (sucesso) vi.mocked(requisicaoAutenticada).mockResolvedValueOnce(undefined);
  else vi.mocked(requisicaoAutenticada).mockRejectedValueOnce(new Error("Falha"));
  render(
    <QueryClientProvider client={client}>
      <ExcluirSolicitacaoManutencaoModal uuid="sol1" />
    </QueryClientProvider>,
  );
  const usuario = userEvent.setup();
  await usuario.click(screen.getByRole("button", { name: "Excluir solicitação" }));
  expect(requisicaoAutenticada).not.toHaveBeenCalled();
  const dialogo = screen.getByRole("alertdialog", { name: "Excluir solicitação?" });
  expect(dialogo).toHaveTextContent(
    "Todas as informações e imagens anexadas serão excluídas permanentemente. Essa ação não pode ser desfeita. Deseja continuar?",
  );
  await usuario.click(within(dialogo).getByRole("button", { name: "Excluir solicitação" }));
  if (sucesso) {
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/solicitacao_manutencao"));
    expect(invalidar).toHaveBeenCalledWith({
      queryKey: ["solicitacoes-manutencao"],
      refetchType: "none",
    });
    expect(mocks.sucesso).toHaveBeenCalled();
  } else {
    await waitFor(() => expect(mocks.erro).toHaveBeenCalled());
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(invalidar).not.toHaveBeenCalled();
  }
});
