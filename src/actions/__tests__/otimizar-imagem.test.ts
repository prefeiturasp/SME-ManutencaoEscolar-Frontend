import { beforeEach, describe, expect, it, vi } from "vitest";

const { metadataMock, rotateMock, webpMock, toBufferMock, sharpMock } = vi.hoisted(() => {
  const metadataMock = vi.fn();
  const rotateMock = vi.fn();
  const webpMock = vi.fn();
  const toBufferMock = vi.fn();
  const sharpMock = vi.fn();
  return { metadataMock, rotateMock, webpMock, toBufferMock, sharpMock };
});

vi.mock("server-only", () => ({}));
vi.mock("sharp", () => ({ default: sharpMock }));

import { otimizarImagem } from "@/actions/arquivos/otimizar-imagem";

describe("otimizarImagem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sharpMock.mockReturnValue({
      metadata: metadataMock,
      rotate: rotateMock,
    });
    rotateMock.mockReturnValue({ webp: webpMock });
    webpMock.mockReturnValue({ toBuffer: toBufferMock });
    metadataMock.mockResolvedValue({ format: "jpeg" });
    toBufferMock.mockResolvedValue(Buffer.from("webp"));
  });

  it.each(["jpeg", "jpg", "png"])("converte imagem %s para WebP", async (format) => {
    metadataMock.mockResolvedValue({ format });
    const arquivo = new File(["imagem"], "foto.jpg", { type: "image/jpeg" });

    const resultado = await otimizarImagem(arquivo);

    expect(sharpMock).toHaveBeenCalledWith(expect.any(Buffer), {
      limitInputPixels: 40_000_000,
      failOn: "error",
    });
    expect(rotateMock).toHaveBeenCalledOnce();
    expect(webpMock).toHaveBeenCalledWith({ quality: 85, effort: 4 });
    expect(resultado).toEqual(Buffer.from("webp"));
  });

  it("rejeita conteúdo cujo formato real não é suportado", async () => {
    metadataMock.mockResolvedValue({ format: "gif" });
    const arquivo = new File(["imagem"], "foto.jpg", { type: "image/jpeg" });

    await expect(otimizarImagem(arquivo)).rejects.toThrow(
      "O conteúdo do arquivo não corresponde a uma imagem JPG, JPEG ou PNG válida.",
    );
    expect(rotateMock).not.toHaveBeenCalled();
  });

  it("rejeita conteúdo sem formato identificado", async () => {
    metadataMock.mockResolvedValue({});
    const arquivo = new File(["conteudo"], "foto.png", { type: "image/png" });

    await expect(otimizarImagem(arquivo)).rejects.toThrow(
      "O conteúdo do arquivo não corresponde a uma imagem JPG, JPEG ou PNG válida.",
    );
  });

  it("propaga falha ao ler os metadados", async () => {
    metadataMock.mockRejectedValue(new Error("Falha ao ler imagem"));
    const arquivo = new File(["conteudo"], "foto.png", { type: "image/png" });

    await expect(otimizarImagem(arquivo)).rejects.toThrow("Falha ao ler imagem");
  });

  it("propaga falha durante a conversão", async () => {
    toBufferMock.mockRejectedValue(new Error("Falha no Sharp"));
    const arquivo = new File(["conteudo"], "foto.png", { type: "image/png" });

    await expect(otimizarImagem(arquivo)).rejects.toThrow("Falha no Sharp");
  });
});
