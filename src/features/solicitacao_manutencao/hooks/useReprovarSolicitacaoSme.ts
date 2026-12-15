"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { reprovarSolicitacaoSmeAction } from "../services/reprovarSolicitacaoSme.api";

export function useReprovarSolicitacaoSme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reprovarSolicitacaoSmeAction,
    meta: {
      loading: { titulo: "Aguarde um momento!", mensagem: "Estamos reprovando a solicitação..." },
    },
    onSuccess: async (resultado) => {
      if (resultado.success)
        await queryClient.invalidateQueries({
          queryKey: ["solicitacoes-manutencao"],
          refetchType: "none",
        });
    },
  });
}
