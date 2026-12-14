"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import {
  buscarNotificacaoAction,
  contarNotificacoesNaoLidasAction,
  excluirNotificacoesAction,
  listarNotificacoesAction,
  listarOpcoesNotificacoesAction,
  marcarNotificacoesComoLidasAction,
} from "../services/notificacoes.api";
import type { NotificacaoListParams } from "../types/notificacoes.types";

/** Intervalo de consulta do contador: define a latência máxima do alerta de nova notificação. */
export const INTERVALO_ATUALIZACAO_MS = 10_000;

export function useNotificacoes(params: NotificacaoListParams) {
  return useQuery({
    queryKey: ["notificacoes", "lista", params],
    queryFn: () => listarNotificacoesAction(params),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
}

export function useOpcoesNotificacoes() {
  return useQuery({
    queryKey: ["notificacoes", "opcoes"],
    queryFn: listarOpcoesNotificacoesAction,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

/**
 * Consulta o contador de não lidas em intervalo curto (pausa com a aba em segundo plano e
 * atualiza ao voltar para ela). Quando chega notificação nova, a lista aberta também é atualizada.
 */
export function useQuantidadeNotificacoesNaoLidas() {
  const queryClient = useQueryClient();
  const consulta = useQuery({
    queryKey: ["notificacoes", "nao-lidas"],
    queryFn: contarNotificacoesNaoLidasAction,
    refetchInterval: INTERVALO_ATUALIZACAO_MS,
    refetchOnWindowFocus: true,
  });
  const quantidade = consulta.data?.quantidade;
  const anterior = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (quantidade === undefined) return;
    if (anterior.current !== undefined && quantidade > anterior.current) {
      void queryClient.invalidateQueries({ queryKey: ["notificacoes", "lista"] });
    }
    anterior.current = quantidade;
  }, [quantidade, queryClient]);

  return consulta;
}

/** Abre a notificação: o backend a marca como lida e as listas são atualizadas. */
export function useNotificacao(uuid: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["notificacoes", "detalhe", uuid],
    queryFn: async () => {
      const notificacao = await buscarNotificacaoAction(uuid);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["notificacoes", "lista"] }),
        queryClient.invalidateQueries({ queryKey: ["notificacoes", "nao-lidas"] }),
      ]);
      return notificacao;
    },
    refetchOnWindowFocus: false,
  });
}

function useAcaoEmLote(mutationFn: (uuids: string[]) => Promise<unknown>, mensagem: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    meta: { loading: { titulo: "Aguarde um momento!", mensagem } },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["notificacoes", "lista"] }),
        queryClient.invalidateQueries({ queryKey: ["notificacoes", "nao-lidas"] }),
      ]);
    },
  });
}

export function useMarcarNotificacoesComoLidas() {
  return useAcaoEmLote(marcarNotificacoesComoLidasAction, "Estamos marcando as notificações...");
}

export function useExcluirNotificacoes() {
  return useAcaoEmLote(excluirNotificacoesAction, "Estamos excluindo as notificações...");
}
