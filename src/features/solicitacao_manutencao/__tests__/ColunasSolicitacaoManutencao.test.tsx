import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { criarColunasSolicitacaoManutencao } from "../components/list/ColunasSolicitacaoManutencao";

it.each([[true], [false]])("exibe a coluna solicitante apenas para DRE: %s", (ehGestorDre) => {
  const colunas = criarColunasSolicitacaoManutencao({ fases: [], situacoes: [], tipos: [], ehGestorDre });
  expect(colunas.some((coluna) => coluna.id === "solicitante")).toBe(ehGestorDre);
});

it.each([
  [true, "aguardando_analise_dre", true],
  [true, "nao_enviado_dre", false],
  [true, "aprovada_dre", false],
  [false, "aguardando_analise_dre", false],
] as const)(
  "controla o acesso à página de análise: DRE=%s, situação=%s",
  (ehGestorDre, situacao, permitido) => {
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
          solicitante: "UE",
          situacao,
          fase: "solicitacao",
          tipo_atendimento: "comum",
          data_envio: null,
        })}
      </>,
    );
    const nome = `${ehGestorDre ? "Enviar para GME/SME" : "Enviar para DRE"} 0001`;
    if (permitido) {
      expect(screen.getByRole("link", { name: "Analisar solicitação 0001" })).toHaveAttribute(
        "href",
        "/solicitacao_manutencao/analisar/sol1",
      );
      expect(screen.getByRole("link", { name: "Detalhes da solicitação 0001" })).toHaveAttribute(
        "href",
        "/solicitacao_manutencao/visualizar/sol1",
      );
    } else {
      expect(screen.getByRole("button", { name: "Editar solicitação 0001" })).toBeDisabled();
    }
    expect(screen.getByRole("button", { name: nome })).toBeDisabled();
  },
);

it.each(["necessidade_revisao_ue", "nao_enviado_dre"])(
  "oferece edição para solicitação em %s",
  (situacao) => {
    const colunas = criarColunasSolicitacaoManutencao({ fases: [], situacoes: [], tipos: [] });
    const acoes = colunas.find((coluna) => coluna.id === "acoes")!;
    render(
      <>
        {acoes.renderizar!({
          uuid: "sol1",
          codigo: "0001",
          solicitante: "UE",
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

it.each([
  ["aguardando_analise_gme_sme", true],
  ["aprovada_gme_sme", false],
] as const)("perfil SME: ação Analisar solicitação em %s (habilitada=%s)", (situacao, habilitada) => {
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
  if (habilitada) expect(screen.getByRole("link", { name: nome })).toBeInTheDocument();
  else expect(screen.getByRole("button", { name: nome })).toBeDisabled();
});
