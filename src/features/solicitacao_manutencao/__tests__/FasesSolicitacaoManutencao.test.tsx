import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FasesSolicitacaoManutencao } from "../components/form/compartilhados/FasesSolicitacaoManutencao";

it("identifica a fase atual e disponibiliza as anteriores", () => {
  const selecionar = vi.fn();
  render(<FasesSolicitacaoManutencao fase="vistoria" onSelecionar={selecionar} />);
  const atual = screen.getByRole("button", { name: /Vistoria/ });
  expect(atual).toHaveAttribute("aria-current", "step");
  expect(atual).toBeEnabled();
  const anterior = screen.getByRole("button", { name: /Solicitação/ });
  expect(anterior).toBeEnabled();
  expect(anterior).toHaveTextContent("Concluída");
  expect(anterior).not.toHaveClass("bg-primary/10");
  expect(atual).toHaveTextContent("Concluída");
  expect(atual).toHaveClass("bg-primary/10");
  fireEvent.click(anterior);
  expect(selecionar).toHaveBeenCalledWith("solicitacao");
  expect(screen.getByRole("button", { name: /Execução/ })).toBeDisabled();
  expect(screen.getByRole("button", { name: /Encerramento/ })).toBeDisabled();
  fireEvent.click(atual);
  expect(selecionar).toHaveBeenCalledWith("vistoria");
});

it("distingue a fase selecionada da fase atual do processo", () => {
  render(
    <FasesSolicitacaoManutencao
      fase="vistoria"
      faseSelecionada="solicitacao"
      onSelecionar={vi.fn()}
    />,
  );
  const anterior = screen.getByRole("button", { name: /Solicitação/ });
  const atual = screen.getByRole("button", { name: /Vistoria/ });
  expect(anterior).toHaveAttribute("aria-current", "step");
  expect(anterior).toHaveClass("bg-primary/10");
  expect(anterior).toHaveTextContent("Concluída");
  expect(atual).not.toHaveAttribute("aria-current");
  expect(atual).toHaveTextContent("Disponível");
});

it("marca todas as fases anteriores como concluídas no encerramento", () => {
  render(<FasesSolicitacaoManutencao fase="encerramento" />);
  for (const nome of ["Solicitação", "Vistoria", "Execução"]) {
    expect(screen.getByRole("button", { name: new RegExp(nome) })).toHaveTextContent("Concluída");
  }
  expect(screen.getByRole("button", { name: /Encerramento/ })).toHaveAttribute(
    "aria-current",
    "step",
  );
});

it("não oferece ação quando não há navegação configurada", () => {
  render(<FasesSolicitacaoManutencao fase="solicitacao" />);
  expect(screen.getByRole("button", { name: /Solicitação/ })).toBeDisabled();
});
