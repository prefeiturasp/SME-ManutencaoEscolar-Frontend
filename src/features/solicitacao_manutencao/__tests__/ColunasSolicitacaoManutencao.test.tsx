import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { criarColunasSolicitacaoManutencao } from "../components/list/ColunasSolicitacaoManutencao";

it("habilita o envio da DRE apenas para solicitações não enviadas à GME/SME", async () => {
  const onEnviar = vi.fn();
  const colunas = criarColunasSolicitacaoManutencao({
    fases: [],
    situacoes: [],
    tipos: [],
    ehGestorDre: true,
    onEnviar,
  });
  const solicitacao = {
    uuid: "sol1",
    codigo: "0001",
    situacao: "nao_enviado_gme_sme",
    fase: "solicitacao",
    tipo_atendimento: "comum" as const,
    data_envio: null,
  };
  const acoes = colunas.find((coluna) => coluna.id === "acoes")!;
  const { rerender } = render(<>{acoes.renderizar!(solicitacao)}</>);
  await userEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME 0001" }));
  expect(onEnviar).toHaveBeenCalledWith(solicitacao);
  rerender(<>{acoes.renderizar!({ ...solicitacao, situacao: "aguardando_analise_gme_sme" })}</>);
  expect(screen.getByRole("button", { name: "Enviar para GME/SME 0001" })).toBeDisabled();
});

it.each([
  [true, "aguardando_analise_dre", "ue", true],
  [true, "necessidade_revisao_dre", "ue", true],
  [true, "aguardando_analise_dre", "dre", false],
  [true, "necessidade_revisao_dre", "DRE", false],
  [true, "nao_enviado_dre", "ue", false],
  [true, "aprovada_dre", "ue", false],
  [false, "aguardando_analise_dre", "ue", false],
] as const)(
  "controla o acesso à página de análise: DRE=%s, situação=%s, solicitante=%s",
  (ehGestorDre, situacao, solicitante, permitido) => {
    const colunas = criarColunasSolicitacaoManutencao({
      fases: [],
      situacoes: [],
      tipos: [],
      ehGestorDre,
    });
    render(
      <>
        {colunas.find((coluna) => coluna.id === "acoes")!.renderizar!({
          uuid: "sol1",
          codigo: "0001",
          situacao,
          solicitante,
          fase: "solicitacao",
          tipo_atendimento: "comum",
          data_envio: null,
        })}
      </>,
    );
    const nome = "Analisar solicitação 0001";
    if (permitido) {
      expect(screen.getByRole("link", { name: nome })).toHaveAttribute(
        "href",
        "/solicitacao_manutencao/analisar/sol1",
      );
      expect(screen.getByRole("link", { name: "Detalhes da solicitação 0001" })).toHaveAttribute(
        "href",
        "/solicitacao_manutencao/visualizar/sol1",
      );
    } else expect(screen.queryByRole("link", { name: nome })).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: `${ehGestorDre ? "Enviar para GME/SME" : "Enviar para DRE"} 0001`,
      }),
    ).toBeDisabled();
    expect(colunas.some((coluna) => coluna.id === "solicitante")).toBe(ehGestorDre);
  },
);

it.each([
  ["DRE", "nao_enviado_gme_sme", true],
  ["UE", "nao_enviado_gme_sme", false],
  ["DRE", "necessidade_revisao_dre", true],
  ["UE", "necessidade_revisao_dre", false],
  ["UE", "aguardando_analise_gme_sme", false],
  [undefined, "nao_enviado_gme_sme", false],
] as const)("controla edição da DRE para criador %s em %s", (criador, situacao, permitido) => {
  const colunas = criarColunasSolicitacaoManutencao({
    fases: [],
    situacoes: [],
    tipos: [],
    ehGestorDre: true,
  });
  render(
    <>
      {colunas.find((coluna) => coluna.id === "acoes")!.renderizar!({
        uuid: "sol1",
        codigo: "0001",
        situacao,
        criado_por_perfil: criador,
        solicitante: "DRE",
        fase: "solicitacao",
        tipo_atendimento: "comum",
        data_envio: null,
      })}
    </>,
  );
  if (permitido) {
    expect(screen.getByRole("link", { name: "Editar solicitação 0001" })).toHaveAttribute(
      "href",
      "/solicitacao_manutencao/sol1/editar-dre",
    );
  } else {
    expect(screen.queryByRole("link", { name: "Editar solicitação 0001" })).not.toBeInTheDocument();
  }
});

it.each(["necessidade_revisao_ue", "nao_enviado_dre"])(
  "oferece edição para solicitação em %s",
  (situacao) => {
    const colunas = criarColunasSolicitacaoManutencao({ fases: [], situacoes: [], tipos: [] });
    const acoes = colunas.find((coluna) => coluna.id === "acoes")!;
    render(
      <>
        {acoes.renderizar!({
          uuid: "sol1",
          criado_por_perfil: "UE",
          codigo: "0001",
          situacao,
          fase: "solicitacao",
          tipo_atendimento: "comum",
          data_envio: null,
        })}
      </>,
    );
    expect(screen.getByRole("link", { name: "Editar solicitação 0001" })).toHaveAttribute(
      "href",
      "/solicitacao_manutencao/sol1/editar",
    );
    expect(screen.getByRole("link", { name: "Detalhes da solicitação 0001" })).toHaveAttribute(
      "href",
      "/solicitacao_manutencao/visualizar/sol1",
    );
  },
);

it("oferece edição sem análise para solicitação da UE criada pela DRE em revisão", () => {
  const colunas = criarColunasSolicitacaoManutencao({
    fases: [],
    situacoes: [],
    tipos: [],
    ehGestorDre: true,
  });
  render(
    <>
      {colunas.find((coluna) => coluna.id === "acoes")!.renderizar!({
        uuid: "sol1",
        codigo: "0001",
        situacao: "necessidade_revisao_dre",
        criado_por_perfil: "DRE",
        solicitante: "UE",
        fase: "solicitacao",
        tipo_atendimento: "comum",
        data_envio: null,
      })}
    </>,
  );
  expect(screen.getByRole("link", { name: "Editar solicitação 0001" })).toHaveAttribute(
    "href",
    "/solicitacao_manutencao/sol1/editar-dre",
  );
  expect(screen.queryByRole("link", { name: "Analisar solicitação 0001" })).not.toBeInTheDocument();
});

it.each([
  ["aguardando_analise_gme_sme", true],
  ["aprovada_gme_sme", false],
] as const)(
  "perfil SME: ação Analisar solicitação em %s (habilitada=%s)",
  (situacao, habilitada) => {
    const colunas = criarColunasSolicitacaoManutencao({
      fases: [],
      situacoes: [],
      tipos: [],
      ehGestorSme: true,
    });
    expect(colunas.map((coluna) => coluna.id)).toContain("solicitante");
    const solicitacao = {
      uuid: "sol1",
      codigo: "0001",
      situacao,
      fase: "solicitacao",
      tipo_atendimento: "comum" as const,
      solicitante: "UE",
      data_envio: null,
    };
    render(
      <>
        {colunas.find((coluna) => coluna.id === "solicitante")!.renderizar!(solicitacao)}
        {colunas.find((coluna) => coluna.id === "acoes")!.renderizar!(solicitacao)}
      </>,
    );
    expect(screen.getByText("UE")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Detalhes da solicitação 0001" })).toHaveAttribute(
      "href",
      "/solicitacao_manutencao/visualizar/sol1",
    );
    expect(screen.queryByRole("link", { name: /Editar/ })).not.toBeInTheDocument();
    const nome = "Analisar solicitação 0001";
    if (habilitada)
      expect(screen.getByRole("link", { name: nome })).toHaveAttribute(
        "href",
        "/solicitacao_manutencao/analisar/sol1",
      );
    else expect(screen.getByRole("button", { name: nome })).toBeDisabled();
  },
);


it.each([ ["UE", "DRE", true], ["DRE", "UE", false] ])("em revisão considera quem criou: %s, com solicitante %s", (criador, solicitante, deveAnalisar) => {
  const colunas = criarColunasSolicitacaoManutencao({ fases: [], situacoes: [], tipos: [], ehGestorDre: true });
  render(<>{colunas.find((coluna) => coluna.id === "acoes")!.renderizar!({ uuid: "sol1", codigo: "0001", situacao: "necessidade_revisao_dre", criado_por_perfil: criador, solicitante, fase: "solicitacao", tipo_atendimento: "comum", data_envio: null })}</>);
  const analisar = screen.queryByRole("link", { name: "Analisar solicitação 0001" });
  if (deveAnalisar) expect(analisar).toHaveAttribute("href", "/solicitacao_manutencao/analisar/sol1");
  else expect(analisar).not.toBeInTheDocument();
});
