import "server-only";

import sharp from "sharp";

export async function otimizarImagem(arquivo: File): Promise<File> {
  const buffer = Buffer.from(await arquivo.arrayBuffer());

  const resultado = await sharp(buffer)
    .rotate()
    .webp({
      quality: 85,
      effort: 4,
    })
    .toBuffer();

  const tamanhoOriginal = buffer.length;
  const tamanhoFinal = resultado.length;

  const reducaoBytes = tamanhoOriginal - tamanhoFinal;
  const percentualReducao =
    (reducaoBytes / tamanhoOriginal) * 100;

  console.log("========== OTIMIZAÇÃO DE IMAGEM ==========");
  console.log(`Arquivo: ${arquivo.name}`);
  console.log(
    `Tamanho original: ${(tamanhoOriginal / 1024).toFixed(2)} KB`,
  );
  console.log(
    `Tamanho otimizado: ${(tamanhoFinal / 1024).toFixed(2)} KB`,
  );
  console.log(
    `Economia: ${(reducaoBytes / 1024).toFixed(2)} KB`,
  );
  console.log(
    `Redução: ${percentualReducao.toFixed(2)}%`,
  );
  console.log("==========================================");

  const novoNome = arquivo.name.replace(
    /\.(jpg|jpeg|png)$/i,
    ".webp",
  );

  return new File([new Uint8Array(resultado)], novoNome, {
    type: "image/webp",
    lastModified: arquivo.lastModified,
  });
}