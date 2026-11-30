import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buscarNotificacaoAction,
  contarNotificacoesNaoLidasAction,
  listarNotificacoesAction,
  excluirNotificacoesAction,
  listarOpcoesNotificacoesAction,
  marcarNotificacoesComoLidasAction,
} from "../services/notificacoes.api";

vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));
const requisicao = vi.mocked(requisicaoAutenticada);
beforeEach(() => vi.clearAllMocks());

describe("notificacoes.api", () => {
  it("lista com GET encaminhando filtros e paginação", async () => {
    const params = { codigo: "12", situacao: "nao_lida", page: 2, page_size: 20 };
    requisicao.mockResolvedValueOnce({ count: 0 });
    await listarNotificacoesAction(params);
    expect(requisicao).toHaveBeenCalledExactlyOnceWith({
      method: "GET",
      url: "/notificacoes/",
      params,
    });
  });

  it("busca o detalhe codificando o UUID", async () => {
    requisicao.mockResolvedValueOnce({});
    await buscarNotificacaoAction("a/b");
    expect(requisicao).toHaveBeenCalledExactlyOnceWith({
      method: "GET",
      url: "/notificacoes/a%2Fb/",
    });
  });

  it("consulta a quantidade de não lidas e as opções dos filtros", async () => {
    requisicao.mockResolvedValue({});
    await contarNotificacoesNaoLidasAction();
    await listarOpcoesNotificacoesAction();
    expect(requisicao).toHaveBeenNthCalledWith(1, {
      method: "GET",
      url: "/notificacoes/nao-lidas/",
    });
    expect(requisicao).toHaveBeenNthCalledWith(2, { method: "GET", url: "/notificacoes/opcoes/" });
  });

  it("marca como lidas e exclui em lote enviando os UUIDs no corpo", async () => {
    requisicao.mockResolvedValue({ quantidade: 2 });
    await marcarNotificacoesComoLidasAction(["a", "b"]);
    await excluirNotificacoesAction(["a", "b"]);
    expect(requisicao).toHaveBeenNthCalledWith(1, {
      method: "POST",
      url: "/notificacoes/marcar-como-lidas/",
      data: { uuids: ["a", "b"] },
    });
    expect(requisicao).toHaveBeenNthCalledWith(2, {
      method: "POST",
      url: "/notificacoes/excluir/",
      data: { uuids: ["a", "b"] },
    });
  });
});
