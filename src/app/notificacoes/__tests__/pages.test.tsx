import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import NotificacoesLayout from "../layout";
import Page from "../page";
import PageDetalhe from "../detalhes/[uuid]/page";

vi.mock("@/features/notificacoes/components/NotificacoesLista", () => ({
  NotificacoesLista: () => <p>Lista de notificações</p>,
}));
vi.mock("@/features/notificacoes/components/DetalheNotificacaoPage", () => ({
  DetalheNotificacaoPage: ({ uuid }: { uuid: string }) => <p>Detalhe {uuid}</p>,
}));
vi.mock("@/components/layout/AppShell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/navigation/Breadcrumb/DomainBreadcrumb", () => ({
  DomainBreadcrumb: ({ basePath, baseLabel }: { basePath: string; baseLabel: string }) => (
    <nav>{`${baseLabel} ${basePath}`}</nav>
  ),
}));

it("renderiza a lista de notificações", () => {
  render(<Page />);
  expect(screen.getByText("Lista de notificações")).toBeInTheDocument();
});

it("encaminha o UUID da rota para os detalhes", async () => {
  render(await PageDetalhe({ params: Promise.resolve({ uuid: "n-1" }) }));
  expect(screen.getByText("Detalhe n-1")).toBeInTheDocument();
});

it("o layout usa o breadcrumb de notificações sem exigir funcionalidade", () => {
  render(
    <NotificacoesLayout>
      <p>conteúdo</p>
    </NotificacoesLayout>,
  );
  expect(screen.getByText("Notificações /notificacoes")).toBeInTheDocument();
  expect(screen.getByText("conteúdo")).toBeInTheDocument();
});
