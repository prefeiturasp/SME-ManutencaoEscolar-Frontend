import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { SelecionarSolicitanteModal } from "../components/list/SelecionarSolicitanteModal";

vi.mock("@/components/ui/confirmaDialogo", () => ({
  ConfirmDialog: ({
    onConfirm,
    onOpenChange,
  }: {
    onConfirm: () => void;
    onOpenChange: (open: boolean) => void;
  }) => (
    <>
      <button onClick={onConfirm}>Confirmar sem seleção</button>
      <button onClick={() => onOpenChange(true)}>Abrir</button>
      <button onClick={() => onOpenChange(false)}>Fechar</button>
    </>
  ),
}));

it("ignora confirmação sem seleção e só fecha quando solicitado", async () => {
  const fechar = vi.fn();
  const continuar = vi.fn();
  render(<SelecionarSolicitanteModal onFechar={fechar} onContinuar={continuar} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Confirmar sem seleção" }));
  await user.click(screen.getByRole("button", { name: "Abrir" }));
  expect(continuar).not.toHaveBeenCalled();
  expect(fechar).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Fechar" }));
  expect(fechar).toHaveBeenCalledOnce();
});
