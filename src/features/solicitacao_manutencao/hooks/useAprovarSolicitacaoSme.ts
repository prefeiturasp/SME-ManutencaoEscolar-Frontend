"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { aprovarSolicitacaoSmeAction } from "../services/aprovarSolicitacaoSme.api";

export function useAprovarSolicitacaoSme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: aprovarSolicitacaoSmeAction,
    meta: {
      loading: { titulo: "Aguarde um momento!", mensagem: "Estamos aprovando a solicitação..." },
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
