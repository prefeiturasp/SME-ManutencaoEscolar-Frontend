"use server";

import type { EnviarSolicitacaoGmeSmeParams } from "../types/analiseDre.types";
import { enviarAnaliseDre } from "./analiseDre.api";

export async function reprovarSolicitacaoDreAction(dados: EnviarSolicitacaoGmeSmeParams) {
  return enviarAnaliseDre("reprovar-solicitacao-pela-dre", dados);
}
