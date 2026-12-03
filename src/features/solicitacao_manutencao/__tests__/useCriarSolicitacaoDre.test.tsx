import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useCriarSolicitacaoDre } from "../hooks/useCriarSolicitacaoDre";
import { criarSolicitacaoDreAction } from "../services/criarSolicitacaoDre.api";

vi.mock("../services/criarSolicitacaoDre.api", () => ({ criarSolicitacaoDreAction: vi.fn() }));

it.each([true, false])("invalida a lista somente em caso de sucesso: %s", async (sucesso) => {
  const client = new QueryClient();
  const invalidar = vi.spyOn(client, "invalidateQueries");
  vi.mocked(criarSolicitacaoDreAction).mockResolvedValueOnce(
    sucesso
      ? { success: true, codigo: "001" }
      : { success: false, error: "api-error", title: "Erro", message: "Falha" },
  );
  const { result } = renderHook(() => useCriarSolicitacaoDre(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  const dados = { diretoria_regional: "108500", tipo_atendimento: "comum" as const, servicos: [] };
  await act(async () => {
    await result.current.mutateAsync(dados);
  });
  expect(criarSolicitacaoDreAction).toHaveBeenCalledWith(dados, expect.anything());
  if (sucesso) expect(invalidar).toHaveBeenCalledWith({ queryKey: ["solicitacoes-manutencao"] });
  else expect(invalidar).not.toHaveBeenCalled();
  client.clear();
});
