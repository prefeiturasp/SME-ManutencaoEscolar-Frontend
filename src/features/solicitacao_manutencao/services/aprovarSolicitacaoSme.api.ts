"use server";

import {
  enviarAnaliseSolicitacao,
  type AnaliseSolicitacaoParams,
  type AnaliseSolicitacaoResultado,
} from "./analiseSolicitacao.api";

export type AprovacaoSmeParams = AnaliseSolicitacaoParams;
export type AprovacaoSmeResultado = AnaliseSolicitacaoResultado<{ detail: string }>;

export async function aprovarSolicitacaoSmeAction(
  dados: AprovacaoSmeParams,
): Promise<AprovacaoSmeResultado> {
  return enviarAnaliseSolicitacao("aprovar-solicitacao-pela-sme", dados);
}
