"use server";

import {
  enviarAnaliseSolicitacao,
  type AnaliseSolicitacaoParams,
  type AnaliseSolicitacaoResultado,
} from "./analiseSolicitacao.api";

export type ReprovacaoSmeParams = AnaliseSolicitacaoParams;
export type ReprovacaoSmeResultado = AnaliseSolicitacaoResultado<{ detail: string }>;

export async function reprovarSolicitacaoSmeAction(
  dados: ReprovacaoSmeParams,
): Promise<ReprovacaoSmeResultado> {
  return enviarAnaliseSolicitacao("reprovar-solicitacao-pela-sme", dados, true);
}
