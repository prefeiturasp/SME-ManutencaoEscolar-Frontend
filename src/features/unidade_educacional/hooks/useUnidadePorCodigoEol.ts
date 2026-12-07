"use client";

import { useQuery } from "@tanstack/react-query";
import { buscarUnidadePorCodigoEolAction } from "../services/buscarUnidadePorCodigoEol.api";

export function useUnidadePorCodigoEol(codigo: string) {
  return useQuery({
    queryKey: ["unidades-educacionais", "codigo-eol", codigo],
    queryFn: () => buscarUnidadePorCodigoEolAction(codigo),
    enabled: Boolean(codigo),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
