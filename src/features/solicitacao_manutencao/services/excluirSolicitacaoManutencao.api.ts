"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";

export async function excluirSolicitacaoManutencaoAction(uuid: string): Promise<void> {
  await requisicaoAutenticada({
    method: "DELETE",
    url: `/solicitacoes-manutencao/deletar-solicitacao-ue/${encodeURIComponent(uuid)}/`,
  });
}
