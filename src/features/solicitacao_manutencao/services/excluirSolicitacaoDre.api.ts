"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";

export async function excluirSolicitacaoDreAction(uuid: string): Promise<void> {
  await requisicaoAutenticada({
    method: "DELETE",
    url: `/solicitacoes-manutencao/deletar-solicitacao-dre/${encodeURIComponent(uuid)}/`,
  });
}
