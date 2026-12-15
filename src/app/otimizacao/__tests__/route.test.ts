import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookies, otimizarImagem } = vi.hoisted(() => ({
  cookies: vi.fn(),
  otimizarImagem: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies }));
vi.mock("@/actions/arquivos/otimizar-imagem", () => ({ otimizarImagem }));

import { POST } from "@/app/otimizacao/arquivos/otimizar-imagem/route";
import { TAMANHO_MAXIMO_ARQUIVO } from "@/constants/constants";

function criarRequisicao(arquivo?: File): Request {
  const formulario = new FormData();

  if (arquivo) {
    formulario.append("arquivo", arquivo, arquivo.name);
  }

  return {
    headers: new Headers(),
    formData: vi.fn().mockResolvedValue(formulario),
  } as unknown as Request;
}

describe("POST /otimizacao/arquivos/otimizar-imagem", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    cookies.mockResolvedValue({
      get: (nome: string) => (nome === "accessToken" ? { value: "token-teste" } : undefined),
    });
    otimizarImagem.mockResolvedValue(Buffer.from("webp"));
  });

  it("retorna 401 quando não existe sessão", async () => {
    cookies.mockResolvedValue({ get: () => undefined });

    const resposta = await POST(criarRequisicao());

    expect(resposta.status).toBe(401);
  });

  it("retorna 400 quando nenhum arquivo é enviado", async () => {
    const resposta = await POST(criarRequisicao());

    expect(resposta.status).toBe(400);
    expect(otimizarImagem).not.toHaveBeenCalled();
  });

  it("rejeita extensões não permitidas", async () => {
    const arquivo = new File(["pdf"], "documento.pdf", {
      type: "application/pdf",
    });

    const resposta = await POST(criarRequisicao(arquivo));

    expect(resposta.status).toBe(415);
    expect(otimizarImagem).not.toHaveBeenCalled();
  });

  it("converte uma imagem JPG e retorna conteúdo WebP", async () => {
    const arquivo = new File(["jpeg"], "foto.jpg", { type: "image/jpeg" });

    const resposta = await POST(criarRequisicao(arquivo));

    expect(resposta.status).toBe(200);
    expect(resposta.headers.get("content-type")).toBe("image/webp");
    expect(await resposta.text()).toBe("webp");
    expect(otimizarImagem).toHaveBeenCalledWith(arquivo);
  });

  it("retorna 422 quando a Sharp não consegue processar a imagem", async () => {
    otimizarImagem.mockRejectedValue(new Error("Imagem inválida"));
    const arquivo = new File(["jpeg"], "foto.jpg", { type: "image/jpeg" });

    const resposta = await POST(criarRequisicao(arquivo));

    expect(resposta.status).toBe(422);
  });

  it("retorna 400 quando não consegue ler o formulário", async () => {
    const request = {
      formData: vi.fn().mockRejectedValue(new Error("Falha")),
    } as unknown as Request;

    const resposta = await POST(request);

    expect(resposta.status).toBe(400);
  });

  it("retorna 400 quando o arquivo está vazio", async () => {
    const arquivo = new File([], "foto.jpg", { type: "image/jpeg" });
    const resposta = await POST(criarRequisicao(arquivo));

    expect(resposta.status).toBe(400);
  });

  it("retorna 413 quando o arquivo ultrapassa 2 MB", async () => {
    const arquivo = new File([new Uint8Array(TAMANHO_MAXIMO_ARQUIVO + 1)], "foto.jpg", {
      type: "image/jpeg",
    });

    const resposta = await POST(criarRequisicao(arquivo));

    expect(resposta.status).toBe(413);
  });

  it("retorna 415 quando o MIME não corresponde ao permitido", async () => {
    const arquivo = new File(["imagem"], "foto.jpg", {
      type: "application/pdf",
    });

    const resposta = await POST(criarRequisicao(arquivo));

    expect(resposta.status).toBe(415);
    expect(await resposta.json()).toMatchObject({
      mensagem: "Tipo de imagem não permitido.",
      status: 415,
      detalhes: {
        nome: "foto.jpg",
        tipo: "application/pdf",
        extensao: "jpg",
      },
    });
  });

  it("aceita sessão autenticada pelo refreshToken", async () => {
    cookies.mockResolvedValue({
      get: (nome: string) => (nome === "refreshToken" ? { value: "refresh-teste" } : undefined),
    });

    const arquivo = new File(["imagem"], "foto.png", {
      type: "image/png",
    });

    const resposta = await POST(criarRequisicao(arquivo));

    expect(resposta.status).toBe(200);
  });

  it("retorna 400 quando o campo arquivo contém texto", async () => {
    const request = {
      formData: vi.fn().mockResolvedValue(new FormData()),
    } as unknown as Request;

    const formulario = new FormData();
    formulario.append("arquivo", "não é um arquivo");

    request.formData = vi.fn().mockResolvedValue(formulario);

    const resposta = await POST(request);

    expect(resposta.status).toBe(400);
  });
});
