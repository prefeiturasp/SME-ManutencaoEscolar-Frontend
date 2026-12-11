import { z } from "zod";

import { TAMANHO_MAXIMO_ARQUIVO, TAMANHO_MAXIMO_TOTAL_ARQUIVOS } from "@/constants/constants";
import { EXTENSOES_IMAGEM_PERMITIDAS } from "@/constants/imagens";

import { imagemSchema } from "@/schemas/imagem.schema";
import type { AnexoSchema } from "./anexo.schema";

export const MENSAGEM_LIMITE_TOTAL_ANEXOS =
  "A soma dos anexos dos responsáveis técnicos não pode ultrapassar 10 MB.";

const MIME_POR_EXTENSAO: Record<string, string> = {
  pdf: "application/pdf",
};

/**
 * Valida documentos PDF e planilhas Excel.
 *
 * Regras:
 * - Aceita PDF, XLS e XLSX.
 * - Cada arquivo pode ter no máximo 2 MB.
 * - A extensão deve corresponder ao tipo MIME.
 */
export const documentoResponsavelTecnicoSchema = z
  .instanceof(File)
  .superRefine((arquivo, contexto) => {
    if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) {
      contexto.addIssue({
        code: "custom",
        message: "O arquivo deve ter no máximo 2 MB.",
      });
    }

    const extensao = arquivo.name.split(".").pop()?.toLowerCase();
    const mimeEsperado = extensao ? MIME_POR_EXTENSAO[extensao] : undefined;

    if (!mimeEsperado) {
      contexto.addIssue({
        code: "custom",
        message: "Formato de arquivo inválido! Formatos permitidos: PDF, XLS e XLSX.",
      });
      return;
    }

    if (arquivo.type !== mimeEsperado) {
      contexto.addIssue({
        code: "custom",
        message:
          extensao === "pdf"
            ? "O arquivo PDF deve possuir o tipo application/pdf."
            : "O tipo da planilha Excel não corresponde à extensão informada.",
      });
    }
  });

/**
 * Obtém a mensagem de validação individual de um anexo.
 */
export function obterErroValidacaoAnexoResponsavelTecnico(arquivo: File): string | undefined {
  const extensao = arquivo.name.split(".").pop()?.toLowerCase();

  const schema = EXTENSOES_IMAGEM_PERMITIDAS.includes(extensao ?? "")
    ? imagemSchema
    : documentoResponsavelTecnicoSchema;

  const resultado = schema.safeParse(arquivo);

  if (resultado.success) return undefined;

  return resultado.error.issues[0]?.message;
}

type AnexoComTamanho = File | Pick<AnexoSchema, "tamanho_bytes">;

type ResponsavelComAnexos = {
  anexos?: readonly AnexoComTamanho[];
};

/**
 * Soma os tamanhos dos novos anexos e dos anexos salvos
 * que informarem tamanho_bytes.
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
 * Verifica se a soma de todos os anexos ultrapassa 10 MB.
 */
export function excedeLimiteTotalAnexosResponsaveis(
  responsaveis: readonly ResponsavelComAnexos[],
): boolean {
  return obterTamanhoTotalAnexosResponsaveis(responsaveis) > TAMANHO_MAXIMO_TOTAL_ARQUIVOS;
}
