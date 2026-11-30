"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reprovarSolicitacaoDreAction } from "../services/reprovarSolicitacaoDre.api";

export function useReprovarSolicitacaoDre() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reprovarSolicitacaoDreAction,
    meta: {
      loading: { titulo: "Aguarde um momento!", mensagem: "Estamos reprovando a solicitação..." },
    },
    onSuccess: async (resultado) => {
      if (!resultado.success) return;
      await queryClient.invalidateQueries({
        queryKey: ["solicitacoes-manutencao"],
        refetchType: "none",
      });
    },
    onError: (error) => console.error("Erro ao reprovar solicitação:", error),
  });
}
