"use server";

import type { EnviarSolicitacaoGmeSmeParams } from "../types/analiseDre.types";
import { enviarAnaliseDre } from "./analiseDre.api";

export async function revisarSolicitacaoDreAction(dados: EnviarSolicitacaoGmeSmeParams) {
  return enviarAnaliseDre("revisao-solicitacao-pela-dre", dados);
}
