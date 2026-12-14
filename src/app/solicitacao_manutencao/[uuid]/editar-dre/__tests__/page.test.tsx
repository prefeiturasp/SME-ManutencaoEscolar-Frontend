import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import Page from "../page";

vi.mock("@/features/solicitacao_manutencao/components/form/dre/EditarSolicitacaoDrePage", () => ({
  EditarSolicitacaoDrePage: ({ uuid }: { uuid: string }) => <div>Editar DRE {uuid}</div>,
}));

it("resolve o UUID e abre a edição da DRE", async () => {
  render(await Page({ params: Promise.resolve({ uuid: "solicitacao-123" }) }));
  expect(screen.getByText("Editar DRE solicitacao-123")).toBeInTheDocument();
});
