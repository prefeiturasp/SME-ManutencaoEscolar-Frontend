import { describe, expect, it } from "vitest";

import {
  documentoResponsavelTecnicoSchema,
  excedeLimiteTotalAnexosResponsaveis,
  MENSAGEM_LIMITE_TOTAL_ANEXOS,
  obterErroValidacaoAnexoResponsavelTecnico,
  obterTamanhoTotalAnexosResponsaveis,
} from "@/features/empresa/schemas/arquivoResponsavelTecnico.schema";

import { TAMANHO_MAXIMO_ARQUIVO, TAMANHO_MAXIMO_TOTAL_ARQUIVOS } from "@/constants/constants";

describe("arquivoResponsavelTecnico.schema", () => {
  it("aceita PDF válido", () => {
    const arquivo = new File(["pdf"], "documento.pdf", {
      type: "application/pdf",
    });

    expect(documentoResponsavelTecnicoSchema.safeParse(arquivo).success).toBe(true);
  });

  it("rejeita PDF acima do limite", () => {
    const arquivo = new File([new Uint8Array(TAMANHO_MAXIMO_ARQUIVO + 1)], "documento.pdf", {
      type: "application/pdf",
    });

    expect(documentoResponsavelTecnicoSchema.safeParse(arquivo).success).toBe(false);
  });

  it("rejeita extensão diferente de PDF", () => {
    const arquivo = new File(["imagem"], "foto.jpg", {
      type: "image/jpeg",
    });

    const resultado = documentoResponsavelTecnicoSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues[0].message).toContain("Formato de arquivo inválido");
    }
  });

  it("rejeita PDF com MIME incorreto", () => {
    const arquivo = new File(["pdf"], "documento.pdf", {
      type: "application/octet-stream",
    });

    const resultado = documentoResponsavelTecnicoSchema.safeParse(arquivo);

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues[0].message).toContain("application/pdf");
    }
  });

  it("retorna undefined para anexo PDF válido", () => {
    const arquivo = new File(["pdf"], "documento.pdf", {
      type: "application/pdf",
    });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeUndefined();
  });

  it("retorna undefined para imagem válida", () => {
    const arquivo = new File(["imagem"], "foto.jpg", {
      type: "image/jpeg",
    });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeUndefined();
  });

  it("retorna erro para imagem inválida", () => {
    const arquivo = new File(["imagem"], "foto.jpg", {
      type: "application/pdf",
    });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeDefined();
  });

  it("calcula tamanho de arquivos novos e anexos existentes", () => {
    const resultado = obterTamanhoTotalAnexosResponsaveis([
      {
        anexos: [
          new File([new Uint8Array(100)], "a.pdf"),
          { tamanho_bytes: 200 },
          { tamanho_bytes: undefined },
        ],
      },
      {},
      {
        anexos: [{ tamanho_bytes: 300 }],
      },
    ]);

    expect(resultado).toBe(600);
  });

  it("não ultrapassa limite quando total é exatamente 10 MB", () => {
    expect(
      excedeLimiteTotalAnexosResponsaveis([
        { anexos: [{ tamanho_bytes: TAMANHO_MAXIMO_TOTAL_ARQUIVOS }] },
      ]),
    ).toBe(false);
  });

  it("ultrapassa limite quando total é maior que 10 MB", () => {
    expect(
      excedeLimiteTotalAnexosResponsaveis([
        { anexos: [{ tamanho_bytes: TAMANHO_MAXIMO_TOTAL_ARQUIVOS + 1 }] },
      ]),
    ).toBe(true);
  });

  it("mantém a mensagem de limite definida", () => {
    expect(MENSAGEM_LIMITE_TOTAL_ANEXOS).toContain("10 MB");
  });

  it("deve utilizar o schema de documento para arquivos PDF", () => {
    const arquivo = new File(["pdf"], "documento.pdf", {
      type: "application/pdf",
    });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeUndefined();
  });

  it("deve validar imagem utilizando imagemSchema", () => {
    const arquivo = new File([new Uint8Array([137, 80, 78, 71])], "foto.png", {
      type: "image/png",
    });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeUndefined();
  });

  it("deve validar PDF utilizando documentoResponsavelTecnicoSchema", () => {
    const arquivo = new File(["conteudo PDF"], "documento.pdf", { type: "application/pdf" });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeUndefined();
  });

  it("deve retornar erro quando imagem possuir formato inválido", () => {
    const arquivo = new File(["conteudo"], "foto.png", { type: "application/pdf" });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeDefined();
  });

  // --- Novos testes para cobrir as linhas demarcadas ---

  it("extrai extensão em maiúsculas e valida PDF (linha 34)", () => {
    const arquivo = new File(["pdf"], "DOCUMENTO.PDF", {
      type: "application/pdf",
    });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeUndefined();
  });

  it("trata arquivo sem extensão como não-PDF e usa documentoResponsavelTecnicoSchema (linhas 34 e 59-61)", () => {
    const arquivo = new File(["pdf"], "documento", {
      type: "application/pdf",
    });

    const erro = obterErroValidacaoAnexoResponsavelTecnico(arquivo);

    expect(erro).toBeDefined();
    expect(erro).toContain("Formato de arquivo inválido");
  });

  it("seleciona imagemSchema para extensão de imagem permitida (linhas 59-61)", () => {
    const arquivo = new File([new Uint8Array([137, 80, 78, 71])], "FOTO.PNG", {
      type: "image/png",
    });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeUndefined();
  });

  it("seleciona documentoResponsavelTecnicoSchema para extensão PDF (linhas 59-61)", () => {
    const arquivo = new File(["pdf"], "documento.PDF", {
      type: "application/pdf",
    });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeUndefined();
  });
});
