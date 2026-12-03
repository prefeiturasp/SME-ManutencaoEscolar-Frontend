"use client";

import { useQuery } from "@tanstack/react-query";
import { buscarDiretoriaRegionalAction } from "../service/buscarDiretoriaRegional.api";

export function useDetalheDiretoriaRegional(id: string | undefined) {
  return useQuery({
    queryKey: ["diretorias-regionais", "detalhe", id],
    queryFn: () => buscarDiretoriaRegionalAction(id ?? ""),
    enabled: Boolean(id),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}
