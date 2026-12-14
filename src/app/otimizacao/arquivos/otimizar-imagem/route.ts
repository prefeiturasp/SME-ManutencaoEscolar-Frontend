import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { otimizarImagem } from "@/actions/arquivos/otimizar-imagem";
import {
  EXTENSOES_IMAGEM_OTIMIZAVEIS,
  TAMANHO_MAXIMO_IMAGEM,
  TIPOS_MIME_IMAGEM_OTIMIZAVEIS,
} from "@/constants/imagens";

/**
 * Define o ambiente de execução da rota.
 *
 * O runtime Node.js é necessário porque a otimização utiliza a biblioteca Sharp,
 * que realiza o processamento das imagens no servidor.
 */
export const runtime = "nodejs";

/**
 * Padroniza as respostas de erro da API de otimização de imagens.
 *
 * @param mensagem - Descrição do erro que será apresentada ao cliente.
 * @param status - Código HTTP correspondente ao erro.
 * @returns Resposta JSON contendo a mensagem e o status HTTP informado.
 */
function respostaErro(mensagem: string, status: number) {
  return NextResponse.json({ mensagem }, { status });
}

/**
 * Verifica se um valor recebido pelo FormData representa um arquivo.
 *
 * Evita utilizar `instanceof File`, pois o objeto File pode pertencer
 * a outro contexto de execução (realm), especialmente durante os testes
 * com jsdom e no processamento de requisições multipart.
 *
 * A verificação utiliza as propriedades e o método necessários para
 * identificar e processar o arquivo recebido.
 *
 * @param valor - Valor obtido do FormData.
 * @returns `true` quando o valor possui a estrutura esperada de um arquivo.
 */
function ehArquivo(valor: FormDataEntryValue | null): valor is File {
  return (
    valor !== null &&
    typeof valor !== "string" &&
    typeof valor.name === "string" &&
    typeof valor.size === "number" &&
    typeof valor.type === "string" &&
    typeof valor.arrayBuffer === "function"
  );
}

/**
 * Recebe uma imagem, valida seus dados e realiza sua otimização para WebP.
 *
 * Esta rota processa **uma imagem por requisição**. O frontend realiza
 * uma chamada para cada imagem selecionada, podendo executar essas chamadas
 * simultaneamente.
 *
 * Responsabilidades desta rota:
 * - Verificar se o usuário possui uma sessão autenticada.
 * - Ler o arquivo enviado por meio de FormData.
 * - Validar a existência e o conteúdo do arquivo.
 * - Validar o tamanho individual da imagem, limitado a 2 MB.
 * - Validar a extensão e o tipo MIME permitido.
 * - Executar a otimização e conversão da imagem para WebP utilizando Sharp.
 * - Retornar a imagem otimizada ao frontend.
 *
 * Importante: como cada requisição processa somente uma imagem, esta rota
 * não controla o tamanho acumulado de todas as imagens selecionadas.
 *
 * @param request - Requisição HTTP contendo a imagem no campo `arquivo`.
 * @returns Imagem otimizada em WebP ou resposta de erro com o status adequado.
 */
export async function POST(request: Request) {
  const cookieStore = await cookies();
  const possuiSessao = Boolean(
    cookieStore.get("accessToken")?.value || cookieStore.get("refreshToken")?.value,
  );

  if (!possuiSessao) {
    return respostaErro("Sessão expirada. Faça login novamente.", 401);
  }

  let formulario: FormData;

  try {
    formulario = await request.formData();
  } catch {
    return respostaErro("Não foi possível ler o arquivo enviado.", 400);
  }

  const arquivo = formulario.get("arquivo");

  if (!ehArquivo(arquivo)) {
    return respostaErro("Nenhuma imagem foi enviada.", 400);
  }

  if (arquivo.size === 0) {
    return respostaErro("O arquivo enviado está vazio.", 400);
  }

  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
    return respostaErro("A imagem excede o tamanho máximo permitido.", 413);
  }

  const extensao = arquivo.name.split(".").pop()?.toLowerCase();
  if (!extensao || !EXTENSOES_IMAGEM_OTIMIZAVEIS.includes(extensao)) {
    return respostaErro("Formato de imagem não permitido. Utilize JPG, JPEG ou PNG.", 415);
  }

  const tipoMimePermitido = TIPOS_MIME_IMAGEM_OTIMIZAVEIS.includes(arquivo.type);

  if (!tipoMimePermitido) {
    return NextResponse.json(
      {
        mensagem: "Tipo de imagem não permitido.",
        detalhes: {
          nome: arquivo.name,
          tipo: arquivo.type,
          extensao,
        },
        status: 415,
      },
      { status: 415 },
    );
  }

  try {
    // A Sharp processa o conteúdo real da imagem e realiza sua conversão para WebP.
    const imagemWebp = await otimizarImagem(arquivo);

    return new Response(new Uint8Array(imagemWebp), {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(imagemWebp.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (error_) {
    console.error("[Otimização de imagem] Erro ao processar arquivo:", {
      nomeArquivo: arquivo.name,
      tipo: arquivo.type,
      tamanho: arquivo.size,
      error_,
    });

    return respostaErro("Não foi possível otimizar a imagem enviada.", 422);
  }
}
