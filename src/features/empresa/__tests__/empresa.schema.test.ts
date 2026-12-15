import { describe, expect, it } from "vitest";

import { TAMANHO_MAXIMO_IMAGEM } from "@/constants/imagens";
import { empresaSchema, type EmpresaSchema } from "@/features/empresa/schemas/empresa.schema";
import { TAMANHO_MAXIMO_ARQUIVO } from "@/constants/constants";

describe("empresaSchema", () => {
  const validData = {
    nome: "Empresa XYZ",
    cnpj: "11444777000161",
    status: "true",
    razao_social: "Empresa XYZ LTDA",
    link_rastreio: "https://rastreio.example.com",
    cep: "01310100",
    logradouro: "Avenida Paulista",
    numero: "1000",
    complemento: "Sala 100",
    cidade: "São Paulo",
    estado: "SP",
    responsaveis_tecnicos: [
      {
        tipo: "preposto",
        nome: "Responsável Teste",
        telefone: "11987654321",
        email: "responsavel@example.com",
        numero_crea: "123456789/A",
        numero_art: "2026000000-0",
      },
    ],
  };

  describe("validação de campos obrigatórios", () => {
    it("deve aceitar dados válidos", () => {
      const result = empresaSchema.safeParse(validData);

      expect(result.success).toBe(true);
    });

    it("deve rejeitar quando status não informado", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        status: undefined,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Status é obrigatório!");
      }
    });

    it("deve rejeitar quando nome está vazio", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        nome: "",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Nome é obrigatório!");
      }
    });

    it("deve rejeitar quando razão social está vazia", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        razao_social: "",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Razão social é obrigatória!");
      }
    });

    it("deve rejeitar quando logradouro está vazio", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        logradouro: "",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Logradouro é obrigatório!");
      }
    });

    it("deve rejeitar quando número está vazio", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        numero: "",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Número é obrigatório!");
      }
    });

    it("deve rejeitar quando cidade está vazia", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        cidade: "",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Cidade é obrigatória!");
      }
    });
  });

  it("deve converter status string para booleano", () => {
    const result = empresaSchema.safeParse({
      ...validData,
      status: "false",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe(false);
    }
  });

  describe("validação de CNPJ", () => {
    it("deve aceitar CNPJ válido", () => {
      const result = empresaSchema.safeParse(validData);

      expect(result.success).toBe(true);
    });

    it("deve aceitar CNPJ com máscara", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        cnpj: "11.444.777/0001-61",
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.cnpj).toBe("11444777000161");
      }
    });

    it("deve rejeitar CNPJ inválido", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        cnpj: "abcdefghijklmn", // Não segue padrão [A-Z0-9]{12}\d{2}
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("CNPJ deve conter 14 dígitos!");
      }
    });

    it("deve rejeitar CNPJ com menos de 14 caracteres", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        cnpj: "123456789012",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("CNPJ deve conter 14 dígitos!");
      }
    });
  });

  describe("validação de CEP", () => {
    it("deve aceitar CEP válido", () => {
      const result = empresaSchema.safeParse(validData);

      expect(result.success).toBe(true);
    });

    it("deve aceitar CEP com máscara", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        cep: "01310-100",
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.cep).toBe("01310100");
      }
    });

    it("deve rejeitar CEP com menos de 8 dígitos", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        cep: "0131010",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("CEP deve conter 8 dígitos!");
      }
    });
  });

  describe("validação de link_rastreio", () => {
    it("deve aceitar link HTTPS válido", () => {
      const result = empresaSchema.safeParse(validData);

      expect(result.success).toBe(true);
    });

    it("deve aceitar link_rastreio vazio como opcional", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        link_rastreio: "",
      });

      expect(result.success).toBe(true);
    });

    it("deve aceitar link_rastreio undefined como opcional", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        link_rastreio: undefined,
      });

      expect(result.success).toBe(true);
    });

    it("deve aceitar link HTTP", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        link_rastreio: "http://rastreio.example.com",
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar link sem protocolo", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        link_rastreio: "rastreio.example.com",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          'O endereço deve começar com "http://" ou "https://".',
        );
      }
    });
  });

  describe("validação de estado", () => {
    it("deve aceitar estado válido", () => {
      const result = empresaSchema.safeParse(validData);

      expect(result.success).toBe(true);
    });

    it("deve rejeitar estado inválido", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        estado: "XX",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Estado inválido!");
      }
    });

    it("deve aceitar todos os estados brasileiros", () => {
      const estados = [
        "AC",
        "AL",
        "AP",
        "AM",
        "BA",
        "CE",
        "DF",
        "ES",
        "GO",
        "MA",
        "MT",
        "MS",
        "MG",
        "PA",
        "PB",
        "PR",
        "PE",
        "PI",
        "RJ",
        "RN",
        "RS",
        "RO",
        "RR",
        "SC",
        "SP",
        "SE",
        "TO",
      ];

      for (const estado of estados) {
        const result = empresaSchema.safeParse({
          ...validData,
          estado,
        });

        expect(result.success).toBe(true);
      }
    });
  });

  describe("validação de comprimento de campos", () => {
    it("deve rejeitar nome com mais de 255 caracteres", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        nome: "a".repeat(256),
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar razão social com mais de 255 caracteres", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        razao_social: "a".repeat(256),
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar logradouro com mais de 255 caracteres", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        logradouro: "a".repeat(256),
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar número com mais de 10 caracteres", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        numero: "12345678901",
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar cidade com mais de 100 caracteres", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        cidade: "a".repeat(101),
      });

      expect(result.success).toBe(false);
    });

    it("deve rejeitar link_rastreio com mais de 255 caracteres", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        link_rastreio: `https://${"a".repeat(300)}.com`,
      });

      expect(result.success).toBe(false);
    });
  });

  describe("validação de status", () => {
    it("deve aceitar status true", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        status: "true",
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe(true);
      }
    });

    it("deve aceitar status false", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        status: "false",
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.status).toBe(false);
      }
    });

    it("deve rejeitar quando status não fornecido", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        status: undefined,
      });

      expect(result.success).toBe(false);

      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Status é obrigatório!");
      }
    });
  });

  describe("validação de complemento", () => {
    it("deve aceitar complemento preenchido", () => {
      const result = empresaSchema.safeParse(validData);

      expect(result.success).toBe(true);
    });

    it("deve aceitar complemento vazio", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        complemento: "",
      });

      expect(result.success).toBe(true);
    });

    it("deve aceitar complemento undefined", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        complemento: undefined,
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar complemento com mais de 255 caracteres", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        complemento: "a".repeat(256),
      });

      expect(result.success).toBe(false);
    });
  });

  describe("type inference", () => {
    it("deve ter tipos corretos inferidos do schema", () => {
      const data: EmpresaSchema = {
        nome: "Empresa",
        cnpj: "11444777000161",
        status: "true",
        razao_social: "Empresa LTDA",
        link_rastreio: "https://example.com",
        cep: "01310100",
        logradouro: "Rua",
        numero: "123",
        complemento: "Apt",
        cidade: "São Paulo",
        estado: "SP",
        responsaveis_tecnicos: [
          {
            tipo: "engenheiro_civil",
            nome: "Responsável Teste",
            telefone: "11987654321",
            email: "responsavel@example.com",
          },
        ],
      };

      expect(data).toBeDefined();
    });
  });

  describe("validação de responsaveis_tecnicos", () => {
    it("rejeita tipos vazios sem apontar duplicidade entre eles", () => {
      const responsavel = { ...validData.responsaveis_tecnicos[0], tipo: "" };
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [responsavel, responsavel],
      });

      expect(result.success).toBe(false);
      expect(result.error?.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ["responsaveis_tecnicos", 0, "tipo"],
            message: "Tipo é obrigatório!",
          }),
          expect.objectContaining({
            path: ["responsaveis_tecnicos", 1, "tipo"],
            message: "Tipo é obrigatório!",
          }),
        ]),
      );
      expect(result.error?.issues.some((issue) => issue.message.includes("Já existe"))).toBe(false);
    });

    it("deve rejeitar quando nenhum responsável técnico é informado", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Adicione ao menos um responsável técnico!");
      }
    });

    const arquivo = new File(["conteudo"], "documento.pdf", {
      type: "application/pdf",
    });

    it("deve aceitar múltiplos responsáveis técnicos de tipos diferentes", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [
          {
            tipo: "engenheiro_civil",
            nome: "Responsável Um",
            telefone: "11987654321",
            email: "um@example.com",
            numero_crea: "123456789/A",
            numero_art: "2026000000-0",
            anexos: [arquivo],
          },
          {
            tipo: "preposto",
            nome: "Responsável Dois",
            telefone: "11987654321",
            email: "dois@example.com",
          },
        ],
      });

      expect(result.success).toBe(true);
    });

    it("deve rejeitar dois responsáveis técnicos do mesmo tipo", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [
          {
            tipo: "engenheiro_civil",
            nome: "Responsável Um",
            telefone: "11987654321",
            email: "um@example.com",
            numero_crea: "123456789/A",
            numero_art: "2026000000-0",
            anexos: [arquivo],
          },
          {
            tipo: "engenheiro_civil",
            nome: "Responsável Dois",
            telefone: "11987654321",
            email: "dois@example.com",
            numero_crea: "123456789/A",
            numero_art: "2026000000-0",
            anexos: [arquivo],
          },
        ],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe("Já existe um responsável técnico deste tipo.");
        expect(result.error.issues[0].path).toEqual(["responsaveis_tecnicos", 1, "tipo"]);
      }
    });

    it("deve rejeitar tipo inválido", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [
          {
            tipo: "arquiteto",
            nome: "Responsável Teste",
            email: "responsavel@example.com",
          },
        ],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((issue) => issue.message === "Tipo inválido!")).toBe(true);
      }
    });

    it("deve rejeitar quando nome do responsável técnico está vazio", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [
          {
            tipo: "engenheiro_civil",
            nome: "",
            email: "responsavel@example.com",
          },
        ],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(
          result.error.issues.some((issue) => issue.message === "Nome completo é obrigatório!"),
        ).toBe(true);
      }
    });

    it("deve rejeitar e-mail inválido do responsável técnico", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [
          {
            tipo: "engenheiro_civil",
            nome: "Responsável Teste",
            email: "invalido",
          },
        ],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((issue) => issue.message === "E-mail inválido!")).toBe(
          true,
        );
      }
    });

    it("deve aceitar CREA e ART opcionais ausentes para preposto", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [
          {
            tipo: "preposto",
            nome: "Responsável Teste",
            telefone: "11987654321",
            email: "responsavel@example.com",
          },
        ],
      });

      expect(result.success).toBe(true);
    });

    it("deve remover a máscara do telefone do responsável técnico", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [
          {
            tipo: "preposto",
            nome: "Responsável Teste",
            email: "responsavel@example.com",
            telefone: "(11) 98765-4321",
          },
        ],
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.responsaveis_tecnicos[0].telefone).toBe("11987654321");
      }
    });

    it("deve rejeitar telefone com quantidade inválida de dígitos", () => {
      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: [
          {
            tipo: "engenheiro_civil",
            nome: "Responsável Teste",
            email: "responsavel@example.com",
            telefone: "123456789",
          },
        ],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((issue) => issue.message === "Telefone inválido!")).toBe(
          true,
        );
      }
    });
    it("deve rejeitar empresa quando a soma dos anexos dos responsáveis técnicos ultrapassar 10 MB", () => {
      const responsaveis = Array.from({ length: 6 }, (_, index) => ({
        tipo: index === 0 ? "preposto" : `tipo-${index}`,
        nome: `Responsável ${index}`,
        telefone: "11987654321",
        email: `responsavel${index}@example.com`,
        anexos: [
          {
            nome: `documento-${index}.pdf`,
            tamanho_bytes: TAMANHO_MAXIMO_ARQUIVO,
          },
        ],
      }));

      const result = empresaSchema.safeParse({
        ...validData,
        responsaveis_tecnicos: responsaveis,
      });

      expect(result.success).toBe(false);

      if (!result.success) {
        expect(result.error.issues).toContainEqual(
          expect.objectContaining({
            path: ["responsaveis_tecnicos"],
            message: "A soma dos anexos dos responsáveis técnicos não pode ultrapassar 10 MB.",
          }),
        );
      }
    });
  });
});

describe("empresaSchema - logo", () => {
  const base = {
    nome: "Empresa XYZ",
    cnpj: "11444777000161",
    status: "true",
    razao_social: "Empresa XYZ LTDA",
    cep: "01310100",
    logradouro: "Avenida Paulista",
    numero: "1000",
    cidade: "São Paulo",
    estado: "SP",
    responsaveis_tecnicos: [
      {
        tipo: "preposto",
        nome: "Responsável Teste",
        telefone: "11987654321",
        email: "responsavel@example.com",
      },
    ],
  };

  function criarLogo(nome: string, tipo: string, tamanho = 1): File {
    return new File([new Uint8Array(tamanho)], nome, { type: tipo });
  }

  it.each([
    ["logo ausente", undefined],
    ["logo nula", null],
    ["logo já salva", "https://minio.exemplo.com/empresas/logos/a.png"],
  ])("aceita %s", (_, logo) => {
    const resultado = empresaSchema.safeParse({ ...base, logo });

    expect(resultado.success).toBe(true);
  });

  it.each([
    ["logo.png", "image/png"],
    ["logo.jpg", "image/jpeg"],
    ["LOGO.JPEG", "image/jpeg"],
  ])("aceita o arquivo %s", (nome, tipo) => {
    const resultado = empresaSchema.safeParse({
      ...base,
      logo: criarLogo(nome, tipo),
    });

    expect(resultado.success).toBe(true);
  });

  it.each([
    ["logo.gif", "image/gif"],
    ["logo.pdf", "application/pdf"],
    ["logo", "image/png"],
  ])("rejeita o arquivo %s", (nome, tipo) => {
    const resultado = empresaSchema.safeParse({
      ...base,
      logo: criarLogo(nome, tipo),
    });

    expect(resultado.success).toBe(false);

    expect(resultado.error?.issues).toContainEqual(
      expect.objectContaining({
        message: "A logo deve ser um arquivo PNG, JPG, JPEG ou WEBP.",
      }),
    );
  });

  it("rejeita extensão incompatível com o MIME", () => {
    const resultado = empresaSchema.safeParse({
      ...base,
      logo: criarLogo("logo.png", "image/jpeg"),
    });

    expect(resultado.success).toBe(false);

    expect(resultado.error?.issues).toContainEqual(
      expect.objectContaining({
        message: "A extensão do arquivo não corresponde ao seu tipo.",
      }),
    );
  });

  it("rejeita imagem acima de 2 MB", () => {
    const resultado = empresaSchema.safeParse({
      ...base,
      logo: criarLogo("logo.png", "image/png", TAMANHO_MAXIMO_IMAGEM + 1),
    });

    expect(resultado.success).toBe(false);

    expect(resultado.error?.issues).toContainEqual(
      expect.objectContaining({
        message: "A logo não pode ultrapassar 2 MB.",
      }),
    );
  });

  it("aceita imagem com exatamente 2 MB", () => {
    const resultado = empresaSchema.safeParse({
      ...base,
      logo: criarLogo("logo.png", "image/png", TAMANHO_MAXIMO_IMAGEM),
    });

    expect(resultado.success).toBe(true);
  });
});
