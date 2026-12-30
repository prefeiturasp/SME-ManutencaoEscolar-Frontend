import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { AxiosError } from "axios";
import { expect, it, vi } from "vitest";
import { aprovarSolicitacaoSmeAction } from "../services/aprovarSolicitacaoSme.api";

vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));
const dados = {
  uuid: "sol/1",
  situacao: "aprovada_gme_sme",
  observacoes: "Conferido",
  data_alteracao: "2026-12-10T12:00:00.000Z",
};
it("envia a aprovação para a SME por PUT", async () => {
  vi.mocked(requisicaoAutenticada).mockResolvedValueOnce({ detail: "Aprovada" });
  expect(await aprovarSolicitacaoSmeAction(dados)).toEqual({
    success: true,
    data: { detail: "Aprovada" },
  });
  expect(requisicaoAutenticada).toHaveBeenCalledWith({
    method: "PUT",
    url: "/solicitacoes-manutencao/aprovar-solicitacao-pela-sme/sol%2F1",
    data: {
      situacao: dados.situacao,
      observacoes: dados.observacoes,
      data_alteracao: dados.data_alteracao,
    },
  });
});
it("retorna erro da API e propaga erro inesperado", async () => {
  vi.mocked(requisicaoAutenticada).mockRejectedValueOnce(new AxiosError("Falha"));
  expect(await aprovarSolicitacaoSmeAction(dados)).toMatchObject({ success: false });
  vi.mocked(requisicaoAutenticada).mockRejectedValueOnce(new Error("Falha inesperada"));
  await expect(aprovarSolicitacaoSmeAction(dados)).rejects.toThrow("Falha inesperada");
});
