import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const toBuffer = vi.fn();
  const webp = vi.fn(() => ({ toBuffer }));
  const rotate = vi.fn(() => ({ webp }));
  const metadata = vi.fn();

  return {
    sharp: vi.fn(() => ({ metadata, rotate })),
    metadata,
    rotate,
    webp,
    toBuffer,
  };
});

vi.mock("server-only", () => ({}));
vi.mock("sharp", () => ({ default: mocks.sharp }));

import { otimizarImagem } from "@/actions/arquivos/otimizar-imagem";

describe("otimizarImagem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.metadata.mockResolvedValue({ format: "jpeg" });
    mocks.toBuffer.mockResolvedValue(Buffer.from("webp"));
  });

  it.each(["jpeg", "png"])("converte imagem no formato %s", async (format) => {
    mocks.metadata.mockResolvedValue({ format });

    const arquivo = new File(["imagem"], "foto.jpg", { type: "image/jpeg" });
    const resultado = await otimizarImagem(arquivo);

    expect(resultado).toEqual(Buffer.from("webp"));
    expect(mocks.sharp).toHaveBeenCalledWith(expect.any(Buffer), {
      limitInputPixels: 40_000_000,
      failOn: "error",
    });
    expect(mocks.rotate).toHaveBeenCalledOnce();
    expect(mocks.webp).toHaveBeenCalledWith({ quality: 85, effort: 4 });
    expect(mocks.toBuffer).toHaveBeenCalledOnce();
  });

  it.each([{}, { format: undefined }, { format: "gif" }])(
    "rejeita formato não permitido: %o",
    async (metadata) => {
      mocks.metadata.mockResolvedValue(metadata);

      const arquivo = new File(["imagem"], "foto.jpg", { type: "image/jpeg" });

      await expect(otimizarImagem(arquivo)).rejects.toThrow(
        "O conteúdo do arquivo não corresponde a uma imagem JPG, JPEG ou PNG válida.",
      );

      expect(mocks.rotate).not.toHaveBeenCalled();
    },
  );

  it("propaga erro ao ler metadados", async () => {
    mocks.metadata.mockRejectedValue(new Error("Imagem corrompida"));

    const arquivo = new File(["imagem"], "foto.jpg", { type: "image/jpeg" });

    await expect(otimizarImagem(arquivo)).rejects.toThrow("Imagem corrompida");
  });
});