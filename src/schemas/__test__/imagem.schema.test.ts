import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  excedeLimiteTotalImagens,
  imagemSchema,
  imagensOtimizadasSchema,
} from "../imagem.schema";
import { TAMANHO_MAXIMO_IMAGEM } from "@/constants/imagens";

const MEGABYTE = 1024 * 1024;

const criarImagem = (nome: string, tamanho: number, tipo: string): File =>
  new File([new Uint8Array(tamanho)], nome, { type: tipo });

beforeEach(() => {
  // Evita poluir a saída dos testes com os logs temporários da validação.
  vi.spyOn(console, "log").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("imagemSchema", () => {
  it.each([
    ["foto.jpg", "image/jpeg"],
    ["foto.jpeg", "image/jpeg"],
    ["foto.png", "image/png"],
    ["foto.webp", "image/webp"],
  ])("aceita o formato %s", (nome, tipo) => {
    const arquivo = criarImagem(nome, 1024, tipo);

    expect(imagemSchema.safeParse(arquivo).success).toBe(true);
  });

  it("aceita imagem com exatamente 2 MB", () => {
    const arquivo = criarImagem("foto.png", TAMANHO_MAXIMO_IMAGEM, "image/png");

    expect(imagemSchema.safeParse(arquivo).success).toBe(true);
  });

  it("rejeita imagem acima de 2 MB", () => {
    const arquivo = criarImagem("foto.png", TAMANHO_MAXIMO_IMAGEM + 1, "image/png");

    const resultado = imagemSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A imagem deve ter no máximo 2 MB.",
        }),
      );
    }
  });

  it.each([
    ["foto.gif", "image/gif"],
    ["documento.pdf", "application/pdf"],
    ["foto.jpg", "image/png"],
    ["foto.png", "image/jpeg"],
    ["foto.webp", "image/png"],
  ])("rejeita arquivo incompatível: %s (%s)", (nome, tipo) => {
    const arquivo = criarImagem(nome, 1024, tipo);

    expect(imagemSchema.safeParse(arquivo).success).toBe(false);
  });
});

describe("excedeLimiteTotalImagens", () => {
  it("retorna false quando a soma é inferior a 10 MB", () => {
    const arquivos = [
      criarImagem("foto-1.webp", 4 * MEGABYTE, "image/webp"),
      criarImagem("foto-2.webp", 5 * MEGABYTE, "image/webp"),
    ];

    expect(excedeLimiteTotalImagens(arquivos)).toBe(false);
  });

  it("retorna false quando a soma é exatamente 10 MB", () => {
    const arquivos = [
      criarImagem("foto-1.webp", 5 * MEGABYTE, "image/webp"),
      criarImagem("foto-2.webp", 5 * MEGABYTE, "image/webp"),
    ];

    expect(excedeLimiteTotalImagens(arquivos)).toBe(false);
  });

  it("retorna true quando a soma ultrapassa 10 MB", () => {
    const arquivos = [
      criarImagem("foto-1.webp", 5 * MEGABYTE, "image/webp"),
      criarImagem("foto-2.webp", 5 * MEGABYTE + 1, "image/webp"),
    ];

    expect(excedeLimiteTotalImagens(arquivos)).toBe(true);
  });

  it("retorna false quando não existem imagens", () => {
    expect(excedeLimiteTotalImagens([])).toBe(false);
  });
});

describe("imagensOtimizadasSchema", () => {
  it("aceita conjunto de imagens cuja soma seja inferior a 10 MB", () => {
    // Cada imagem respeita o limite individual de 2 MB.
    // A soma é de 9 MB, portanto fica abaixo do limite global de 10 MB.
    const arquivos = Array.from({ length: 5 }, (_, indice) =>
      criarImagem(`foto-${indice}.webp`, 1.8 * MEGABYTE, "image/webp"),
    );

    expect(imagensOtimizadasSchema.safeParse(arquivos).success).toBe(true);
  });

  it("aceita conjunto de imagens cuja soma seja exatamente 10 MB", () => {
    const arquivos = Array.from({ length: 5 }, (_, indice) =>
      criarImagem(`foto-${indice}.webp`, TAMANHO_MAXIMO_IMAGEM, "image/webp"),
    );

    expect(imagensOtimizadasSchema.safeParse(arquivos).success).toBe(true);
  });

  it("rejeita conjunto de imagens que ultrapasse 10 MB", () => {
    const arquivos = Array.from({ length: 5 }, (_, indice) =>
      criarImagem(`foto-${indice}.webp`, TAMANHO_MAXIMO_IMAGEM, "image/webp"),
    );
    arquivos.push(criarImagem("foto-extra.webp", 1, "image/webp"));

    const resultado = imagensOtimizadasSchema.safeParse(arquivos);

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A soma dos arquivos não pode ultrapassar 10 MB!",
        }),
      );
    }
  });

  it("rejeita imagem individual acima de 2 MB, mesmo quando o total é inferior a 10 MB", () => {
    const arquivos = [
      criarImagem("foto-grande.webp", TAMANHO_MAXIMO_IMAGEM + 1, "image/webp"),
      criarImagem("foto-pequena.webp", 1024, "image/webp"),
    ];

    const resultado = imagensOtimizadasSchema.safeParse(arquivos);

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A imagem deve ter no máximo 2 MB.",
        }),
      );
    }
  });
});
