import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { criarColunasNotificacoes } from "../components/ColunasNotificacoes";
import type { NotificacaoResumo } from "../types/notificacoes.types";

const notificacao: NotificacaoResumo = {
  uuid: "n1",
  codigo: "0000012",
  tipo: "solicitacao_manutencao",
  categoria: "aviso",
  titulo: "Usuário X registrou a solicitação",
  situacao: "nao_lida",
  criado_em: "2026-11-27T10:00:00-03:00",
};
const opcoes = {
  tipos: [{ value: "solicitacao_manutencao", label: "Solicitação de Manutenção" }],
  categorias: [{ value: "aviso", label: "Aviso" }],
  situacoes: [{ value: "nao_lida", label: "Não lida" }],
};

it("mostra os dados da notificação com o ícone de não lida", () => {
  const colunas = criarColunasNotificacoes(opcoes);
  render(
    <>
      {colunas.map((coluna) => (
        <div key={coluna.id}>{coluna.renderizar(notificacao)}</div>
      ))}
    </>,
  );
  expect(screen.getByText("0000012")).toBeInTheDocument();
  expect(screen.getByText("Solicitação de Manutenção")).toBeInTheDocument();
  expect(screen.getByText("Aviso")).toBeInTheDocument();
  expect(screen.getByText("Não lida")).toBeInTheDocument();
  expect(screen.getByTestId("icone-nao-lida")).toHaveClass("text-red-600");
  expect(screen.getByRole("link", { name: notificacao.titulo })).toHaveAttribute(
    "href",
    "/notificacoes/detalhes/n1",
  );
  expect(colunas.map((coluna) => coluna.id)).toEqual([
    "codigo",
    "tipo",
    "categoria",
    "titulo",
    "situacao",
  ]);
});

it("mostra o ícone de lida e mantém o valor bruto quando não há rótulo", () => {
  const colunas = criarColunasNotificacoes({ tipos: [], categorias: [], situacoes: [] });
  render(
    <>
      {colunas.map((coluna) => (
        <div key={coluna.id}>
          {coluna.renderizar({ ...notificacao, situacao: "lida", categoria: "" })}
        </div>
      ))}
    </>,
  );
  expect(screen.getByText("—")).toBeInTheDocument();
  expect(screen.getByText("solicitacao_manutencao")).toBeInTheDocument();
  expect(screen.getByTestId("icone-lida")).toHaveClass("text-green-600");
});

it("inclui a coluna de seleção com marcação individual e geral", async () => {
  const onAlternar = vi.fn();
  const onAlternarTodas = vi.fn();
  const colunas = criarColunasNotificacoes({
    ...opcoes,
    selecionadas: new Set(["n1"]),
    todasSelecionadas: false,
    algumaSelecionada: true,
    onAlternar,
    onAlternarTodas,
  });
  const selecao = colunas[0];
  render(
    <>
      {selecao.cabecalho}
      {selecao.renderizar(notificacao)}
    </>,
  );
  const geral = screen.getByRole("checkbox", { name: "Selecionar todas as notificações" });
  expect((geral as HTMLInputElement).indeterminate).toBe(true);
  await userEvent.click(geral);
  expect(onAlternarTodas).toHaveBeenCalled();
  const individual = screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" });
  expect(individual).toBeChecked();
  await userEvent.click(individual);
  expect(onAlternar).toHaveBeenCalledWith("n1");
});

it("marca a seleção geral quando todas estão selecionadas e nenhuma quando vazia", () => {
  const colunas = criarColunasNotificacoes({
    ...opcoes,
    todasSelecionadas: true,
    algumaSelecionada: true,
    onAlternar: vi.fn(),
  });
  render(<>{colunas[0].cabecalho}</>);
  const geral = screen.getByRole("checkbox", {
    name: "Selecionar todas as notificações",
  }) as HTMLInputElement;
  expect(geral).toBeChecked();
  expect(geral.indeterminate).toBe(false);
  render(<>{colunas[0].renderizar(notificacao)}</>);
  expect(
    screen.getByRole("checkbox", { name: `Selecionar notificação ${notificacao.codigo}` }),
  ).not.toBeChecked();
});
