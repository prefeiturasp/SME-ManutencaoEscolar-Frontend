import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { useRevisarSolicitacaoDre } from "../hooks/useRevisarSolicitacaoDre";
import { revisarSolicitacaoDreAction } from "../services/revisarSolicitacaoDre.api";

vi.mock("../services/revisarSolicitacaoDre.api", () => ({ revisarSolicitacaoDreAction: vi.fn() }));

const dados = {
  uuid: "sol1",
  situacao: "necessidade_revisao_ue" as const,
  observacoes: "Detalhar o reparo.",
  data_alteracao: "2026-11-23T12:00:00.000Z",
};

function preparar() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidar = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { ...renderHook(() => useRevisarSolicitacaoDre(), { wrapper }), invalidar };
}

it("invalida a listagem quando a devolução é realizada", async () => {
  vi.mocked(revisarSolicitacaoDreAction).mockResolvedValueOnce({
    success: true,
    data: {
      dados: {
        uuid: "analise1",
        perfil: "dre",
        situacao: dados.situacao,
        observacoes: dados.observacoes,
        data_alteracao: dados.data_alteracao,
      },
      detail: "Devolvida.",
    },
  });
  const { result, invalidar } = preparar();
  await act(async () => {
    await result.current.mutateAsync(dados);
  });
  expect(revisarSolicitacaoDreAction).toHaveBeenCalledWith(dados, expect.anything());
  expect(invalidar).toHaveBeenCalledWith({
    queryKey: ["solicitacoes-manutencao"],
    refetchType: "none",
  });
});

it("não invalida a listagem quando a API recusa a devolução", async () => {
  vi.mocked(revisarSolicitacaoDreAction).mockResolvedValueOnce({
    success: false,
    error: "api-error",
    title: "Erro",
    message: "Devolução recusada.",
  });
  const { result, invalidar } = preparar();
  await act(async () => {
    await result.current.mutateAsync(dados);
  });
  expect(invalidar).not.toHaveBeenCalled();
});

it("registra e propaga erros inesperados", async () => {
  const erro = new Error("Sessão expirada");
  vi.mocked(revisarSolicitacaoDreAction).mockRejectedValueOnce(erro);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const { result, invalidar } = preparar();
    await act(async () => {
      await expect(result.current.mutateAsync(dados)).rejects.toBe(erro);
    });
    expect(log).toHaveBeenCalledWith("Erro ao devolver solicitação para revisão:", erro);
    expect(invalidar).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});
