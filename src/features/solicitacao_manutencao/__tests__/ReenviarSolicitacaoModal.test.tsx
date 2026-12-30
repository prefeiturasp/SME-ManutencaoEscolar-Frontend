import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReenviarSolicitacaoModal } from "../components/form/compartilhados/ReenviarSolicitacaoModal";

describe("ReenviarSolicitacaoModal", () => {
  it("exige uma devolutiva e envia o texto sem espaços nas extremidades", () => {
    const onConfirmar = vi.fn();
    render(<ReenviarSolicitacaoModal onFechar={vi.fn()} onConfirmar={onConfirmar} processando={false} />);

    expect(screen.getByText(/solicitação à GME\/SME/)).toBeInTheDocument();
    const devolutiva = screen.getByLabelText("Devolutiva da revisão*");
    const confirmar = screen.getByRole("button", { name: "Reenviar solicitação" });
    expect(confirmar).toBeDisabled();
    fireEvent.change(devolutiva, { target: { value: "   " } });
    expect(confirmar).toBeDisabled();
    fireEvent.change(devolutiva, { target: { value: "  Dados corrigidos  " } });
    expect(confirmar).toBeEnabled();
    fireEvent.click(confirmar);
    expect(onConfirmar).toHaveBeenCalledExactlyOnceWith("Dados corrigidos");
  });

  it("exibe o destino DRE e permite voltar para revisar", () => {
    const onFechar = vi.fn();
    render(<ReenviarSolicitacaoModal onFechar={onFechar} onConfirmar={vi.fn()} processando={false} destino="DRE" />);
    expect(screen.getByText(/solicitação à DRE/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voltar e revisar" }));
    expect(onFechar).toHaveBeenCalledOnce();
  });

  it("bloqueia edição, confirmação e fechamento enquanto processa", () => {
    const onFechar = vi.fn();
    const onConfirmar = vi.fn();
    const { rerender } = render(
      <ReenviarSolicitacaoModal onFechar={onFechar} onConfirmar={onConfirmar} processando={false} />,
    );
    fireEvent.change(screen.getByLabelText("Devolutiva da revisão*"), { target: { value: "Revisado" } });
    rerender(<ReenviarSolicitacaoModal onFechar={onFechar} onConfirmar={onConfirmar} processando />);
    expect(screen.getByLabelText("Devolutiva da revisão*")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reenviando..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Voltar e revisar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Fechar" })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(onFechar).not.toHaveBeenCalled();
    expect(onConfirmar).not.toHaveBeenCalled();
  });
});
