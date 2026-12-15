import { beforeEach, describe, expect, it, vi } from "vitest";

import { otimizarImagemNoServidor } from "@/services/arquivos/otimizar-imagem";

describe("otimizarImagemNoServidor", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("retorna arquivos que não são JPG ou PNG sem alteração", async () => {
    const arquivo = new File(["conteudo"], "documento.pdf", {
      type: "application/pdf",
    });
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const resultado = await otimizarImagemNoServidor(arquivo);

    expect(resultado).toBe(arquivo);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("envia a imagem para otimização e retorna um File WebP", async () => {
    const arquivo = new File(["imagem original"], "foto.jpg", {
      type: "image/jpeg",
      lastModified: 123,
    });
    const blobOtimizado = new Blob(["imagem webp"], { type: "image/webp" });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      blob: vi.fn().mockResolvedValue(blobOtimizado),
    } as unknown as Response);

    const resultado = await otimizarImagemNoServidor(arquivo);

    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(fetchSpy).toHaveBeenCalledWith(
      "/otimizacao/arquivos/otimizar-imagem",
      expect.objectContaining({ method: "POST", body: expect.any(FormData) }),
    );
    expect(resultado).toBeInstanceOf(File);
    expect(resultado.name).toBe("foto.webp");
    expect(resultado.type).toBe("image/webp");
    expect(resultado.lastModified).toBe(123);
  });

  it("usa a mensagem padrão quando a API não retorna uma mensagem", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      json: vi.fn().mockResolvedValue({}),
    } as unknown as Response);
    const arquivo = new File(["conteudo"], "foto.png", { type: "image/png" });

    await expect(otimizarImagemNoServidor(arquivo)).rejects.toThrow(
      "Não foi possível otimizar a imagem. Tente novamente.",
    );
  });

  it("usa a mensagem padrão quando a resposta de erro não contém JSON válido", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      json: vi.fn().mockRejectedValue(new Error("JSON inválido")),
    } as unknown as Response);
    const arquivo = new File(["conteudo"], "foto.png", { type: "image/png" });

    await expect(otimizarImagemNoServidor(arquivo)).rejects.toThrow(
      "Não foi possível otimizar a imagem. Tente novamente.",
    );
  });

  it("propaga a mensagem retornada pela API quando a otimização falha", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      json: vi.fn().mockResolvedValue({ mensagem: "Imagem inválida." }),
    } as unknown as Response);
    const arquivo = new File(["conteudo"], "foto.png", { type: "image/png" });

    await expect(otimizarImagemNoServidor(arquivo)).rejects.toThrow("Imagem inválida.");
  });

  it("utiliza a mensagem padrão quando a resposta de erro não contém mensagem", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      json: vi.fn().mockResolvedValue({}),
    } as unknown as Response);

    const arquivo = new File(["imagem"], "foto.jpg", {
      type: "image/jpeg",
    });

    await expect(otimizarImagemNoServidor(arquivo)).rejects.toThrow(
      "Não foi possível otimizar a imagem. Tente novamente.",
    );
  });

  it("utiliza a mensagem padrão quando a resposta não possui JSON válido", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      json: vi.fn().mockRejectedValue(new Error("JSON inválido")),
    } as unknown as Response);

    const arquivo = new File(["imagem"], "foto.png", {
      type: "image/png",
    });

    await expect(otimizarImagemNoServidor(arquivo)).rejects.toThrow(
      "Não foi possível otimizar a imagem. Tente novamente.",
    );
  });

  it("preserva o nome original quando a extensão não corresponde ao padrão de substituição", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      blob: vi.fn().mockResolvedValue(new Blob(["webp"])),
    } as unknown as Response);

    const arquivo = new File(["imagem"], "foto.jpeg", {
      type: "image/jpeg",
    });

    const resultado = await otimizarImagemNoServidor(arquivo);

    expect(resultado.name).toBe("foto.webp");
  });
});
