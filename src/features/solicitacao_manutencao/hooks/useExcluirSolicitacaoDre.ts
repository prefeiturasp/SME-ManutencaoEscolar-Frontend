"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { excluirSolicitacaoDreAction } from "../services/excluirSolicitacaoDre.api";

export function useExcluirSolicitacaoDre(uuid: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => excluirSolicitacaoDreAction(uuid),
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
