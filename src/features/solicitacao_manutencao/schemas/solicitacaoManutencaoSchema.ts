import { z } from "zod";

import { Mensagens } from "@/constants/mensagens";
import { excedeLimiteTotalImagens } from "@/schemas/imagem.schema";

import { dadosSolicitacaoManutencaoSchema } from "./dadosSolicitacaoManutencaoSchema";
import { informacoesAdicionaisSchema } from "./informacoesAdicionaisSchema";
import { servicosManutencaoSchema } from "./servicosManutencaoSchema";

export { servicoManutencaoSchema } from "./adicionarServicoManutencaoSchema";

export const solicitacaoManutencaoSchema = z
  .object({
    unidade_educacional: z.string().trim().min(1, Mensagens.campo_obrigatorio),
    ...dadosSolicitacaoManutencaoSchema.shape,
    ...servicosManutencaoSchema.shape,
    ...informacoesAdicionaisSchema.shape,
  })
  .superRefine((solicitacao, contexto) => {
    const arquivos = solicitacao.servicos.flatMap((servico) => servico.arquivos);

    if (!excedeLimiteTotalImagens(arquivos, "solicitacaoManutencaoSchema")) {
      return;
    }

    contexto.addIssue({
      code: "custom",
      path: ["servicos"],
      message: "A soma dos arquivos não pode ultrapassar 10 MB!",
    });
  });
