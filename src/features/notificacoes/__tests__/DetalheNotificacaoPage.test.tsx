import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { DetalheNotificacaoPage } from "../components/DetalheNotificacaoPage";

const mocks = vi.hoisted(() => ({
  detalhe: {} as Record<string, unknown>,
  refetch: vi.fn(),
  replace: vi.fn(),
  excluir: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("@/components/ui/toast-custom", () => ({ toastErro: vi.fn(), toastSucesso: vi.fn() }));
vi.mock("../hooks/useNotificacoes", () => ({
  useNotificacao: () => mocks.detalhe,
  useExcluirNotificacoes: () => ({ mutateAsync: mocks.excluir, isPending: false }),
  useOpcoesNotificacoes: () => ({
    data: { tipos: [{ value: "solicitacao_manutencao", label: "Solicitação de manutenção" }] },
  }),
}));
vi.mock("@/components/shared/LoadingGlobal/LoadingGlobal", () => ({
  LoadingGlobal: ({ exibir, titulo }: { exibir?: boolean; titulo?: string }) =>
    exibir ? <p>{titulo}</p> : null,
}));

const notificacao = {
  uuid: "n1",
  codigo: "0000012",
  tipo: "solicitacao_manutencao",
  categoria: "aviso",
  titulo: "Usuário X RF 1234567 registrou a solicitação de manutenção n° 7 para análise.",
  situacao: "lida",
  criado_em: "2026-11-27T10:00:00-03:00",
  mensagem: "Clique AQUI para conferir todos os dados da solicitação realizada.",
  solicitacao_manutencao_uuid: "sol-1",
  lida_em: "2026-11-27T10:05:00-03:00",
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.detalhe = { data: notificacao, isPending: false, isError: false, refetch: mocks.refetch };
  mocks.excluir.mockResolvedValue({ quantidade: 1 });
});

it("mostra código, tipo, título e o link AQUI para a solicitação em visualização", () => {
  render(<DetalheNotificacaoPage uuid="n1" />);
  expect(screen.getByText("0000012")).toBeInTheDocument();
  expect(screen.getByText("Solicitação de manutenção")).toBeInTheDocument();
  expect(screen.getByText(notificacao.titulo)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "AQUI" })).toHaveAttribute(
    "href",
    "/solicitacao_manutencao/visualizar/sol-1",
  );
  expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/notificacoes");
});

it("mantém o texto da mensagem em volta do link AQUI", () => {
  render(<DetalheNotificacaoPage uuid="n1" />);
  expect(
    screen.getByText(/para conferir todos os dados da solicitação realizada\./),
  ).toHaveTextContent("Clique AQUI para conferir todos os dados da solicitação realizada.");
});

it("usa a mensagem de aprovação da DRE com o link para a solicitação", () => {
  mocks.detalhe = {
    data: {
      ...notificacao,
      titulo: 'Usuário Ana RF 7654321 alterou a manutenção n° 9 para a situação "Aprovada (DRE)".',
      mensagem:
        'Usuário Ana RF 7654321 alterou a manutenção n° 9 para a situação "Aprovada (DRE)". Acesse AQUI a solicitação para acompanhamento.',
    },
    isPending: false,
    isError: false,
  };
  render(<DetalheNotificacaoPage uuid="n1" />);
  expect(screen.getByRole("link", { name: "AQUI" })).toHaveAttribute(
    "href",
    "/solicitacao_manutencao/visualizar/sol-1",
  );
  expect(screen.getByText(/Acesse/)).toHaveTextContent(
    "Acesse AQUI a solicitação para acompanhamento.",
  );
});

it("exibe a mensagem sem link quando ela não tem a palavra AQUI", () => {
  mocks.detalhe = {
    data: { ...notificacao, mensagem: "Aviso sem link." },
    isPending: false,
    isError: false,
  };
  render(<DetalheNotificacaoPage uuid="n1" />);
  expect(screen.getByText("Aviso sem link.")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "AQUI" })).not.toBeInTheDocument();
});

it("exibe a mensagem simples quando a notificação não tem solicitação", () => {
  mocks.detalhe = {
    data: { ...notificacao, solicitacao_manutencao_uuid: null, mensagem: "Aviso geral." },
    isPending: false,
    isError: false,
  };
  render(<DetalheNotificacaoPage uuid="n1" />);
  expect(screen.getByText("Aviso geral.")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "AQUI" })).not.toBeInTheDocument();
});

it("mostra o carregamento", () => {
  mocks.detalhe = { data: undefined, isPending: true, isError: false };
  render(<DetalheNotificacaoPage uuid="n1" />);
  expect(screen.getByText("Carregando a notificação...")).toBeInTheDocument();
});

it("mostra o erro e permite tentar novamente", async () => {
  mocks.detalhe = { data: undefined, isPending: false, isError: true, refetch: mocks.refetch };
  render(<DetalheNotificacaoPage uuid="n1" />);
  expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar a notificação.");
  await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(mocks.refetch).toHaveBeenCalled();
});

it("exclui a notificação aberta após confirmar e volta para a lista", async () => {
  render(<DetalheNotificacaoPage uuid="n1" />);
  await userEvent.click(screen.getByRole("button", { name: "Excluir" }));
  expect(screen.getByText("Excluir notificação?")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Excluir notificação" }));
  expect(mocks.excluir).toHaveBeenCalledWith(["n1"]);
  await vi.waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/notificacoes"));
});

it("não oferece exclusão enquanto a notificação não carregou", () => {
  mocks.detalhe = { data: undefined, isPending: true, isError: false };
  render(<DetalheNotificacaoPage uuid="n1" />);
  expect(screen.queryByRole("button", { name: "Excluir" })).not.toBeInTheDocument();
});
