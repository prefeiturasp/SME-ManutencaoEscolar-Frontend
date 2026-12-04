import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { NotificacoesLista } from "../components/NotificacoesLista";

const mocks = vi.hoisted(() => ({
  consultar: vi.fn(),
  marcar: vi.fn(),
  excluir: vi.fn(),
  toastErro: vi.fn(),
  toastSucesso: vi.fn(),
  refetchOpcoes: vi.fn(),
  push: vi.fn(),
  opcoes: {} as Record<string, unknown>,
}));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/components/ui/toast-custom", () => ({
  toastErro: mocks.toastErro,
  toastSucesso: mocks.toastSucesso,
}));
vi.mock("@/components/shared/LoadingGlobal/LoadingGlobal", () => ({
  LoadingGlobal: () => null,
}));
vi.mock("../hooks/useNotificacoes", () => ({
  useNotificacoes: mocks.consultar,
  useMarcarNotificacoesComoLidas: () => ({ mutateAsync: mocks.marcar, isPending: false }),
  useExcluirNotificacoes: () => ({ mutateAsync: mocks.excluir, isPending: false }),
  useOpcoesNotificacoes: () => mocks.opcoes,
}));

const notificacao = {
  uuid: "n1",
  codigo: "0000012",
  tipo: "solicitacao_manutencao",
  categoria: "aviso",
  titulo: "Usuário X registrou a solicitação n° 7 para análise.",
  situacao: "nao_lida",
  criado_em: "2026-11-27T10:00:00-03:00",
};
const opcoesCarregadas = {
  data: {
    tipos: [{ value: "solicitacao_manutencao", label: "Solicitação de Manutenção" }],
    categorias: [{ value: "aviso", label: "Aviso" }],
    situacoes: [
      { value: "nao_lida", label: "Não lida" },
      { value: "lida", label: "Lida" },
    ],
  },
  isPending: false,
  isError: false,
  refetch: mocks.refetchOpcoes,
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.opcoes = opcoesCarregadas;
  mocks.marcar.mockResolvedValue({ quantidade: 1 });
  mocks.excluir.mockResolvedValue({ quantidade: 1 });
  mocks.consultar.mockReturnValue({
    data: { count: 21, results: [notificacao] },
    isLoading: false,
    isFetching: false,
    isError: false,
  });
});

async function escolher(user: ReturnType<typeof userEvent.setup>, campo: string, opcao: string) {
  await user.click(screen.getByRole("button", { name: campo }));
  await user.click(await screen.findByRole("option", { name: opcao }));
}

it("abre a notificação ao clicar em qualquer campo da linha", async () => {
  render(<NotificacoesLista />);
  await userEvent.click(screen.getByText("0000012"));
  await userEvent.click(screen.getByText("Aviso"));
  await userEvent.click(screen.getByText("Não lida"));
  expect(mocks.push).toHaveBeenCalledTimes(3);
  expect(mocks.push).toHaveBeenCalledWith("/notificacoes/detalhes/n1");
});

it("não abre a notificação ao marcar o checkbox da linha", async () => {
  render(<NotificacoesLista />);
  await userEvent.click(screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }));
  expect(mocks.push).not.toHaveBeenCalled();
});

it("mostra as notificações com rótulos e sem filtros aplicados", () => {
  render(<NotificacoesLista />);
  expect(screen.getByRole("heading", { name: "Notificações" })).toBeInTheDocument();
  expect(screen.getByText("0000012")).toBeInTheDocument();
  expect(screen.getByText("Solicitação de Manutenção")).toBeInTheDocument();
  expect(screen.getByText("Não lida")).toBeInTheDocument();
  expect(mocks.consultar).toHaveBeenLastCalledWith({
    codigo: undefined,
    tipo: undefined,
    categoria: undefined,
    titulo: undefined,
    situacao: undefined,
    page: 1,
    page_size: 10,
  });
});

it("só aplica os filtros ao buscar, volta à primeira página e limpa tudo", async () => {
  const user = userEvent.setup();
  render(<NotificacoesLista />);
  await user.click(screen.getByLabelText("Código da notificação"));
  await user.paste(" 12 ");
  await user.click(screen.getByLabelText("Título da notificação"));
  await user.paste(" solicitação ");
  await escolher(user, "Tipo da notificação", "Solicitação de Manutenção");
  await escolher(user, "Categoria", "Aviso");
  await escolher(user, "Situação", "Lida");
  expect(mocks.consultar).toHaveBeenLastCalledWith(expect.objectContaining({ codigo: undefined }));
  await user.click(screen.getByRole("button", { name: /próxima/i }));
  expect(mocks.consultar).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));

  await user.click(screen.getByRole("button", { name: "Buscar notificação" }));
  expect(mocks.consultar).toHaveBeenLastCalledWith({
    codigo: "12",
    tipo: "solicitacao_manutencao",
    categoria: "aviso",
    titulo: "solicitação",
    situacao: "lida",
    page: 1,
    page_size: 10,
  });

  await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
  expect(mocks.consultar).toHaveBeenLastCalledWith(
    expect.objectContaining({ codigo: undefined, situacao: undefined, page: 1 }),
  );
});

it("permite buscar com Enter", async () => {
  const user = userEvent.setup();
  render(<NotificacoesLista />);
  await user.type(screen.getByLabelText("Código da notificação"), "7{Enter}");
  expect(mocks.consultar).toHaveBeenLastCalledWith(expect.objectContaining({ codigo: "7" }));
});

it("pagina e altera a quantidade de registros por página", async () => {
  const user = userEvent.setup();
  render(<NotificacoesLista />);
  await user.click(screen.getByRole("button", { name: /próxima/i }));
  expect(mocks.consultar).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
  await user.click(screen.getByRole("combobox", { name: "Registros por página" }));
  await user.click(await screen.findByRole("option", { name: "20" }));
  expect(mocks.consultar).toHaveBeenLastCalledWith(
    expect.objectContaining({ page: 1, page_size: 20 }),
  );
});

it("diferencia carregamento, erro, ausência de notificações e busca sem resultado", async () => {
  mocks.consultar.mockReturnValue({ data: undefined, isLoading: true, isError: false });
  const { rerender } = render(<NotificacoesLista />);
  expect(screen.queryByText("Você não possui notificações")).not.toBeInTheDocument();

  mocks.consultar.mockReturnValue({ data: undefined, isLoading: false, isError: true });
  rerender(<NotificacoesLista />);
  expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar as notificações.");

  mocks.consultar.mockReturnValue({
    data: { count: 0, results: [] },
    isLoading: false,
    isError: false,
  });
  rerender(<NotificacoesLista />);
  expect(screen.getByText("Você não possui notificações")).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText("Título da notificação"), "x");
  await userEvent.click(screen.getByRole("button", { name: "Buscar notificação" }));
  expect(screen.getByText("Não encontramos dados para esta busca")).toBeInTheDocument();
});

it("repete a consulta das opções com falha e desabilita os combos", async () => {
  mocks.opcoes = { data: undefined, isPending: false, isError: true, refetch: mocks.refetchOpcoes };
  render(<NotificacoesLista />);
  expect(screen.getByRole("button", { name: "Tipo da notificação" })).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(mocks.refetchOpcoes).toHaveBeenCalled();
});

it("mostra Voltar para o início e deixa Excluir e Marcar como lida desabilitados sem seleção", () => {
  render(<NotificacoesLista />);
  expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/");
  expect(screen.getByRole("button", { name: "Excluir" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Marcar como lida" })).toBeDisabled();
});

it("seleciona uma ou todas as notificações da página e habilita as ações", async () => {
  const user = userEvent.setup();
  mocks.consultar.mockReturnValue({
    data: { count: 2, results: [notificacao, { ...notificacao, uuid: "n2", codigo: "0000013" }] },
    isLoading: false,
    isFetching: false,
    isError: false,
  });
  render(<NotificacoesLista />);
  await user.click(screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }));
  expect(screen.getByRole("button", { name: "Excluir" })).toBeEnabled();
  expect(screen.getByRole("button", { name: "Marcar como lida" })).toBeEnabled();

  const todas = screen.getByRole("checkbox", { name: "Selecionar todas as notificações" });
  await user.click(todas);
  expect(screen.getByRole("checkbox", { name: "Selecionar notificação 0000013" })).toBeChecked();
  expect(todas).toBeChecked();

  await user.click(todas);
  expect(
    screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }),
  ).not.toBeChecked();
  expect(screen.getByRole("button", { name: "Excluir" })).toBeDisabled();

  await user.click(screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }));
  await user.click(screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }));
  expect(screen.getByRole("button", { name: "Marcar como lida" })).toBeDisabled();
});

it("marca as selecionadas como lidas, avisa o usuário e limpa a seleção", async () => {
  const user = userEvent.setup();
  render(<NotificacoesLista />);
  await user.click(screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }));
  await user.click(screen.getByRole("button", { name: "Marcar como lida" }));
  expect(mocks.marcar).toHaveBeenCalledWith(["n1"]);
  expect(mocks.toastSucesso).toHaveBeenCalled();
  expect(
    screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }),
  ).not.toBeChecked();
});

it("avisa o erro ao marcar como lida e mantém a seleção", async () => {
  const user = userEvent.setup();
  mocks.marcar.mockRejectedValueOnce(new Error("falhou"));
  render(<NotificacoesLista />);
  await user.click(screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }));
  await user.click(screen.getByRole("button", { name: "Marcar como lida" }));
  expect(mocks.toastErro).toHaveBeenCalled();
  expect(screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" })).toBeChecked();
});

it("exclui as selecionadas depois da confirmação e limpa a seleção", async () => {
  const user = userEvent.setup();
  render(<NotificacoesLista />);
  await user.click(screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }));
  await user.click(screen.getByRole("button", { name: "Excluir" }));
  expect(screen.getByText("Excluir notificação?")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Excluir notificação" }));
  expect(mocks.excluir).toHaveBeenCalledWith(["n1"]);
  await vi.waitFor(() =>
    expect(
      screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }),
    ).not.toBeChecked(),
  );
});

it("limpa a seleção ao mudar de página", async () => {
  const user = userEvent.setup();
  render(<NotificacoesLista />);
  await user.click(screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }));
  await user.click(screen.getByRole("button", { name: /próxima/i }));
  expect(
    screen.getByRole("checkbox", { name: "Selecionar notificação 0000012" }),
  ).not.toBeChecked();
});
