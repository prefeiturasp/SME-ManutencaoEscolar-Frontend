import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import {
  INTERVALO_ATUALIZACAO_MS,
  useExcluirNotificacoes,
  useMarcarNotificacoesComoLidas,
  useNotificacao,
  useNotificacoes,
  useOpcoesNotificacoes,
  useQuantidadeNotificacoesNaoLidas,
} from "../hooks/useNotificacoes";
import * as api from "../services/notificacoes.api";

vi.mock("../services/notificacoes.api");

function criar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

it("consulta lista, opções e quantidade de não lidas", async () => {
  const { wrapper } = criar();
  vi.mocked(api.listarNotificacoesAction).mockResolvedValue({
    count: 0,
    next: null,
    previous: null,
    results: [],
  });
  vi.mocked(api.listarOpcoesNotificacoesAction).mockResolvedValue({
    tipos: [],
    categorias: [],
    situacoes: [],
  });
  vi.mocked(api.contarNotificacoesNaoLidasAction).mockResolvedValue({ quantidade: 3 });

  const lista = renderHook(() => useNotificacoes({ page: 1, page_size: 10 }), { wrapper });
  const opcoes = renderHook(() => useOpcoesNotificacoes(), { wrapper });
  const quantidade = renderHook(() => useQuantidadeNotificacoesNaoLidas(), { wrapper });

  await waitFor(() => expect(lista.result.current.isSuccess).toBe(true));
  await waitFor(() => expect(opcoes.result.current.isSuccess).toBe(true));
  await waitFor(() => expect(quantidade.result.current.data).toEqual({ quantidade: 3 }));
});

it("ao abrir a notificação, atualiza a lista e o contador sem refazer o próprio detalhe", async () => {
  const { client, wrapper } = criar();
  vi.mocked(api.buscarNotificacaoAction).mockResolvedValue({ uuid: "n1" } as never);
  const invalidar = vi.spyOn(client, "invalidateQueries");

  const { result } = renderHook(() => useNotificacao("n1"), { wrapper });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(api.buscarNotificacaoAction).toHaveBeenCalledExactlyOnceWith("n1");
  expect(invalidar).toHaveBeenCalledWith({ queryKey: ["notificacoes", "lista"] });
  expect(invalidar).toHaveBeenCalledWith({ queryKey: ["notificacoes", "nao-lidas"] });
});

it.each([
  ["marcar como lidas", useMarcarNotificacoesComoLidas, "marcarNotificacoesComoLidasAction"],
  ["excluir", useExcluirNotificacoes, "excluirNotificacoesAction"],
] as const)("ao %s, atualiza a lista e o contador", async (_nome, hook, acao) => {
  const { client, wrapper } = criar();
  vi.mocked(api[acao]).mockResolvedValue({ quantidade: 1 });
  const invalidar = vi.spyOn(client, "invalidateQueries");

  const { result } = renderHook(() => hook(), { wrapper });
  await result.current.mutateAsync(["n1"]);

  expect(vi.mocked(api[acao]).mock.calls[0][0]).toEqual(["n1"]);
  expect(invalidar).toHaveBeenCalledWith({ queryKey: ["notificacoes", "lista"] });
  expect(invalidar).toHaveBeenCalledWith({ queryKey: ["notificacoes", "nao-lidas"] });
});

it("consulta o contador a cada 10 segundos", () => {
  expect(INTERVALO_ATUALIZACAO_MS).toBe(10_000);
});

it("atualiza a lista quando chega notificação nova, mas não quando o contador diminui", async () => {
  const { client, wrapper } = criar();
  const invalidar = vi.spyOn(client, "invalidateQueries");
  vi.mocked(api.contarNotificacoesNaoLidasAction)
    .mockResolvedValueOnce({ quantidade: 1 })
    .mockResolvedValueOnce({ quantidade: 2 })
    .mockResolvedValueOnce({ quantidade: 0 });

  renderHook(() => useQuantidadeNotificacoesNaoLidas(), { wrapper });
  await waitFor(() =>
    expect(client.getQueryData(["notificacoes", "nao-lidas"])).toEqual({ quantidade: 1 }),
  );
  expect(invalidar).not.toHaveBeenCalled();

  await client.refetchQueries({ queryKey: ["notificacoes", "nao-lidas"] });
  await waitFor(() =>
    expect(invalidar).toHaveBeenCalledWith({ queryKey: ["notificacoes", "lista"] }),
  );
  invalidar.mockClear();

  await client.refetchQueries({ queryKey: ["notificacoes", "nao-lidas"] });
  await waitFor(() =>
    expect(client.getQueryData(["notificacoes", "nao-lidas"])).toEqual({ quantidade: 0 }),
  );
  expect(invalidar).not.toHaveBeenCalled();
});
