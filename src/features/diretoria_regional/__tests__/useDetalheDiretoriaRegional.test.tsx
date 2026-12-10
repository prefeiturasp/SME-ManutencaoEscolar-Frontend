import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useDetalheDiretoriaRegional } from "../hooks/useDetalheDiretoriaRegional";
import { buscarDiretoriaRegionalAction } from "../service/buscarDiretoriaRegional.api";

vi.mock("../service/buscarDiretoriaRegional.api", () => ({
  buscarDiretoriaRegionalAction: vi.fn(),
}));

it("consulta a diretoria pelo ID e não consulta automaticamente sem ID", async () => {
  const buscar = vi.mocked(buscarDiretoriaRegionalAction);
  buscar.mockResolvedValue({
    id: 3,
    codigo: "108500",
    nome: "DRE",
    nome_curto: "DRE",
    abreviacao: "DRE",
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result, rerender } = renderHook(
    ({ id }: { id?: string }) => useDetalheDiretoriaRegional(id),
    { initialProps: { id: undefined as string | undefined }, wrapper },
  );
  expect(buscar).not.toHaveBeenCalled();
  await result.current.refetch();
  expect(buscar).toHaveBeenCalledWith("");
  rerender({ id: "3" });
  await waitFor(() => expect(buscar).toHaveBeenCalledWith("3"));
});
