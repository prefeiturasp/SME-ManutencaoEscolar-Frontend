import { FORMATOS_IMAGEM_PERMITIDOS } from "@/constants/constants";
import "server-only";

import sharp from "sharp";

/**
 * Converte uma imagem JPG, JPEG ou PNG para WebP.
 * Esta função deve ser executada exclusivamente no servidor Node.js.
 */
export async function otimizarImagem(arquivo: File): Promise<Buffer> {
  const buffer = Buffer.from(await arquivo.arrayBuffer());
  const imagem = sharp(buffer, {
    limitInputPixels: 40_000_000,
    failOn: "error",
  });

  const metadados = await imagem.metadata();

  if (!metadados.format || !FORMATOS_IMAGEM_PERMITIDOS.includes(metadados.format)) {
    throw new Error("O conteúdo do arquivo não corresponde a uma imagem JPG ou PNG válida.");
  }

  return imagem
    .rotate()
    .webp({
      quality: 85,
      effort: 4,
    })
    .toBuffer();
}
