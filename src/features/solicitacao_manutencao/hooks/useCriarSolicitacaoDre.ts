"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { criarSolicitacaoDreAction } from "../services/criarSolicitacaoDre.api";

export function useCriarSolicitacaoDre() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: criarSolicitacaoDreAction,
    meta: {
      loading: { titulo: "Aguarde um momento!", mensagem: "Estamos cadastrando a solicitação..." },
    },
    onSuccess: async (resultado) => {
      if (resultado.success) {
        await queryClient.invalidateQueries({ queryKey: ["solicitacoes-manutencao"] });
      }
    },
  });
}
