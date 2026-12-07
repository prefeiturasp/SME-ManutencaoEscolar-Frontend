"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { criarSolicitacaoDreAction } from "../services/criarSolicitacaoDre.api";

import {
  criarEEnviarSolicitacaoManutencaoAction,
  criarSolicitacaoManutencaoAction,
} from "../services/criarSolicitacaoManutencao.api";
import type { CriarSolicitacaoManutencaoParams } from "../types/solicitacaoManutencao.types";

export function useCriarSolicitacaoManutencao(paraUePelaDre = false) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ enviar, ...dados }: CriarSolicitacaoManutencaoParams) => {
      if (paraUePelaDre) return criarSolicitacaoDreAction({ ...dados, enviar });
      if (enviar) return criarEEnviarSolicitacaoManutencaoAction(dados);
      return criarSolicitacaoManutencaoAction(dados);
    },
    meta: {
      loading: {
        titulo: "Aguarde um momento!",
        mensagem: "Estamos cadastrando a solicitação...",
      },
    },
    onSuccess: async (resultado) => {
      if (!resultado.success) return;
      await queryClient.invalidateQueries({ queryKey: ["solicitacoes-manutencao"] });
    },
    onError: (error) => {
      console.error("Erro ao criar solicitação:", error);
    },
  });
}
