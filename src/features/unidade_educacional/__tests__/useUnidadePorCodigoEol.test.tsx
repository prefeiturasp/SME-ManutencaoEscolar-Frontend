import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useUnidadePorCodigoEol } from "../hooks/useUnidadePorCodigoEol";
import { buscarUnidadePorCodigoEolAction } from "../services/buscarUnidadePorCodigoEol.api";

vi.mock("../services/buscarUnidadePorCodigoEol.api", () => ({
  buscarUnidadePorCodigoEolAction: vi.fn(),
}));

it("só consulta a unidade quando há código EOL", async () => {
  const buscar = vi.mocked(buscarUnidadePorCodigoEolAction);
  buscar.mockResolvedValueOnce({
    id: 1,
    uuid: "ue-1",
    codigo_eol: "123",
    nome: "Escola",
    status: true,
    responsaveis: [],
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result, rerender } = renderHook(({ codigo }) => useUnidadePorCodigoEol(codigo), {
    initialProps: { codigo: "" },
    wrapper,
  });
  expect(buscar).not.toHaveBeenCalled();
  rerender({ codigo: "123" });
  await waitFor(() => expect(result.current.data?.uuid).toBe("ue-1"));
  expect(buscar).toHaveBeenCalledWith("123");
});
