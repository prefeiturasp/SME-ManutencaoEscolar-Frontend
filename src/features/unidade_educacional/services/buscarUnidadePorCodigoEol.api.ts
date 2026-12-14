"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import type { UnidadePorCodigoEol } from "../types/unidadesEducacionais.types";

export async function buscarUnidadePorCodigoEolAction(
  codigo: string,
): Promise<UnidadePorCodigoEol> {
  return await requisicaoAutenticada<UnidadePorCodigoEol>({
    method: "GET",
    url: `/unidades-educacionais/codigo-eol/${encodeURIComponent(codigo)}/`,
  });
}
