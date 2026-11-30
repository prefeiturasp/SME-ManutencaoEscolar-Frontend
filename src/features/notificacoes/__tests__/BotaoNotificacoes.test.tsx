import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { BotaoNotificacoes } from "../components/BotaoNotificacoes";

const mocks = vi.hoisted(() => ({ push: vi.fn(), quantidade: undefined as number | undefined }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("../hooks/useNotificacoes", () => ({
  useQuantidadeNotificacoesNaoLidas: () => ({
    data: mocks.quantidade === undefined ? undefined : { quantidade: mocks.quantidade },
  }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.quantidade = undefined;
});

it("sem notificações não mostra o alerta e abre a lista ao clicar", async () => {
  mocks.quantidade = 0;
  render(<BotaoNotificacoes />);
  expect(screen.queryByTestId("quantidade-notificacoes")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Abrir notificações" }));
  expect(mocks.push).toHaveBeenCalledWith("/notificacoes");
});

it("não mostra alerta enquanto a quantidade não foi carregada", () => {
  render(<BotaoNotificacoes />);
  expect(screen.queryByTestId("quantidade-notificacoes")).not.toBeInTheDocument();
});

it("sinaliza as novas notificações e limita a exibição a 99+", () => {
  mocks.quantidade = 5;
  const { rerender } = render(<BotaoNotificacoes />);
  expect(screen.getByTestId("quantidade-notificacoes")).toHaveTextContent("5");
  expect(screen.getByRole("button", { name: "Abrir notificações (5 não lidas)" })).toBeVisible();

  mocks.quantidade = 120;
  rerender(<BotaoNotificacoes />);
  expect(screen.getByTestId("quantidade-notificacoes")).toHaveTextContent("99+");
});
