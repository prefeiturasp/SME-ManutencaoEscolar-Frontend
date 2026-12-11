import { z } from "zod";

import { TAMANHO_MAXIMO_TOTAL_ARQUIVOS } from "@/constants/constants";
import type { AnexoSchema } from "./anexo.schema";

export const MENSAGEM_LIMITE_TOTAL_ANEXOS =
  "A soma dos anexos dos responsáveis técnicos não pode ultrapassar 10 MB.";

/**
 * Valida documentos PDF anexados ao responsável técnico.
 * O limite de tamanho desses documentos é controlado pela soma global de 10 MB.
 */
export const documentoResponsavelTecnicoSchema = z
  .instanceof(File)
  .superRefine((arquivo, contexto) => {
    const extensao = arquivo.name.split(".").pop()?.toLowerCase();
    const tiposMimePermitidos = "application/pdf";

    if (!tiposMimePermitidos) {
      contexto.addIssue({
        code: "custom",
        message: "Formato de documento inválido! Formatos permitidos: PDF",
      });
      return;
    }

    if (!tiposMimePermitidos.includes(arquivo.type)) {
      contexto.addIssue({
        code: "custom",
        message:
          extensao === "pdf"
            ? "O arquivo PDF deve possuir o tipo application/pdf."
            : "O tipo da planilha Excel não corresponde à extensão informada.",
      });
    }
  });

type AnexoComTamanho = File | Pick<AnexoSchema, "tamanho_bytes">;
type ResponsavelComAnexos = {
  anexos?: readonly AnexoComTamanho[];
};

/**
 * Soma os tamanhos dos novos anexos e dos anexos salvos que informarem tamanho_bytes.
 */
export function obterTamanhoTotalAnexosResponsaveis(
  responsaveis: readonly ResponsavelComAnexos[],
): number {
  return responsaveis.reduce((totalResponsaveis, responsavel) => {
    const tamanhoResponsavel = (responsavel.anexos ?? []).reduce((totalAnexos, anexo) => {
      const tamanho = anexo instanceof File ? anexo.size : (anexo.tamanho_bytes ?? 0);
      return totalAnexos + tamanho;
    }, 0);

    return totalResponsaveis + tamanhoResponsavel;
  }, 0);
}

/**
 * Verifica se a soma de todos os anexos ultrapassa o limite global de 10 MB.
 */
export function excedeLimiteTotalAnexosResponsaveis(
  responsaveis: readonly ResponsavelComAnexos[],
): boolean {
  return obterTamanhoTotalAnexosResponsaveis(responsaveis) > TAMANHO_MAXIMO_TOTAL_ARQUIVOS;
}
