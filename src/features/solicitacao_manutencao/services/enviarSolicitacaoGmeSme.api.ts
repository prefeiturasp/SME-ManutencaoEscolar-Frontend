"use server";

import type { EnviarSolicitacaoGmeSmeParams } from "../types/analiseDre.types";
import { enviarAnaliseDre } from "./analiseDre.api";

export async function enviarSolicitacaoGmeSmeAction(dados: EnviarSolicitacaoGmeSmeParams) {
  return enviarAnaliseDre("aprovar-solicitacao-pela-dre", dados);
}
