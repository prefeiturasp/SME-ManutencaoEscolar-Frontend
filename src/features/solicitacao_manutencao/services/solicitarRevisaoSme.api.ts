"use server";

import {
  enviarAnaliseSolicitacao,
  type AnaliseSolicitacaoParams,
  type AnaliseSolicitacaoResultado,
} from "./analiseSolicitacao.api";

export type RevisaoSmeParams = AnaliseSolicitacaoParams;
export type RevisaoSmeResultado = AnaliseSolicitacaoResultado<{ detail: string }>;

export async function solicitarRevisaoSmeAction(
  dados: RevisaoSmeParams,
): Promise<RevisaoSmeResultado> {
  return enviarAnaliseSolicitacao("solicitar-revisao-pela-sme", dados, true);
}
