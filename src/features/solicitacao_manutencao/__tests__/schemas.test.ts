import { describe, expect, it } from "vitest";

import { MENSAGEM_LIMITE_TOTAL_ARQUIVOS } from "@/constants/constants";
import { TAMANHO_MAXIMO_IMAGEM } from "@/constants/imagens";
import { servicoManutencaoSchema } from "../schemas/adicionarServicoManutencaoSchema";
import { dadosSolicitacaoManutencaoSchema } from "../schemas/dadosSolicitacaoManutencaoSchema";
import { informacoesAdicionaisSchema } from "../schemas/informacoesAdicionaisSchema";
import { servicosManutencaoSchema } from "../schemas/servicosManutencaoSchema";
import {
  solicitacaoDreSchema,
  solicitacaoManutencaoSchema,
} from "../schemas/solicitacaoManutencaoSchema";

function criarArquivo(nome: string, tamanho = 1, tipo = "image/jpeg"): File {
  return new File([new Uint8Array(tamanho)], nome, { type: tipo });
}

const servico = (arquivos = [criarArquivo("foto.JPG")]) => ({
  id: "local",
  servico: "uuid",
  local_reparo: " Sala 1 ",
  descricao: " Reparo ",
  arquivos,
});

function criarSolicitacaoComQuantidadeDeImagens(quantidade: number) {
  return {
    unidade_educacional: "ue",
    tipo_atendimento: "comum",
    servicos: Array.from({ length: quantidade }, (_, indice) => ({
      ...servico([criarArquivo(`foto-${indice}.jpg`, TAMANHO_MAXIMO_IMAGEM, "image/jpeg")]),
      id: `servico-${indice}`,
    })),
  };
}

describe("schemas de solicitação", () => {
  it("valida atendimento e informações opcionais", () => {
    for (const tipo_atendimento of ["comum", "urgente", "novo_tipo_do_backend"]) {
      expect(dadosSolicitacaoManutencaoSchema.safeParse({ tipo_atendimento }).success).toBe(true);
    }

    expect(dadosSolicitacaoManutencaoSchema.safeParse({ tipo_atendimento: " " }).success).toBe(
      false,
    );

    expect(informacoesAdicionaisSchema.parse({})).toEqual({});

    expect(informacoesAdicionaisSchema.parse({ informacoes_adicionais: " texto " })).toEqual({
      informacoes_adicionais: "texto",
    });
  });

  it("normaliza campos e exige um serviço completo", () => {
    expect(servicoManutencaoSchema.parse(servico()).local_reparo).toBe("Sala 1");

    for (const campo of ["id", "servico", "local_reparo", "descricao"]) {
      expect(
        servicoManutencaoSchema.safeParse({
          ...servico(),
          [campo]: " ",
        }).success,
      ).toBe(false);
    }

    expect(servicosManutencaoSchema.safeParse({ servicos: [] }).success).toBe(false);

    expect(
      solicitacaoManutencaoSchema.safeParse({
        unidade_educacional: "ue",
        tipo_atendimento: "comum",
        servicos: [servico()],
      }).success,
    ).toBe(true);

    expect(
      solicitacaoManutencaoSchema.safeParse({
        unidade_educacional: " ",
        tipo_atendimento: "comum",
        servicos: [servico()],
      }).success,
    ).toBe(false);
  });

  it("exige nome específico apenas para Outros", () => {
    expect(
      servicoManutencaoSchema.safeParse({
        ...servico(),
        servico: "outros",
        servico_especifico: " ",
      }).success,
    ).toBe(false);

    expect(
      servicoManutencaoSchema.parse({
        ...servico(),
        servico: "outros",
        servico_especifico: " Serralheria ",
      }).servico_especifico,
    ).toBe("Serralheria");
  });

  it("rejeita anexos vazios, arquivos falsos e extensões inválidas", () => {
    for (const arquivos of [
      [],
      [{}],
      [null],
      [criarArquivo("virus.exe", 1, "application/octet-stream")],
    ]) {
      expect(
        servicoManutencaoSchema.safeParse({
          ...servico(),
          arquivos,
        }).success,
      ).toBe(false);
    }
  });

  it("rejeita imagem individual acima de 2 MB", () => {
    const resultado = servicoManutencaoSchema.safeParse({
      ...servico([criarArquivo("foto.jpg", TAMANHO_MAXIMO_IMAGEM + 1, "image/jpeg")]),
    });

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: "A imagem deve ter no máximo 2 MB.",
          path: ["arquivos", 0],
        }),
      );
    }
  });

  it("aceita imagens cuja soma seja exatamente 10 MB em diferentes serviços", () => {
    const resultado = solicitacaoManutencaoSchema.safeParse(
      criarSolicitacaoComQuantidadeDeImagens(5),
    );

    expect(resultado.success).toBe(true);
  });

  it("rejeita imagens cuja soma ultrapasse 10 MB em diferentes serviços", () => {
    const resultado = solicitacaoManutencaoSchema.safeParse(
      criarSolicitacaoComQuantidadeDeImagens(6),
    );

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: MENSAGEM_LIMITE_TOTAL_ARQUIVOS,
          path: ["servicos"],
        }),
      );
    }
  });
});

describe("solicitacaoDreSchema", () => {
  it("aceita solicitação com diretoria regional válida", () => {
    const resultado = solicitacaoDreSchema.safeParse({
      tipo_atendimento: "comum",
      diretoria_regional: "diretoria-1",
      servicos: [servico()],
    });

    expect(resultado.success).toBe(true);
  });

  it("rejeita diretoria regional vazia", () => {
    const resultado = solicitacaoDreSchema.safeParse({
      tipo_atendimento: "comum",
      diretoria_regional: " ",
      servicos: [servico()],
    });

    expect(resultado.success).toBe(false);
  });

  it("rejeita solicitação DRE que ultrapassa 10 MB", () => {
    const resultado = solicitacaoDreSchema.safeParse({
      tipo_atendimento: "comum",
      diretoria_regional: "diretoria-1",
      servicos: criarSolicitacaoComQuantidadeDeImagens(6).servicos,
    });

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues).toContainEqual(
        expect.objectContaining({
          message: MENSAGEM_LIMITE_TOTAL_ARQUIVOS,
          path: ["servicos"],
        }),
      );
    }
  });
});
