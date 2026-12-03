import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { SelecionarSolicitanteModal } from "../components/list/SelecionarSolicitanteModal";

it.each([
  ["Unidade Educacional", "ue"],
  ["Diretoria Regional de Educação", "dre"],
] as const)("permite selecionar %s antes de continuar", async (rotulo, tipo) => {
  const continuar = vi.fn();
  render(<SelecionarSolicitanteModal onFechar={vi.fn()} onContinuar={continuar} />);
  const botao = screen.getByRole("button", { name: "Continuar" });
  expect(botao).toBeDisabled();
  const user = userEvent.setup();
  await user.click(screen.getByRole("radio", { name: rotulo }));
  expect(botao).toBeEnabled();
  await user.click(botao);
  expect(continuar).toHaveBeenCalledWith(tipo);
});

it("fecha ao cancelar", async () => {
  const fechar = vi.fn();
  render(<SelecionarSolicitanteModal onFechar={fechar} onContinuar={vi.fn()} />);
  await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(fechar).toHaveBeenCalled();
});
