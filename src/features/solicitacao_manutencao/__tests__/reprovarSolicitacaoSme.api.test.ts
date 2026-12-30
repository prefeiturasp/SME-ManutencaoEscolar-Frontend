import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { AxiosError } from "axios";
import { expect, it, vi } from "vitest";
import { reprovarSolicitacaoSmeAction } from "../services/reprovarSolicitacaoSme.api";

vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));
const dados = {
  uuid: "sol/1",
  situacao: "reprovada_gme_sme",
  observacoes: "Conferido",
  data_alteracao: "2026-12-10T12:00:00.000Z",
};
it("envia a reprovação para a SME por PUT", async () => {
  vi.mocked(requisicaoAutenticada).mockResolvedValueOnce({ detail: "Aprovada" });
  expect(await reprovarSolicitacaoSmeAction(dados)).toEqual({
    success: true,
    data: { detail: "Aprovada" },
  });
  expect(requisicaoAutenticada).toHaveBeenCalledWith({
    method: "PUT",
    url: "/solicitacoes-manutencao/reprovar-solicitacao-pela-sme/sol%2F1/",
    data: {
      situacao: dados.situacao,
      observacoes: dados.observacoes,
      data_alteracao: dados.data_alteracao,
    },
  });
});
it("retorna erro da API e propaga erro inesperado", async () => {
  vi.mocked(requisicaoAutenticada).mockRejectedValueOnce(new AxiosError("Falha"));
  expect(await reprovarSolicitacaoSmeAction(dados)).toMatchObject({ success: false });
  vi.mocked(requisicaoAutenticada).mockRejectedValueOnce(new Error("Falha inesperada"));
  await expect(reprovarSolicitacaoSmeAction(dados)).rejects.toThrow("Falha inesperada");
});
