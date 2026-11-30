import { expect, it, vi } from "vitest";
import { listarHistoricoSolicitacaoManutencaoAction } from "../services/historicoSolicitacaoManutencao.api";

const req = vi.hoisted(() => vi.fn());
vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: req }));

it("chama o endpoint de histórico", async () => {
  req.mockResolvedValue([]);
  await listarHistoricoSolicitacaoManutencaoAction("a b");
  expect(req).toHaveBeenCalledWith({
    method: "GET",
    url: "/solicitacoes-manutencao/a%20b/historico/",
  });
});
