import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { expect, it, vi } from "vitest";
import { buscarDiretoriaRegionalAction } from "../service/buscarDiretoriaRegional.api";

vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));

it("consulta o detalhe da DRE pelo ID com requisição autenticada", async () => {
  const dre = { id: 3, codigo: "108500", nome: "DRE", nome_curto: "DRE", abreviacao: "DRE" };
  vi.mocked(requisicaoAutenticada).mockResolvedValueOnce(dre);
  await expect(buscarDiretoriaRegionalAction("3")).resolves.toEqual(dre);
  expect(requisicaoAutenticada).toHaveBeenCalledWith({
    method: "GET",
    url: "/diretorias-regionais/3/",
  });
});
