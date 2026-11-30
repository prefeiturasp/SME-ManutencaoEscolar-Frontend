"use client";

import { useQuery } from "@tanstack/react-query";
import { listarHistoricoSolicitacaoManutencaoAction } from "../services/historicoSolicitacaoManutencao.api";

export function useHistoricoSolicitacaoManutencao(uuid: string) {
  return useQuery({
    queryKey: ["solicitacoes-manutencao", "historico", uuid],
    queryFn: () => listarHistoricoSolicitacaoManutencaoAction(uuid),
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });
}
