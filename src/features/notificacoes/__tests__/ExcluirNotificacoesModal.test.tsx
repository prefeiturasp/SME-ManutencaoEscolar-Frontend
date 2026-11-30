import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ExcluirNotificacoesModal } from "../components/ExcluirNotificacoesModal";

const mocks = vi.hoisted(() => ({
  excluir: vi.fn(),
  toastErro: vi.fn(),
  toastSucesso: vi.fn(),
}));
vi.mock("../hooks/useNotificacoes", () => ({
  useExcluirNotificacoes: () => ({ mutateAsync: mocks.excluir, isPending: false }),
}));
vi.mock("@/components/ui/toast-custom", () => ({
  toastErro: mocks.toastErro,
  toastSucesso: mocks.toastSucesso,
}));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.excluir.mockResolvedValue({ quantidade: 1 });
});

it("fica desabilitado sem notificações selecionadas", () => {
  render(<ExcluirNotificacoesModal uuids={[]} onExcluido={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Excluir" })).toBeDisabled();
});

it("pede confirmação, exclui a notificação e informa o sucesso", async () => {
  const onExcluido = vi.fn();
  render(<ExcluirNotificacoesModal uuids={["n1"]} onExcluido={onExcluido} />);
  await userEvent.click(screen.getByRole("button", { name: "Excluir" }));
  expect(screen.getByText("Excluir notificação?")).toBeInTheDocument();
  expect(
    screen.getByText("A ação não poderá ser desfeita. Tem certeza que deseja continuar?"),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Excluir notificação" }));
  expect(mocks.excluir).toHaveBeenCalledWith(["n1"]);
  expect(mocks.toastSucesso).toHaveBeenCalledWith(
    expect.objectContaining({ descricao: "A notificação foi excluída." }),
  );
  expect(onExcluido).toHaveBeenCalled();
});

it("usa o plural quando há várias selecionadas", async () => {
  render(<ExcluirNotificacoesModal uuids={["n1", "n2"]} onExcluido={vi.fn()} />);
  await userEvent.click(screen.getByRole("button", { name: "Excluir" }));
  expect(screen.getByText("Excluir notificações?")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Excluir notificações" }));
  expect(mocks.toastSucesso).toHaveBeenCalledWith(
    expect.objectContaining({ descricao: "As notificações foram excluídas." }),
  );
});

it("cancelar não exclui nada", async () => {
  render(<ExcluirNotificacoesModal uuids={["n1"]} onExcluido={vi.fn()} />);
  await userEvent.click(screen.getByRole("button", { name: "Excluir" }));
  await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(mocks.excluir).not.toHaveBeenCalled();
});

it("avisa o erro e não executa o pós-exclusão quando a API falha", async () => {
  mocks.excluir.mockRejectedValueOnce(new Error("falhou"));
  const onExcluido = vi.fn();
  render(<ExcluirNotificacoesModal uuids={["n1"]} onExcluido={onExcluido} />);
  await userEvent.click(screen.getByRole("button", { name: "Excluir" }));
  await userEvent.click(screen.getByRole("button", { name: "Excluir notificação" }));
  expect(mocks.toastErro).toHaveBeenCalled();
  expect(onExcluido).not.toHaveBeenCalled();
});
