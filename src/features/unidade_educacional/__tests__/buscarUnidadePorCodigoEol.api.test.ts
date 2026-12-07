import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { expect, it, vi } from "vitest";
import { buscarUnidadePorCodigoEolAction } from "../services/buscarUnidadePorCodigoEol.api";

vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));

it("consulta a unidade pelo código EOL usando a rota autenticada", async () => {
  const unidade = { uuid: "ue-1", codigo_eol: "1234567", responsaveis: [] };
  vi.mocked(requisicaoAutenticada).mockResolvedValueOnce(unidade);
  expect(await buscarUnidadePorCodigoEolAction("123/456")).toEqual(unidade);
  expect(requisicaoAutenticada).toHaveBeenCalledWith({
    method: "GET",
    url: "/unidades-educacionais/codigo-eol/123%2F456/",
  });
});
