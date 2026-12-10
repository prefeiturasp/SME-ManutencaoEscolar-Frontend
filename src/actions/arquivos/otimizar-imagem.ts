import { FORMATOS_IMAGEM_OTIMIZAVEIS  } from "@/constants/imagens";
import "server-only";

import sharp from "sharp";

/**
 * Otimiza uma imagem JPG, JPEG ou PNG, convertendo-a para o formato WebP.
 *
 * Esta função deve ser executada exclusivamente no servidor Node.js,
 * pois utiliza a biblioteca Sharp para processamento das imagens.
 *
 * Etapas do processamento:
 * - Converte o arquivo recebido em um Buffer.
 * - Inicializa o Sharp com limites de segurança para o processamento.
 * - Obtém os metadados e valida o formato real do conteúdo da imagem.
 * - Aplica a orientação correta da imagem com base nos metadados EXIF.
 * - Converte a imagem para WebP, aplicando os parâmetros de qualidade
 *   e esforço de codificação configurados.
 *
 * A validação do formato é realizada com base nos metadados identificados
 * pelo Sharp, e não apenas na extensão ou no tipo MIME informado pelo arquivo.
 *
 * @param arquivo - Arquivo de imagem JPG, JPEG ou PNG a ser otimizado.
 * @returns Buffer contendo os bytes da imagem convertida para WebP.
 * @throws Error Quando o conteúdo não corresponde a uma imagem JPG ou PNG válida
 *               ou quando ocorre uma falha durante o processamento.
 */
export async function otimizarImagem(arquivo: File): Promise<Buffer> {
  const buffer = Buffer.from(await arquivo.arrayBuffer());
  const imagem = sharp(buffer, {
    limitInputPixels: 40_000_000,
    failOn: "error",
  });

  const metadados = await imagem.metadata();
  if (!metadados.format || !FORMATOS_IMAGEM_OTIMIZAVEIS.includes(metadados.format)) {
    throw new Error("O conteúdo do arquivo não corresponde a uma imagem JPG, JPEG ou PNG válida.");
  }

  return imagem
    .rotate()
    .webp({
      quality: 85,
      effort: 4,
    })
    .toBuffer();
}
