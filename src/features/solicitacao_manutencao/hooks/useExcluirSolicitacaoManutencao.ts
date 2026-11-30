"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { excluirSolicitacaoManutencaoAction } from "../services/excluirSolicitacaoManutencao.api";

export function useExcluirSolicitacaoManutencao(uuid: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => excluirSolicitacaoManutencaoAction(uuid),
    meta: {
      loading: { titulo: "Aguarde um momento!", mensagem: "Estamos excluindo a solicitação..." },
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["solicitacoes-manutencao"],
        refetchType: "none",
      });
    },
  });
}
