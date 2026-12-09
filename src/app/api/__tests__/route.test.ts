import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookies, otimizarImagem } = vi.hoisted(() => ({
  cookies: vi.fn(),
  otimizarImagem: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies }));
vi.mock("@/actions/arquivos/otimizar-imagem", () => ({ otimizarImagem }));

import { POST } from "@/app/api/arquivos/otimizar-imagem/route";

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

describe("POST /api/arquivos/otimizar-imagem", () => {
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

    console.log("Resposta do teste Sharp:", {
      status: resposta.status,
      body: await resposta.clone().json(),
    });

    expect(resposta.status).toBe(422);
  });
});
