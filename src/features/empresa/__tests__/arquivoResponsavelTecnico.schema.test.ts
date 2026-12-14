import { describe, expect, it } from "vitest";

import { TAMANHO_MAXIMO_ARQUIVO, TAMANHO_MAXIMO_TOTAL_ARQUIVOS } from "@/constants/constants";
import {
  documentoResponsavelTecnicoSchema,
  excedeLimiteTotalAnexosResponsaveis,
  obterErroValidacaoAnexoResponsavelTecnico,
  obterTamanhoTotalAnexosResponsaveis,
} from "@/features/empresa/schemas/arquivoResponsavelTecnico.schema";

describe("arquivoResponsavelTecnico.schema", () => {
  it("rejeita PDF acima de 2 MB", () => {
    const arquivo = new File([new Uint8Array(TAMANHO_MAXIMO_ARQUIVO + 1)], "doc.pdf", {
      type: "application/pdf",
    });

    expect(documentoResponsavelTecnicoSchema.safeParse(arquivo).error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ message: "O arquivo deve ter no máximo 2 MB." }),
      ]),
    );
  });

  it("rejeita PDF com MIME incompatível", () => {
    const arquivo = new File(["conteudo"], "doc.pdf", { type: "image/png" });

    expect(documentoResponsavelTecnicoSchema.safeParse(arquivo).error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "O arquivo PDF deve possuir o tipo application/pdf.",
        }),
      ]),
    );
  });

  it("rejeita extensão diferente de PDF", () => {
    const arquivo = new File(["conteudo"], "doc.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });

    expect(documentoResponsavelTecnicoSchema.safeParse(arquivo).error?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "Formato de arquivo inválido! Formato permitido: PDF.",
        }),
      ]),
    );
  });

  it("retorna a primeira mensagem de erro do anexo", () => {
    const arquivo = new File([new Uint8Array(TAMANHO_MAXIMO_ARQUIVO + 1)], "doc.pdf", {
      type: "application/pdf",
    });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBe(
      "O arquivo deve ter no máximo 2 MB.",
    );
  });

  it("retorna undefined para anexo válido", () => {
    const arquivo = new File(["conteudo"], "doc.pdf", { type: "application/pdf" });

    expect(obterErroValidacaoAnexoResponsavelTecnico(arquivo)).toBeUndefined();
  });

  it("soma arquivos novos e anexos persistidos", () => {
    const novoArquivo = new File(["123"], "novo.pdf", { type: "application/pdf" });
    const tamanho = obterTamanhoTotalAnexosResponsaveis([
      { anexos: [novoArquivo, { tamanho_bytes: 10 }, { tamanho_bytes: undefined }] },
      {},
    ]);

    expect(tamanho).toBe(13);
  });

  it("não considera excedido o limite quando o total é igual a 10 MB", () => {
    expect(
      excedeLimiteTotalAnexosResponsaveis([{ anexos: [{ tamanho_bytes: TAMANHO_MAXIMO_TOTAL_ARQUIVOS }] }]),
    ).toBe(false);
  });

  it("considera excedido o limite quando o total ultrapassa 10 MB", () => {
    expect(
      excedeLimiteTotalAnexosResponsaveis([{ anexos: [{ tamanho_bytes: TAMANHO_MAXIMO_TOTAL_ARQUIVOS + 1 }] }]),
    ).toBe(true);
  });
});
