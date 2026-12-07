import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import DrePage from "../dre/page";
import UePage from "../ue/page";

vi.mock(
  "@/features/solicitacao_manutencao/components/form/dre/CadastrarSolicitacaoDrePage",
  () => ({
    CadastrarSolicitacaoDrePage: () => <div>Cadastro DRE</div>,
  }),
);

vi.mock(
  "@/features/solicitacao_manutencao/components/form/ue/CadastrarSolicitacaoManutencaoPage",
  () => ({
    default: ({ paraUePelaDre }: { paraUePelaDre?: boolean }) => (
      <div>{paraUePelaDre ? "Cadastro UE pela DRE" : "Cadastro UE"}</div>
    ),
  }),
);

it("renderiza a página de cadastro DRE", () => {
  render(<DrePage />);
  expect(screen.getByText("Cadastro DRE")).toBeInTheDocument();
});

it("renderiza a página de cadastro de UE pela DRE", () => {
  render(<UePage />);
  expect(screen.getByText("Cadastro UE pela DRE")).toBeInTheDocument();
});
