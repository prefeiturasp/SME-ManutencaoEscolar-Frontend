"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { revisarSolicitacaoDreAction } from "../services/revisarSolicitacaoDre.api";

export function useRevisarSolicitacaoDre() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revisarSolicitacaoDreAction,
    meta: {
      loading: {
        titulo: "Aguarde um momento!",
        mensagem: "Estamos devolvendo a solicitação para revisão...",
      },
    },
    onSuccess: async (resultado) => {
      if (!resultado.success) return;
      await queryClient.invalidateQueries({
        queryKey: ["solicitacoes-manutencao"],
        refetchType: "none",
      });
    },
    onError: (error) => console.error("Erro ao devolver solicitação para revisão:", error),
  });
}
