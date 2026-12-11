import { z } from "zod";

import { excedeLimiteTotalImagens, imagensSchema } from "@/schemas/imagem.schema";
import { unmaskCpf } from "@/utils/formatadores";
import { MENSAGEM_LIMITE_TOTAL_ARQUIVOS } from "@/constants/constants";

const documentoSchema = z
  .object({
    uuid: z.string().trim().optional(),
    nome_documento: z.string().trim().optional(),
    nome_original: z.string().trim().optional(),
    arquivo_url: z.string().trim().optional(),
    arquivo: imagensSchema.optional(),
  })
  .refine((documento) => Boolean(documento.uuid || documento.arquivo?.length), {
    message: "O documento é obrigatório!",
    path: ["arquivo"],
  });

const funcaoSchema = z.object({
  uuid: z.string().trim().optional(),
  uuid_cargo: z.string().trim().min(1, "Função é obrigatória!"),
  documentos: z.array(documentoSchema).default([]),
});

export const profissionalSchema = z
  .object({
    nome: z.string().trim().min(1, "Nome é obrigatório!").max(255),
    rg: z
      .string()
      .trim()
      .min(1, "RG é obrigatório!")
      .toUpperCase()
      .regex(/^[A-Z0-9]{7,20}$/, "RG inválido!"),
    cpf: z
      .string()
      .trim()
      .min(1, "CPF é obrigatório!")
      .transform(unmaskCpf)
      .refine((valor) => valor.length === 11, "CPF inválido!"),
    status: z
      .enum(["true", "false"])
      .optional()
      .refine((value) => value !== undefined, {
        message: "Status é obrigatório!",
      })
      .transform((value) => value === "true"),
    funcoes: z.array(funcaoSchema).min(1, "Adicione ao menos uma função!"),
  })
  .superRefine((profissional, contexto) => {
    const arquivosComCaminho = profissional.funcoes.flatMap((funcao, indiceFuncao) =>
      funcao.documentos.flatMap((documento, indiceDocumento) =>
        (documento.arquivo ?? []).map((arquivo) => ({
          arquivo,
          indiceFuncao,
          indiceDocumento,
        })),
      ),
    );

    const arquivos = arquivosComCaminho.map(({ arquivo }) => arquivo);

    if (!excedeLimiteTotalImagens(arquivos, "profissionalSchema")) {
      return;
    }

    // Associa o erro global aos documentos que possuem arquivos.
    const documentosComArquivo = new Set(
      arquivosComCaminho.map(
        ({ indiceFuncao, indiceDocumento }) => `${indiceFuncao}-${indiceDocumento}`,
      ),
    );

    documentosComArquivo.forEach((identificador) => {
      const [indiceFuncao, indiceDocumento] = identificador.split("-").map(Number);

      contexto.addIssue({
        code: "custom",
        message: MENSAGEM_LIMITE_TOTAL_ARQUIVOS,
        path: ["funcoes", indiceFuncao, "documentos", indiceDocumento, "arquivo"],
      });
    });
  });

export type ProfissionalSchema = z.input<typeof profissionalSchema>;
export type ProfissionalSchemaOutput = z.output<typeof profissionalSchema>;
