import { describe, expect, it } from "vitest";

import { TAMANHO_MAXIMO_IMAGEM } from "@/constants/imagens";
import { profissionalSchema } from "../schemas/profissional.schema";
import { MENSAGEM_LIMITE_TOTAL_ARQUIVOS } from "@/constants/constants";

const dadosValidos = {
  nome: "João da Silva",
  rg: "123456789",
  cpf: "123.456.789-01",
  status: "true" as const,
  funcoes: [{ uuid_cargo: "cargo-uuid", documentos: [] }],
};

function criarImagem(nome: string, tamanho = 1, tipo = "image/png"): File {
  return new File([new Uint8Array(tamanho)], nome, { type: tipo });
}

describe("profissionalSchema", () => {
  it("normaliza os documentos e o status do profissional", () => {
    expect(profissionalSchema.parse(dadosValidos)).toEqual({
      ...dadosValidos,
      rg: "123456789",
      cpf: "12345678901",
      status: true,
    });
  });

  it("aceita RG alfanumérico e normaliza letras para maiúsculas", () => {
    expect(profissionalSchema.parse({ ...dadosValidos, rg: "12345678x" }).rg).toBe("12345678X");

    expect(profissionalSchema.safeParse({ ...dadosValidos, rg: "12.345.678-9" }).success).toBe(
      false,
    );

    expect(profissionalSchema.safeParse({ ...dadosValidos, rg: "123456-@" }).success).toBe(false);
  });

  it("aceita RG de 7 a 20 caracteres e rejeita fora desse tamanho", () => {
    const rgComTamanho = (tamanho: number) => "A1".repeat(tamanho).slice(0, tamanho);

    expect(
      profissionalSchema.safeParse({
        ...dadosValidos,
        rg: rgComTamanho(7),
      }).success,
    ).toBe(true);

    expect(
      profissionalSchema.safeParse({
        ...dadosValidos,
        rg: rgComTamanho(20),
      }).success,
    ).toBe(true);

    expect(
      profissionalSchema.safeParse({
        ...dadosValidos,
        rg: rgComTamanho(6),
      }).success,
    ).toBe(false);

    expect(
      profissionalSchema.safeParse({
        ...dadosValidos,
        rg: rgComTamanho(21),
      }).success,
    ).toBe(false);
  });

  it("exige o arquivo de cada documento associado à função", () => {
    const resultado = profissionalSchema.safeParse({
      ...dadosValidos,
      funcoes: [
        {
          uuid_cargo: "cargo-uuid",
          documentos: [{ arquivo: [] }],
        },
      ],
    });

    expect(resultado.success).toBe(false);
    expect(resultado.error?.issues[0].message).toBe("O documento é obrigatório!");
  });

  it("aceita imagem com exatamente 2 MB", () => {
    const resultado = profissionalSchema.safeParse({
      ...dadosValidos,
      funcoes: [
        {
          uuid_cargo: "cargo-uuid",
          documentos: [{ arquivo: [criarImagem("foto.png", TAMANHO_MAXIMO_IMAGEM)] }],
        },
      ],
    });

    expect(resultado.success).toBe(true);
  });

  it("rejeita arquivo acima do tamanho máximo individual", () => {
    const arquivoGrande = criarImagem("grande.png", TAMANHO_MAXIMO_IMAGEM + 1);

    const resultado = profissionalSchema.safeParse({
      ...dadosValidos,
      funcoes: [
        {
          uuid_cargo: "cargo-uuid",
          documentos: [{ arquivo: [arquivoGrande] }],
        },
      ],
    });

    expect(resultado.success).toBe(false);

    expect(resultado.error?.issues).toContainEqual(
      expect.objectContaining({
        message: "A imagem deve ter no máximo 2 MB.",
        path: ["funcoes", 0, "documentos", 0, "arquivo", 0],
      }),
    );
  });

  it.each(["documento.pdf", "documento.gif", "documento"])(
    "rejeita arquivo com formato inválido (%s)",
    (nome) => {
      const arquivo = new File(["x"], nome, { type: "application/pdf" });

      const resultado = profissionalSchema.safeParse({
        ...dadosValidos,
        funcoes: [
          {
            uuid_cargo: "cargo-uuid",
            documentos: [{ arquivo: [arquivo] }],
          },
        ],
      });

      expect(resultado.success).toBe(false);

      expect(resultado.error?.issues).toContainEqual(
        expect.objectContaining({
          message: "A imagem deve ser um arquivo PNG, JPG, JPEG ou WEBP.",
          path: ["funcoes", 0, "documentos", 0, "arquivo", 0],
        }),
      );
    },
  );

  it("rejeita extensão cujo MIME não corresponde", () => {
    const arquivo = new File(["x"], "foto.png", { type: "image/jpeg" });

    const resultado = profissionalSchema.safeParse({
      ...dadosValidos,
      funcoes: [
        {
          uuid_cargo: "cargo-uuid",
          documentos: [{ arquivo: [arquivo] }],
        },
      ],
    });

    expect(resultado.success).toBe(false);

    expect(resultado.error?.issues).toContainEqual(
      expect.objectContaining({
        message: "A extensão do arquivo não corresponde ao seu tipo.",
        path: ["funcoes", 0, "documentos", 0, "arquivo", 0],
      }),
    );
  });

  it("aceita extensões permitidas independentemente de maiúsculas", () => {
    const arquivos = [
      criarImagem("a.PNG", 1, "image/png"),
      criarImagem("b.Jpg", 1, "image/jpeg"),
      criarImagem("c.jpeg", 1, "image/jpeg"),
      criarImagem("d.WEBP", 1, "image/webp"),
    ];

    const resultado = profissionalSchema.safeParse({
      ...dadosValidos,
      funcoes: [
        {
          uuid_cargo: "cargo-uuid",
          documentos: arquivos.map((arquivo) => ({ arquivo: [arquivo] })),
        },
      ],
    });

    expect(resultado.success).toBe(true);
  });

  it("aceita documento já persistido sem novo arquivo", () => {
    const resultado = profissionalSchema.safeParse({
      ...dadosValidos,
      funcoes: [
        {
          uuid_cargo: "cargo-uuid",
          documentos: [{ uuid: "documento-1" }],
        },
      ],
    });

    expect(resultado.success).toBe(true);
  });

  it("permite arquivos cuja soma seja exatamente 10 MB", () => {
    const documentos = Array.from({ length: 5 }, (_, index) => ({
      uuid: `documento-${index + 1}`,
      arquivo: [criarImagem(`arquivo-${index + 1}.png`, TAMANHO_MAXIMO_IMAGEM)],
    }));

    const resultado = profissionalSchema.safeParse({
      ...dadosValidos,
      funcoes: [{ uuid_cargo: "cargo-uuid", documentos }],
    });

    expect(resultado.success).toBe(true);
  });

  it("rejeita arquivos cuja soma ultrapasse 10 MB em diferentes funções", () => {
    const documentosPrimeiraFuncao = Array.from({ length: 3 }, (_, index) => ({
      uuid: `documento-a-${index + 1}`,
      arquivo: [criarImagem(`arquivo-a-${index + 1}.png`, TAMANHO_MAXIMO_IMAGEM)],
    }));

    const documentosSegundaFuncao = [
      ...Array.from({ length: 2 }, (_, index) => ({
        uuid: `documento-b-${index + 1}`,
        arquivo: [criarImagem(`arquivo-b-${index + 1}.png`, TAMANHO_MAXIMO_IMAGEM)],
      })),
      {
        uuid: "documento-b-3",
        arquivo: [criarImagem("arquivo-b-3.png", 1)],
      },
    ];

    const resultado = profissionalSchema.safeParse({
      ...dadosValidos,
      funcoes: [
        {
          uuid_cargo: "cargo-1",
          documentos: documentosPrimeiraFuncao,
        },
        {
          uuid_cargo: "cargo-2",
          documentos: documentosSegundaFuncao,
        },
      ],
    });

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      const errosDeLimite = resultado.error.issues.filter(
        (issue) => issue.message === MENSAGEM_LIMITE_TOTAL_ARQUIVOS,
      );

      expect(errosDeLimite).toHaveLength(6);

      expect(errosDeLimite).toContainEqual(
        expect.objectContaining({
          path: ["funcoes", 0, "documentos", 0, "arquivo"],
        }),
      );

      expect(errosDeLimite).toContainEqual(
        expect.objectContaining({
          path: ["funcoes", 1, "documentos", 2, "arquivo"],
        }),
      );
    }
  });
});
