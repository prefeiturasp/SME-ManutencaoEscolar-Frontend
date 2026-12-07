"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { editarSolicitacaoDreAction } from "../services/editarSolicitacaoDre.api";

export function useEditarSolicitacaoDre() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: editarSolicitacaoDreAction,
    meta: {
      loading: { titulo: "Aguarde um momento!", mensagem: "Estamos atualizando a solicitação..." },
    },
    onSuccess: async (resultado) => {
      if (!resultado.success) return;
      await queryClient.invalidateQueries({
        queryKey: ["solicitacoes-manutencao"],
        refetchType: "none",
      });
    },
  });
}
