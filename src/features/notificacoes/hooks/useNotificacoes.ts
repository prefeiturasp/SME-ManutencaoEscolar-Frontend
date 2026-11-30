"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buscarNotificacaoAction,
  contarNotificacoesNaoLidasAction,
  excluirNotificacoesAction,
  listarNotificacoesAction,
  listarOpcoesNotificacoesAction,
  marcarNotificacoesComoLidasAction,
} from "../services/notificacoes.api";
import type { NotificacaoListParams } from "../types/notificacoes.types";

const INTERVALO_ATUALIZACAO_MS = 60_000;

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

export function useQuantidadeNotificacoesNaoLidas() {
  return useQuery({
    queryKey: ["notificacoes", "nao-lidas"],
    queryFn: contarNotificacoesNaoLidasAction,
    refetchInterval: INTERVALO_ATUALIZACAO_MS,
  });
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
