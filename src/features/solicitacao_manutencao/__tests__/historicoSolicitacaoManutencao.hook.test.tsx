import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useHistoricoSolicitacaoManutencao } from "../hooks/useHistoricoSolicitacaoManutencao";

const action = vi.hoisted(() => vi.fn());
vi.mock("../services/historicoSolicitacaoManutencao.api", () => ({
  listarHistoricoSolicitacaoManutencaoAction: action,
}));

it("busca o histórico da solicitação", async () => {
  action.mockResolvedValue([{ uuid: "h1" }]);
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useHistoricoSolicitacaoManutencao("s1"), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(action).toHaveBeenCalledWith("s1");
});
