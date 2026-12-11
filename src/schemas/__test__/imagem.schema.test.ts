import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  criarImagemSchema,
  excedeLimiteTotalImagens,
  imagemSchema,
  imagensOtimizadasSchema,
  imagensSchema,
} from "../imagem.schema";

import { MENSAGEM_LIMITE_TOTAL_ARQUIVOS } from "@/constants/constants";
import { TAMANHO_MAXIMO_IMAGEM } from "@/constants/imagens";

const MEGABYTE = 1024 * 1024;

const criarImagem = (nome: string, tamanho: number, tipo: string): File =>
  new File([new Uint8Array(tamanho)], nome, { type: tipo });

beforeEach(() => {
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
    ["FOTO.JPG", "image/jpeg"],
    ["FOTO.PNG", "image/png"],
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
    ["arquivo", "image/png"],
  ])("rejeita extensão não permitida: %s", (nome, tipo) => {
    const arquivo = criarImagem(nome, 1024, tipo);

    const resultado = imagemSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A imagem deve ser um arquivo PNG, JPG, JPEG ou WEBP.",
        }),
      );
    }
  });

  it.each([
    ["foto.jpg", "image/png"],
    ["foto.png", "image/jpeg"],
    ["foto.webp", "image/png"],
  ])("rejeita extensão incompatível com MIME: %s", (nome, tipo) => {
    const arquivo = criarImagem(nome, 1024, tipo);

    const resultado = imagemSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A extensão do arquivo não corresponde ao seu tipo.",
        }),
      );
    }
  });

  it("rejeita tipo MIME não permitido", () => {
    const arquivo = criarImagem("foto.jpg", 1024, "image/gif");

    const resultado = imagemSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "Tipo de arquivo não permitido.",
        }),
      );
    }
  });
});

describe("criarImagemSchema", () => {
  const logoImagemSchema = criarImagemSchema({
    extensoesPermitidas: ["png", "jpg", "jpeg"],
    tiposMimePermitidos: ["image/png", "image/jpeg"],
    mensagens: {
      tamanhoMaximo: "A logo não pode ultrapassar 2 MB.",
      formatoInvalido: "A logo deve ser um arquivo PNG, JPG ou JPEG.",
      tipoMimeInvalido: "A logo deve ser um arquivo PNG, JPG ou JPEG.",
    },
  });

  it.each([
    ["logo.png", "image/png"],
    ["logo.jpg", "image/jpeg"],
    ["logo.jpeg", "image/jpeg"],
  ])("aceita o formato personalizado %s", (nome, tipo) => {
    const arquivo = criarImagem(nome, 1024, tipo);

    expect(logoImagemSchema.safeParse(arquivo).success).toBe(true);
  });

  it.each([
    ["logo.webp", "image/webp"],
    ["logo.gif", "image/gif"],
    ["logo.pdf", "application/pdf"],
    ["logo", "image/png"],
  ])("rejeita formato não permitido: %s", (nome, tipo) => {
    const arquivo = criarImagem(nome, 1024, tipo);

    const resultado = logoImagemSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A logo deve ser um arquivo PNG, JPG ou JPEG.",
        }),
      );
    }
  });

  it("utiliza mensagem personalizada para tamanho máximo", () => {
    const arquivo = criarImagem("logo.png", TAMANHO_MAXIMO_IMAGEM + 1, "image/png");

    const resultado = logoImagemSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A logo não pode ultrapassar 2 MB.",
        }),
      );
    }
  });

  it("utiliza mensagem personalizada para tipo MIME não permitido", () => {
    const arquivo = criarImagem("logo.jpg", 1024, "image/gif");

    const resultado = logoImagemSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A logo deve ser um arquivo PNG, JPG ou JPEG.",
        }),
      );
    }
  });

  it("mantém a mensagem padrão de incompatibilidade entre extensão e MIME", () => {
    const arquivo = criarImagem("logo.png", 1024, "image/jpeg");

    const resultado = logoImagemSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A extensão do arquivo não corresponde ao seu tipo.",
        }),
      );
    }
  });
});

describe("imagensSchema", () => {
  it("aceita uma coleção de imagens válidas", () => {
    const arquivos = [
      criarImagem("foto-1.jpg", 1024, "image/jpeg"),
      criarImagem("foto-2.png", 1024, "image/png"),
      criarImagem("foto-3.webp", 1024, "image/webp"),
    ];

    expect(imagensSchema.safeParse(arquivos).success).toBe(true);
  });

  it("aceita uma coleção vazia", () => {
    expect(imagensSchema.safeParse([]).success).toBe(true);
  });

  it("rejeita imagem individual acima de 2 MB", () => {
    const arquivos = [criarImagem("foto-grande.png", TAMANHO_MAXIMO_IMAGEM + 1, "image/png")];

    const resultado = imagensSchema.safeParse(arquivos);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A imagem deve ter no máximo 2 MB.",
        }),
      );
    }
  });

  it("rejeita coleção com formato inválido", () => {
    const arquivos = [
      criarImagem("foto.png", 1024, "image/png"),
      criarImagem("documento.pdf", 1024, "application/pdf"),
    ];

    const resultado = imagensSchema.safeParse(arquivos);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A imagem deve ser um arquivo PNG, JPG, JPEG ou WEBP.",
        }),
      );
    }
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

  it("utiliza a identificação informada na mensagem do log", () => {
    const arquivos = [criarImagem("foto.png", 1024, "image/png")];

    excedeLimiteTotalImagens(arquivos, "Teste de upload");

    expect(console.log).toHaveBeenCalledWith(
      "[Teste de upload] Soma dos arquivos:",
      expect.objectContaining({
        quantidadeArquivos: 1,
        ultrapassouLimite: false,
      }),
    );
  });
});

describe("imagensOtimizadasSchema", () => {
  it("aceita conjunto de imagens cuja soma seja inferior a 10 MB", () => {
    const arquivos = Array.from({ length: 5 }, (_, indice) =>
      criarImagem(`foto-${indice}.webp`, 1_800_000, "image/webp"),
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
    const arquivos = Array.from({ length: 6 }, (_, indice) =>
      criarImagem(`foto-${indice}.webp`, TAMANHO_MAXIMO_IMAGEM, "image/webp"),
    );

    const resultado = imagensOtimizadasSchema.safeParse(arquivos);

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: MENSAGEM_LIMITE_TOTAL_ARQUIVOS,
        }),
      );
    }
  });

  it("rejeita imagem individual acima de 2 MB mesmo quando o total é inferior a 10 MB", () => {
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

  it("aceita coleção vazia", () => {
    expect(imagensOtimizadasSchema.safeParse([]).success).toBe(true);
  });
});
