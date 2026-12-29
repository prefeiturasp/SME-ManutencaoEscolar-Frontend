import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { AxiosError } from "axios";
import { beforeEach, expect, it, vi } from "vitest";
import { enviarSolicitacaoGmeSmeAction } from "../services/enviarSolicitacaoGmeSme.api";
import { reprovarSolicitacaoDreAction } from "../services/reprovarSolicitacaoDre.api";
import { revisarSolicitacaoDreAction } from "../services/revisarSolicitacaoDre.api";
import type { EnviarSolicitacaoGmeSmeParams } from "../types/analiseDre.types";

vi.mock("@/actions/http/requisicao-autenticada", () => ({ requisicaoAutenticada: vi.fn() }));
const requisicao = vi.mocked(requisicaoAutenticada);
const dados: EnviarSolicitacaoGmeSmeParams = {
  uuid: "sol/1",
  situacao: "aprovada_dre",
  observacoes: "Serviço necessário.",
  data_alteracao: "2026-11-18T12:00:00.000Z",
};
beforeEach(() => vi.clearAllMocks());

it("envia a revisão para o endpoint de revisão", async () => {
  requisicao.mockResolvedValue({ detail: "Solicitação devolvida." });
  await revisarSolicitacaoDreAction({ ...dados, situacao: "necessidade_revisao_ue" });
  expect(requisicao).toHaveBeenCalledWith({
    method: "PUT",
    url: "/solicitacoes-manutencao/solicitar-revisao-pela-dre/sol%2F1",
    data: {
      situacao: "necessidade_revisao_ue",
      observacoes: dados.observacoes,
      data_alteracao: dados.data_alteracao,
    },
  });
});

it("envia a aprovação por PUT com UUID codificado", async () => {
  const resposta = {
    dados: {
      uuid: "analise1",
      perfil: "dre",
      situacao: "aprovada_dre",
      observacoes: dados.observacoes,
      data_alteracao: dados.data_alteracao,
    },
    detail: "A solicitação foi enviada para a GME/SME.",
  };
  requisicao.mockResolvedValue(resposta);
  expect(await enviarSolicitacaoGmeSmeAction(dados)).toEqual({ success: true, data: resposta });
  expect(requisicao).toHaveBeenCalledWith({
    method: "PUT",
    url: "/solicitacoes-manutencao/aprovar-solicitacao-pela-dre/sol%2F1",
    data: {
      situacao: "aprovada_dre",
      observacoes: dados.observacoes,
      data_alteracao: dados.data_alteracao,
    },
  });
});

it("envia a reprovação para o endpoint de reprovação", async () => {
  requisicao.mockResolvedValue({ detail: "Solicitação reprovada." });
  await reprovarSolicitacaoDreAction({ ...dados, situacao: "reprovada_dre" });
  expect(requisicao).toHaveBeenCalledWith({
    method: "PUT",
    url: "/solicitacoes-manutencao/reprovar-solicitacao-pela-dre/sol%2F1",
    data: {
      situacao: "reprovada_dre",
      observacoes: dados.observacoes,
      data_alteracao: dados.data_alteracao,
    },
  });
});

it("trata os erros da API no padrão dos outros services", async () => {
  requisicao.mockRejectedValue(new AxiosError("Falha"));
  expect(await enviarSolicitacaoGmeSmeAction(dados)).toMatchObject({
    success: false,
    error: "api-error",
  });
});

it("propaga erros inesperados para o tratamento do modal", async () => {
  const erro = new Error("Sessão expirada");
  requisicao.mockRejectedValue(erro);
  await expect(enviarSolicitacaoGmeSmeAction(dados)).rejects.toBe(erro);
});

it("retorna os detalhes de erro da API ao reprovar", async () => {
  const erro = new AxiosError("Falha", "ERR_BAD_REQUEST", undefined, undefined, {
    data: { title: "Reprovação recusada", detail: "Solicitação desatualizada." },
    status: 409,
    statusText: "Conflict",
    headers: {},
    config: { headers: new (await import("axios")).AxiosHeaders() },
  });
  requisicao.mockRejectedValue(erro);
  expect(await reprovarSolicitacaoDreAction({ ...dados, situacao: "reprovada_dre" })).toEqual({
    success: false,
    error: "api-error",
    title: "Reprovação recusada",
    message: "Solicitação desatualizada.",
    status: 409,
  });
});

it("propaga erros inesperados ao reprovar", async () => {
  const erro = new Error("Sessão expirada");
  requisicao.mockRejectedValue(erro);
  await expect(reprovarSolicitacaoDreAction({ ...dados, situacao: "reprovada_dre" })).rejects.toBe(
    erro,
  );
});
