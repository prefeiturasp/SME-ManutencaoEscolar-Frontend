import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";
import { ReenviarSolicitacaoModal } from "../components/form/compartilhados/ReenviarSolicitacaoModal";

vi.mock("@/components/ui/confirmaDialogo", () => ({
  ConfirmDialog: ({ description, onOpenChange, onConfirm }: ComponentProps<typeof import("@/components/ui/confirmaDialogo").ConfirmDialog>) => (
    <div>
      {description}
      <button onClick={() => onOpenChange(true)}>Abrir</button>
      <button onClick={() => onOpenChange(false)}>Fechar</button>
      <button onClick={() => void onConfirm()}>Confirmar</button>
    </div>
  ),
}));

it("ignora callbacks de confirmação ou fechamento quando as condições não permitem", () => {
  const onFechar = vi.fn();
  const onConfirmar = vi.fn();
  const { rerender } = render(
    <ReenviarSolicitacaoModal onFechar={onFechar} onConfirmar={onConfirmar} processando={false} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Abrir" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
  expect(onFechar).not.toHaveBeenCalled();
  expect(onConfirmar).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText("Devolutiva da revisão*"), { target: { value: "Revisado" } });
  rerender(<ReenviarSolicitacaoModal onFechar={onFechar} onConfirmar={onConfirmar} processando />);
  fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
  expect(onFechar).not.toHaveBeenCalled();
  expect(onConfirmar).not.toHaveBeenCalled();
});
