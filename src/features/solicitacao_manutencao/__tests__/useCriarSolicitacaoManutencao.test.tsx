import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCriarSolicitacaoManutencao } from "../hooks/useCriarSolicitacaoManutencao";
import { criarSolicitacaoDreAction } from "../services/criarSolicitacaoDre.api";
import {
  criarSolicitacaoManutencaoAction,
  criarEEnviarSolicitacaoManutencaoAction,
} from "../services/criarSolicitacaoManutencao.api";
import type { CriarSolicitacaoManutencaoParams } from "../types/solicitacaoManutencao.types";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../services/criarSolicitacaoManutencao.api", () => ({
  criarSolicitacaoManutencaoAction: vi.fn(),
  criarEEnviarSolicitacaoManutencaoAction: vi.fn(),
}));
vi.mock("../services/criarSolicitacaoDre.api", () => ({ criarSolicitacaoDreAction: vi.fn() }));

describe("useCriarSolicitacaoManutencao", () => {
  it.each([false, true])("usa o serviço da DRE para a UE com enviar=%s", async (enviar) => {
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    vi.mocked(criarSolicitacaoDreAction).mockResolvedValue({ success: true, codigo: "1" });
    const { result } = renderHook(() => useCriarSolicitacaoManutencao(true), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    const dados = { unidade_educacional: "ue", servidor_responsavel_ue: "servidor", tipo_atendimento: "comum" as const, servicos: [], enviar };
    await act(async () => { await result.current.mutateAsync(dados); });
    expect(criarSolicitacaoDreAction).toHaveBeenCalledWith(dados);
    client.clear();
  });
  it("propaga erro inesperado sem redirecionar", async () => {
    const erro = new Error("Sem conexão");
    vi.mocked(criarSolicitacaoManutencaoAction).mockRejectedValueOnce(erro);
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const { result } = renderHook(() => useCriarSolicitacaoManutencao(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    try {
      await act(async () => {
        await expect(
          result.current.mutateAsync({
            unidade_educacional: "ue",
            tipo_atendimento: "comum",
            servicos: [],
          }),
        ).rejects.toThrow("Sem conexão");
      });
      expect(replace).not.toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith("Erro ao criar solicitação:", erro);
    } finally {
      consoleSpy.mockRestore();
      client.clear();
    }
  });
  beforeEach(() => vi.clearAllMocks());

  it.each([true, false])(
    "invalida a lista em caso de sucesso e deixa a navegação para a página: %s",
    async (sucesso) => {
      const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
      const invalidar = vi.spyOn(queryClient, "invalidateQueries");
      vi.mocked(criarEEnviarSolicitacaoManutencaoAction).mockResolvedValue(
        sucesso
          ? { success: true, codigo: "SOL-001" }
          : { success: false, error: "api-error", title: "Erro", message: "Falha" },
      );
      const parametros: CriarSolicitacaoManutencaoParams = {
        unidade_educacional: "ue-uuid",
        tipo_atendimento: "comum",
        servicos: [],
        enviar: true,
      };
      const { result } = renderHook(() => useCriarSolicitacaoManutencao(), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
      });

      await act(async () => {
        await result.current.mutateAsync(parametros);
      });
      expect(criarEEnviarSolicitacaoManutencaoAction).toHaveBeenCalledWith({
        unidade_educacional: "ue-uuid",
        tipo_atendimento: "comum",
        servicos: [],
      });
      expect(criarSolicitacaoManutencaoAction).not.toHaveBeenCalled();
      if (sucesso) {
        expect(invalidar).toHaveBeenCalledWith({ queryKey: ["solicitacoes-manutencao"] });
        expect(replace).not.toHaveBeenCalled();
      } else {
        expect(invalidar).not.toHaveBeenCalled();
        expect(replace).not.toHaveBeenCalled();
      }
      queryClient.clear();
    },
  );
});
