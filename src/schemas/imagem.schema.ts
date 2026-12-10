
import { z } from "zod";

import {
  EXTENSOES_IMAGEM_PERMITIDAS,
  TAMANHO_MAXIMO_IMAGEM,
  TAMANHO_MAXIMO_TOTAL_IMAGENS,
  TIPOS_MIME_IMAGEM_PERMITIDOS,
} from "@/constants/imagens";

/**
 * Valida individualmente um arquivo de imagem.
 *
 * Regras:
 * - Tamanho máximo de 2 MB.
 * - Extensões permitidas: JPG, JPEG, PNG e WEBP.
 * - Tipos MIME permitidos: image/jpeg, image/png e image/webp.
 */
export const imagemSchema = z.instanceof(File).superRefine((arquivo, contexto) => {
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
    contexto.addIssue({
      code: "custom",
      message: "A imagem deve ter no máximo 2 MB.",
    });
  }

  const extensao = arquivo.name.split(".").pop()?.toLowerCase();

  if (!extensao || !EXTENSOES_IMAGEM_PERMITIDAS.includes(extensao)) {
    contexto.addIssue({
      code: "custom",
      message: "Formato de arquivo inválido! Formatos permitidos: PNG, JPG, JPEG e WEBP.",
    });
    return;
  }

  if (!TIPOS_MIME_IMAGEM_PERMITIDOS.includes(arquivo.type)) {
    contexto.addIssue({
      code: "custom",
      message: "Tipo de arquivo não permitido.",
    });
    return;
  }

  const mimePorExtensao: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };

  if (mimePorExtensao[extensao] !== arquivo.type) {
    contexto.addIssue({
      code: "custom",
      message: "A extensão do arquivo não corresponde ao seu tipo.",
    });
  }
});

/**
 * Valida uma coleção de imagens.
 *
 * Os erros individuais são adicionados no nível da coleção,
 * permitindo que formulários com um campo do tipo File[]
 * apresentem a mensagem diretamente no campo, sem o índice do arquivo.
 */
export const imagensSchema = z
  .array(z.instanceof(File))
  .superRefine((arquivos, contexto) => {
    arquivos.forEach((arquivo) => {
      const resultado = imagemSchema.safeParse(arquivo);

      if (resultado.success) {
        return;
      }

      resultado.error.issues.forEach((issue) => {
        contexto.addIssue({
          code: "custom",
          message: issue.message,
        });
      });
    });
  });

/**
 * Verifica se a soma dos arquivos ultrapassa o limite permitido.
 *
 * @param arquivos - Arquivos que terão seus tamanhos somados.
 * @param origem - Identificação do local que está realizando a validação.
 * @returns true quando a soma ultrapassar 10 MB.
 */
export function excedeLimiteTotalImagens(
  arquivos: File[],
  origem = "Validação de imagens",
): boolean {
  const tamanhoTotal = arquivos.reduce((total, arquivo) => total + arquivo.size, 0);

  const ultrapassouLimite = tamanhoTotal > TAMANHO_MAXIMO_TOTAL_IMAGENS;

  console.log(`[${origem}] Soma dos arquivos:`, {
    quantidadeArquivos: arquivos.length,
    tamanhosBytes: arquivos.map((arquivo) => ({
      nome: arquivo.name,
      tamanho: arquivo.size,
    })),
    tamanhoTotalBytes: tamanhoTotal,
    tamanhoTotalMB: Number((tamanhoTotal / (1024 * 1024)).toFixed(2)),
    limiteMB: TAMANHO_MAXIMO_TOTAL_IMAGENS / (1024 * 1024),
    ultrapassouLimite,
  });

  return ultrapassouLimite;
}

/**
 * Valida uma coleção de imagens após a otimização.
 *
 * Regras:
 * - Cada imagem deve respeitar o limite individual de 2 MB.
 * - A soma dos tamanhos não pode ultrapassar 10 MB.
 */
export const imagensOtimizadasSchema = imagensSchema.superRefine((arquivos, contexto) => {
  if (!excedeLimiteTotalImagens(arquivos, "imagensOtimizadasSchema")) {
    return;
  }

  contexto.addIssue({
    code: "custom",
    message: "A soma dos arquivos não pode ultrapassar 10 MB!",
  });
});

export type Imagem = z.infer<typeof imagemSchema>;
export type Imagens = z.infer<typeof imagensSchema>;
export type ImagensOtimizadas = z.infer<typeof imagensOtimizadasSchema>;
