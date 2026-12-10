import { TIPOS_MIME_IMAGEM } from "@/constants/imagens";

/**
 * Envia uma imagem ao servidor Next.js para otimização e conversão para WebP.
 *
 * Esta função é responsável por integrar o frontend à API de otimização
 * disponibilizada pela rota `/otimizacao/arquivos/otimizar-imagem`.
 *
 * Fluxo de execução:
 * - Verifica se o tipo do arquivo está entre os formatos de imagem permitidos.
 * - Retorna o arquivo original, sem alterações, caso não seja compatível.
 * - Cria um FormData e adiciona o arquivo no campo `arquivo`.
 * - Envia uma requisição HTTP POST para a API de otimização do Next.js.
 * - Trata possíveis erros retornados pela API.
 * - Recupera o conteúdo da imagem otimizada.
 * - Cria um novo arquivo com extensão `.webp` e tipo MIME `image/webp`.
 *
 * A otimização é realizada no servidor, por meio da biblioteca Sharp.
 * Esta função apenas envia o arquivo e converte a resposta recebida em File.
 *
 * Cada chamada processa uma única imagem. Para otimizar vários arquivos,
 * o frontend deve chamar esta função individualmente para cada imagem.
 *
 * @param arquivo - Arquivo selecionado pelo usuário.
 * @returns O arquivo convertido para WebP ou o arquivo original, caso
 *          não seja de um formato compatível.
 * @throws Error Quando a API retorna uma resposta de erro ou ocorre
 *               uma falha na comunicação com o servidor.
 */
export async function otimizarImagemNoServidor(arquivo: File): Promise<File> {
  if (!TIPOS_MIME_IMAGEM.includes(arquivo.type)) {
    return arquivo;
  }

  const formulario = new FormData();
  formulario.append("arquivo", arquivo);

  const resposta = await fetch("/otimizacao/arquivos/otimizar-imagem", {
    method: "POST",
    body: formulario,
  });
  if (!resposta.ok) {
    console.log("resposta otimização", resposta.json());
    let mensagem = "Não foi possível otimizar a imagem. Tente novamente.";

    try {
      const erro = (await resposta.json()) as { mensagem?: string };
      mensagem = erro.mensagem || mensagem;
    } catch {
      // Mantém a mensagem padrão quando a resposta não contém JSON válido.
    }

    throw new Error(mensagem);
  }

  const imagemOtimizada = await resposta.blob();
  const nomeWebp = arquivo.name.replace(/\.(jpe?g|png)$/i, ".webp");

  return new File([imagemOtimizada], nomeWebp, {
    type: "image/webp",
    lastModified: arquivo.lastModified,
  });
}
