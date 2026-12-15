import { describe, expect, it } from "vitest";

import { TAMANHO_MAXIMO_IMAGEM } from "@/constants/imagens";

import {
  RESPONSAVEL_TECNICO_VAZIO,
  responsavelTecnicoSchema,
} from "@/features/empresa/schemas/responsavelTecnico.schema";

describe("responsavelTecnicoSchema", () => {
  const validData = {
    tipo: "engenheiro_civil",
    nome: "João da Silva",
    telefone: "(11) 98765-4321",
    email: "joao.silva@gmail.com",
    numero_crea: "1234567890/A",
    numero_art: "2026/000000-0",
    anexos: [new File(["conteudo"], "documento.pdf", { type: "application/pdf" })],
  };

  it("deve aceitar dados válidos", () => {
    const result = responsavelTecnicoSchema.safeParse(validData);

    expect(result.success).toBe(true);
  });

  it("deve remover a máscara do telefone", () => {
    const result = responsavelTecnicoSchema.safeParse(validData);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.telefone).toBe("11987654321");
    }
  });

  describe("tipo", () => {
    it("deve rejeitar quando tipo está vazio", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        tipo: "",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Tipo é obrigatório!");
      }
    });

    it("deve rejeitar tipo fora do enum permitido", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        tipo: "arquiteto",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Tipo inválido!");
      }
    });

    it.each(["preposto", "engenheiro_civil", "engenheiro_eletricista"])(
      "deve aceitar o tipo %s",
      (tipo) => {
        const result = responsavelTecnicoSchema.safeParse({
          ...validData,
          tipo,
        });

        expect(result.success).toBe(true);
      },
    );
  });

  describe("nome", () => {
    it("deve rejeitar quando nome está vazio", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        nome: "",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Nome completo é obrigatório!");
      }
    });

    it("deve rejeitar nome com mais de 255 caracteres", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        nome: "a".repeat(256),
      });

      expect(result.success).toBe(false);
    });
  });

  describe("email", () => {
    it("deve rejeitar quando e-mail está vazio", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        email: "",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("E-mail é obrigatório!");
      }
    });

    it("deve rejeitar e-mail inválido", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        email: "invalido",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("E-mail inválido!");
      }
    });
  });

  describe("telefone", () => {
    it("deve rejeitar telefone vazio", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        telefone: "",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Telefone é obrigatório!");
      }
    });

    it("deve rejeitar telefone undefined", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        telefone: undefined,
      });

      expect(result.success).toBe(false);
    });

    it("deve aceitar telefone fixo com 10 dígitos", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        telefone: "1133334444",
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar telefone com quantidade inválida de dígitos", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        telefone: "123456789",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Telefone inválido!");
      }
    });
  });

  describe("numero_crea e numero_art", () => {
    it("deve aceitar ambos vazios para preposto", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        tipo: "preposto",
        numero_crea: "",
        numero_art: "",
      });

      expect(result.success).toBe(true);
    });

    it("deve aceitar ambos ausentes para preposto", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        tipo: "preposto",
        numero_crea: undefined,
        numero_art: undefined,
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar numero_crea com mais de 20 caracteres", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        numero_crea: "a".repeat(21),
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar numero_art com mais de 20 caracteres", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        numero_art: "a".repeat(21),
      });

      expect(result.success).toBe(false);
    });
  });

  describe("obrigatoriedade de numero_crea, numero_art e anexos para engenheiros", () => {
    const arquivo = new File(["conteudo"], "documento.pdf", {
      type: "application/pdf",
    });

    it("deve aceitar preposto sem numero_crea, numero_art e anexos", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        tipo: "preposto",
        numero_crea: "",
        numero_art: "",
        anexos: [],
      });

      expect(result.success).toBe(true);
    });

    it.each(["engenheiro_civil", "engenheiro_eletricista"])(
      "deve rejeitar %s sem numero_crea e numero_art, mesmo sem anexos",
      (tipo) => {
        const result = responsavelTecnicoSchema.safeParse({
          ...validData,
          tipo,
          numero_crea: "",
          numero_art: "",
          anexos: [],
        });

        expect(result.success).toBe(false);
        if (!result.success) {
          const mensagens = result.error.issues.map((issue) => issue.message);
          expect(mensagens).toContain("Número do CREA-SP é obrigatório!");
          expect(mensagens).toContain("Número da ART é obrigatório!");
        }
      },
    );

    it.each(["engenheiro_civil", "engenheiro_eletricista"])(
      "deve rejeitar %s sem anexos mesmo com numero_crea e numero_art preenchidos",
      (tipo) => {
        const result = responsavelTecnicoSchema.safeParse({
          ...validData,
          tipo,
          anexos: [],
        });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues).toContainEqual(
            expect.objectContaining({
              path: ["anexos"],
              message: "Ao menos um anexo é obrigatório!",
            }),
          );
        }
      },
    );

    it("deve rejeitar engenheiro sem numero_crea informado", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        tipo: "engenheiro_civil",
        numero_crea: "",
        anexos: [arquivo],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(
          result.error.issues.some((issue) => issue.message === "Número do CREA-SP é obrigatório!"),
        ).toBe(true);
      }
    });

    it("deve rejeitar engenheiro sem numero_art informado", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        tipo: "engenheiro_civil",
        numero_art: "",
        anexos: [arquivo],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(
          result.error.issues.some((issue) => issue.message === "Número da ART é obrigatório!"),
        ).toBe(true);
      }
    });

    it("deve aceitar engenheiro com numero_crea, numero_art e anexos preenchidos", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        tipo: "engenheiro_eletricista",
        anexos: [arquivo],
      });

      expect(result.success).toBe(true);
    });
  });

  describe("validação dos anexos", () => {
    it("deve aceitar arquivos PDF", () => {
      const pdf = new File(["conteudo"], "documento.pdf", {
        type: "application/pdf",
      });

      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [pdf],
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar PDF acima de 2 MB", () => {
      const pdf = new File([new Uint8Array(TAMANHO_MAXIMO_IMAGEM + 1)], "documento.pdf", {
        type: "application/pdf",
      });

      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [pdf],
      });

      expect(result.success).toBe(false);

      if (!result.success) {
        expect(result.error.issues).toContainEqual(
          expect.objectContaining({
            path: ["anexos"],
            message: "O arquivo deve ter no máximo 2 MB.",
          }),
        );
      }
    });

    it.each([
      ["foto.png", "image/png"],
      ["foto.jpg", "image/jpeg"],
      ["foto.jpeg", "image/jpeg"],
      ["foto.webp", "image/webp"],
    ])("deve aceitar imagem válida %s", (nome, tipoMime) => {
      const imagem = new File(["imagem"], nome, { type: tipoMime });

      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [imagem],
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar imagem acima de 2 MB", () => {
      const imagem = new File([new Uint8Array(TAMANHO_MAXIMO_IMAGEM + 1)], "foto.png", {
        type: "image/png",
      });

      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [imagem],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues).toContainEqual(
          expect.objectContaining({
            path: ["anexos"],
            message: "A imagem deve ter no máximo 2 MB.",
          }),
        );
      }
    });

    it("deve rejeitar formato de imagem não permitido", () => {
      const imagem = new File(["imagem"], "foto.gif", { type: "image/gif" });

      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [imagem],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues).toContainEqual(
          expect.objectContaining({
            path: ["anexos"],
            message: "Formato de arquivo inválido! Formato permitido: PDF.",
          }),
        );
      }
    });

    it("deve rejeitar extensão e tipo MIME incompatíveis", () => {
      const imagem = new File(["imagem"], "foto.png", { type: "image/jpeg" });

      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [imagem],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues).toContainEqual(
          expect.objectContaining({
            path: ["anexos"],
            message: "A extensão do arquivo não corresponde ao seu tipo.",
          }),
        );
      }
    });

    it("deve rejeitar PDF com tipo MIME incompatível", () => {
      const pdf = new File(["conteudo"], "documento.pdf", {
        type: "application/octet-stream",
      });

      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [pdf],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues).toContainEqual(
          expect.objectContaining({
            path: ["anexos"],
            message: "O arquivo PDF deve possuir o tipo application/pdf.",
          }),
        );
      }
    });

    it("deve aceitar anexo existente que não seja uma instância de File", () => {
      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [
          {
            uuid: "anexo-123",
            nome: "documento.pdf",
            arquivo_url: "https://exemplo.com/documento.pdf",
            tamanho_bytes: 1000,
          },
        ],
      });

      expect(result.success).toBe(true);
    });
    it("deve rejeitar arquivo sem extensão", () => {
      const arquivo = new File(["conteudo"], "documento", {
        type: "application/pdf",
      });

      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [arquivo],
      });

      expect(result.success).toBe(false);

      if (!result.success) {
        expect(result.error.issues).toContainEqual(
          expect.objectContaining({
            path: ["anexos"],
            message: "Formato de arquivo inválido! Formato permitido: PDF.",
          }),
        );
      }
    });
    it("deve validar anexo com extensão de imagem", () => {
      const arquivo = new File(["imagem"], "documento.png", {
        type: "image/png",
      });

      const result = responsavelTecnicoSchema.safeParse({
        ...validData,
        anexos: [arquivo],
      });

      expect(result.success).toBe(true);
    });
  });

  describe("RESPONSAVEL_TECNICO_VAZIO", () => {
    it("deve representar um item vazio válido para o formulário", () => {
      expect(RESPONSAVEL_TECNICO_VAZIO).toEqual({
        tipo: "",
        nome: "",
        telefone: "",
        email: "",
        numero_crea: "",
        numero_art: "",
        anexos: [],
      });
    });
  });
});
