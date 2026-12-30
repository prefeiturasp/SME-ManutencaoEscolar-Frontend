import "server-only";

import type {
  AnaliseDreResposta,
  EnviarSolicitacaoGmeSmeParams,
  EnviarSolicitacaoGmeSmeResultado,
} from "../types/analiseDre.types";
import { enviarAnaliseSolicitacao } from "./analiseSolicitacao.api";

export async function enviarAnaliseDre(
  endpoint:
    "aprovar-solicitacao-pela-dre" | "reprovar-solicitacao-pela-dre" | "solicitar-revisao-pela-dre",
  dados: EnviarSolicitacaoGmeSmeParams,
): Promise<EnviarSolicitacaoGmeSmeResultado> {
  const resultado = await enviarAnaliseSolicitacao<AnaliseDreResposta>(endpoint, dados);
  if (resultado.success) return resultado;
  return { ...resultado, error: "api-error" };
}
