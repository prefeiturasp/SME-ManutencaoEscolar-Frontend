"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { solicitarRevisaoSmeAction } from "../services/solicitarRevisaoSme.api";

export function useSolicitarRevisaoSme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: solicitarRevisaoSmeAction,
    meta: {
      loading: {
        titulo: "Aguarde um momento!",
        mensagem: "Estamos solicitando a revisão da a solicitação...",
      },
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
