import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useEditarSolicitacaoDre } from "../hooks/useEditarSolicitacaoDre";
import { editarSolicitacaoDreAction } from "../services/editarSolicitacaoDre.api";

vi.mock("../services/editarSolicitacaoDre.api", () => ({ editarSolicitacaoDreAction: vi.fn() }));
it("envia os dados e invalida a lista após o sucesso", async () => {
  vi.mocked(editarSolicitacaoDreAction).mockResolvedValue({ success: true, codigo: "1" });
  const client = new QueryClient();
  const invalidar = vi.spyOn(client, "invalidateQueries");
  const { result } = renderHook(() => useEditarSolicitacaoDre(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  const dados = {
    uuid: "1",
    diretoria_regional: "123",
    tipo_atendimento: "comum",
    servicos: [],
    enviar: true,
  };
  await act(async () => {
    await result.current.mutateAsync(dados);
  });
  expect(editarSolicitacaoDreAction).toHaveBeenCalledWith(dados, expect.anything());
  expect(invalidar).toHaveBeenCalledWith({
    queryKey: ["solicitacoes-manutencao"],
    refetchType: "none",
  });
  client.clear();
});
it("não invalida a lista quando a API retorna erro", async () => {
  const erro = {
    success: false,
    error: "api-error",
    title: "Erro",
    message: "Dados inválidos",
    status: 400,
  } as const;
  vi.mocked(editarSolicitacaoDreAction).mockResolvedValueOnce(erro);
  const client = new QueryClient();
  const invalidar = vi.spyOn(client, "invalidateQueries");
  const { result } = renderHook(() => useEditarSolicitacaoDre(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  await act(async () => {
    expect(
      await result.current.mutateAsync({
        uuid: "1",
        diretoria_regional: "123",
        tipo_atendimento: "comum",
        servicos: [],
      }),
    ).toEqual(erro);
  });
  expect(invalidar).not.toHaveBeenCalled();
  client.clear();
});
