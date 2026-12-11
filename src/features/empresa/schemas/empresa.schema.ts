import { z } from "zod";

import { ESTADOS_VALUES } from "@/constants/constants";
import { criarImagemSchema } from "@/schemas/imagem.schema";
import { unmaskCep, unmaskCnpj } from "@/utils/formatadores";

import {
  excedeLimiteTotalAnexosResponsaveis,
  MENSAGEM_LIMITE_TOTAL_ANEXOS,
} from "./arquivoResponsavelTecnico.schema";
import { responsavelTecnicoSchema } from "./responsavelTecnico.schema";

const logoImagemSchema = criarImagemSchema({
  mensagens: {
    tamanhoMaximo: "A logo não pode ultrapassar 2 MB.",
    formatoInvalido: "A logo deve ser um arquivo PNG, JPG, JPEG ou WEBP.",
  },
});
export const empresaSchema = z.object({
  nome: z.string().trim().min(1, "Nome é obrigatório!").max(255),
  cnpj: z
    .string()
    .trim()
    .min(1, "CNPJ é obrigatório!")
    .transform((value) => unmaskCnpj(value))
    .refine((value) => value.length === 14, "CNPJ deve conter 14 dígitos!")
    .refine((value) => /^[A-Z0-9]{12}\d{2}$/.test(value), "CNPJ inválido!"),
  status: z
    .enum(["true", "false"])
    .optional()
    .refine((value) => value !== undefined, {
      message: "Status é obrigatório!",
    })
    .transform((value) => value === "true"),
  razao_social: z.string().trim().min(1, "Razão social é obrigatória!").max(255),
  link_rastreio: z
    .string()
    .trim()
    .max(255)
    .optional()
    .or(z.literal(""))
    .refine((value) => !value || value.startsWith("http://") || value.startsWith("https://"), {
      message: 'O endereço deve começar com "http://" ou "https://".',
    }),
  cep: z
    .string()
    .min(1, "CEP é obrigatório!")
    .transform((value) => unmaskCep(value))
    .refine((value) => value.length === 8, "CEP deve conter 8 dígitos!")
    .refine((value) => /^\d{8}$/.test(value), {
      message: "CEP deve conter 8 dígitos!",
    }),
  logradouro: z.string().trim().min(1, "Logradouro é obrigatório!").max(255),
  numero: z.string().trim().min(1, "Número é obrigatório!").max(10),
  complemento: z.string().trim().max(255).optional().or(z.literal("")),
  cidade: z.string().trim().min(1, "Cidade é obrigatória!").max(100),
  estado: z
    .string()
    .trim()
    .min(1, "Estado é obrigatório!")
    .refine((value) => ESTADOS_VALUES.includes(value as (typeof ESTADOS_VALUES)[number]), {
      message: "Estado inválido!",
    }),
  logo: z
    .union([z.instanceof(File), z.string(), z.null()])
    .optional()
    .superRefine((valor, contexto) => {
      if (!(valor instanceof File)) {
        return;
      }

      const resultado = logoImagemSchema.safeParse(valor);

      if (resultado.success) {
        return;
      }

      resultado.error.issues.forEach((issue) => {
        contexto.addIssue({
          code: "custom",
          message: issue.message,
        });
      });
    }),
  responsaveis_tecnicos: z
    .array(responsavelTecnicoSchema)
    .min(1, "Adicione ao menos um responsável técnico!")
    .superRefine((responsaveis, contexto) => {
      const tiposVistos = new Set<string>();

      responsaveis.forEach((responsavel, index) => {
        if (!responsavel.tipo) return;

        if (tiposVistos.has(responsavel.tipo)) {
          contexto.addIssue({
            code: "custom",
            path: [index, "tipo"],
            message: "Já existe um responsável técnico deste tipo.",
          });
        }

        tiposVistos.add(responsavel.tipo);
      });
    }),
})
  .superRefine((empresa, contexto) => {
    if (!excedeLimiteTotalAnexosResponsaveis(empresa.responsaveis_tecnicos)) {
      return;
    }

    contexto.addIssue({
      code: "custom",
      path: ["responsaveis_tecnicos"],
      message: MENSAGEM_LIMITE_TOTAL_ANEXOS,
    });
  });

export type EmpresaSchema = z.input<typeof empresaSchema>;
export type EmpresaSchemaOutput = z.output<typeof empresaSchema>;
