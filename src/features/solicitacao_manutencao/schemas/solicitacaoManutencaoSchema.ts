import { z } from "zod";

import { Mensagens } from "@/constants/mensagens";
import { excedeLimiteTotalImagens } from "@/schemas/imagem.schema";

import { MENSAGEM_LIMITE_TOTAL_ARQUIVOS } from "@/constants/constants";
import { dadosSolicitacaoManutencaoSchema } from "./dadosSolicitacaoManutencaoSchema";
import { informacoesAdicionaisSchema } from "./informacoesAdicionaisSchema";
import { servicosManutencaoSchema } from "./servicosManutencaoSchema";

export { servicoManutencaoSchema } from "./adicionarServicoManutencaoSchema";

/**
 * Schema base sem refinamentos, permitindo composições com omit/extend.
 */
export const solicitacaoManutencaoBaseSchema = z.object({
  unidade_educacional: z.string().trim().min(1, Mensagens.campo_obrigatorio),
  ...dadosSolicitacaoManutencaoSchema.shape,
  ...servicosManutencaoSchema.shape,
  ...informacoesAdicionaisSchema.shape,
});

/**
 * Schema final da solicitação, incluindo o limite global de 10 MB.
 */
export const solicitacaoManutencaoSchema = solicitacaoManutencaoBaseSchema.superRefine(
  (solicitacao, contexto) => {
    const arquivos = solicitacao.servicos.flatMap((servico) => servico.arquivos);

    if (!excedeLimiteTotalImagens(arquivos, "solicitacaoManutencaoSchema")) {
      return;
    }

    contexto.addIssue({
      code: "custom",
      path: ["servicos"],
      message: MENSAGEM_LIMITE_TOTAL_ARQUIVOS,
    });
  },
);

export const solicitacaoDreSchema = solicitacaoManutencaoBaseSchema
  .omit({ unidade_educacional: true })
  .extend({
    diretoria_regional: solicitacaoManutencaoBaseSchema.shape.unidade_educacional,
  })
  .superRefine((solicitacao, contexto) => {
    const arquivos = solicitacao.servicos.flatMap((servico) => servico.arquivos);

    if (!excedeLimiteTotalImagens(arquivos, "solicitacaoDreSchema")) return;

    contexto.addIssue({
      code: "custom",
      path: ["servicos"],
      message: MENSAGEM_LIMITE_TOTAL_ARQUIVOS,
    });
  });
