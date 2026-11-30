"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import type {
  NotificacaoDetalhe,
  NotificacaoListParams,
  OpcoesNotificacoes,
  QuantidadeNotificacoes,
  QuantidadeNotificacoesNaoLidas,
  RespostaNotificacoes,
} from "../types/notificacoes.types";

export async function listarNotificacoesAction(
  params: NotificacaoListParams,
): Promise<RespostaNotificacoes> {
  return requisicaoAutenticada<RespostaNotificacoes>({
    method: "GET",
    url: "/notificacoes/",
    params,
  });
}

export async function buscarNotificacaoAction(uuid: string): Promise<NotificacaoDetalhe> {
  return requisicaoAutenticada<NotificacaoDetalhe>({
    method: "GET",
    url: `/notificacoes/${encodeURIComponent(uuid)}/`,
  });
}

export async function marcarNotificacoesComoLidasAction(
  uuids: string[],
): Promise<QuantidadeNotificacoes> {
  return requisicaoAutenticada<QuantidadeNotificacoes>({
    method: "POST",
    url: "/notificacoes/marcar-como-lidas/",
    data: { uuids },
  });
}

export async function excluirNotificacoesAction(uuids: string[]): Promise<QuantidadeNotificacoes> {
  return requisicaoAutenticada<QuantidadeNotificacoes>({
    method: "POST",
    url: "/notificacoes/excluir/",
    data: { uuids },
  });
}

export async function contarNotificacoesNaoLidasAction(): Promise<QuantidadeNotificacoesNaoLidas> {
  return requisicaoAutenticada<QuantidadeNotificacoesNaoLidas>({
    method: "GET",
    url: "/notificacoes/nao-lidas/",
  });
}

export async function listarOpcoesNotificacoesAction(): Promise<OpcoesNotificacoes> {
  return requisicaoAutenticada<OpcoesNotificacoes>({
    method: "GET",
    url: "/notificacoes/opcoes/",
  });
}
