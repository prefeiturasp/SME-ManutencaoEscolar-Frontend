"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import type { DiretoriaRegional } from "../types/diretoriasRegionais.types";

export async function buscarDiretoriaRegionalAction(id: string): Promise<DiretoriaRegional> {
  return await requisicaoAutenticada<DiretoriaRegional>({
    method: "GET",
    url: `/diretorias-regionais/${encodeURIComponent(id)}/`,
  });
}
