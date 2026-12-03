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

it.each([DrePage, UePage])("renderiza a página de cadastro", (Page) => {
  render(<Page />);
  expect(screen.getByText("Cadastro DRE")).toBeInTheDocument();
});
