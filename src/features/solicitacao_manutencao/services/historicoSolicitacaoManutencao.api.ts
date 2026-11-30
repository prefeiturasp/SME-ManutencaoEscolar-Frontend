"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import type { HistoricoSituacaoSolicitacao } from "../types/solicitacaoManutencao.types";

export async function listarHistoricoSolicitacaoManutencaoAction(uuid: string) {
  return requisicaoAutenticada<HistoricoSituacaoSolicitacao[]>({
    method: "GET",
    url: `/solicitacoes-manutencao/${encodeURIComponent(uuid)}/historico/`,
  });
}
