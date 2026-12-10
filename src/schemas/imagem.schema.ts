import { z } from "zod";

import {
  EXTENSOES_IMAGEM_PERMITIDAS,
  TAMANHO_MAXIMO_IMAGEM,
  TAMANHO_MAXIMO_TOTAL_IMAGENS,
  TIPOS_MIME_IMAGEM_PERMITIDOS,
} from "@/constants/imagens";

interface MensagensImagem {
  tamanhoMaximo: string;
  formatoInvalido: string;
  tipoMimeInvalido: string;
  extensaoMimeIncompativel: string;
}

interface OpcoesImagemSchema {
  extensoesPermitidas?: readonly string[];
  tiposMimePermitidos?: readonly string[];
  mensagens?: Partial<MensagensImagem>;
}

const MENSAGENS_PADRAO: MensagensImagem = {
  tamanhoMaximo: "A imagem deve ter no máximo 2 MB.",
  formatoInvalido: "A imagem deve ser um arquivo PNG, JPG, JPEG ou WEBP.",
  tipoMimeInvalido: "Tipo de arquivo não permitido.",
  extensaoMimeIncompativel: "A extensão do arquivo não corresponde ao seu tipo.",
};
/**
 * Cria um schema para validar individualmente um arquivo de imagem.
 *
 * Permite personalizar extensões, tipos MIME e mensagens de validação.
 * Quando não informados, utiliza os valores padrão do projeto.
 */
export function criarImagemSchema(opcoes: OpcoesImagemSchema = {}) {
  const extensoesPermitidas = opcoes.extensoesPermitidas ?? EXTENSOES_IMAGEM_PERMITIDAS;

  const tiposMimePermitidos = opcoes.tiposMimePermitidos ?? TIPOS_MIME_IMAGEM_PERMITIDOS;

  const mensagens = {
    ...MENSAGENS_PADRAO,
    ...opcoes.mensagens,
  };

  const mimePorExtensao: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };

  return z.instanceof(File).superRefine((arquivo, contexto) => {
    if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
      contexto.addIssue({
        code: "custom",
        message: mensagens.tamanhoMaximo,
      });
    }

    const extensao = arquivo.name.split(".").pop()?.toLowerCase();

    if (!extensao || !extensoesPermitidas.includes(extensao)) {
      contexto.addIssue({
        code: "custom",
        message: mensagens.formatoInvalido,
      });
      return;
    }

    if (!tiposMimePermitidos.includes(arquivo.type)) {
      contexto.addIssue({
        code: "custom",
        message: mensagens.tipoMimeInvalido,
      });
      return;
    }

    if (mimePorExtensao[extensao] !== arquivo.type) {
      contexto.addIssue({
        code: "custom",
        message: mensagens.extensaoMimeIncompativel,
      });
    }
  });
}

/**
 * Schema padrão para validação individual de imagens.
 */
export const imagemSchema = criarImagemSchema();

/**
 * Valida uma coleção de imagens utilizando as mensagens padrão.
 */
export const imagensSchema = criarImagensSchema();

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

/**
 * Cria um schema para validar uma coleção de imagens.
 *
 * Reutiliza criarImagemSchema para validar individualmente cada arquivo.
 * Permite personalizar extensões, MIME types e mensagens.
 */
export function criarImagensSchema(opcoes: OpcoesImagemSchema = {}) {
  const schemaImagem = criarImagemSchema(opcoes);
  return z.array(schemaImagem);
}

export type Imagem = z.infer<typeof imagemSchema>;
export type Imagens = z.infer<typeof imagensSchema>;
export type ImagensOtimizadas = z.infer<typeof imagensOtimizadasSchema>;
