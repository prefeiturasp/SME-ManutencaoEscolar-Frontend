"use server";

import axios from "axios";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { obterMensagemErro } from "@/utils/erro";
import { montarSolicitacaoManutencaoFormData } from "../utils/montarSolicitacaoManutencaoFormData";
import type {
  CriarSolicitacaoManutencaoParams,
  CriarSolicitacaoManutencaoResultado,
  SolicitacaoManutencaoCriada,
} from "../types/solicitacaoManutencao.types";

export async function criarSolicitacaoManutencaoAction(
  dados: Omit<CriarSolicitacaoManutencaoParams, "enviar">,
): Promise<CriarSolicitacaoManutencaoResultado> {
  return criarSolicitacao(dados, false);
}

export async function criarEEnviarSolicitacaoManutencaoAction(
  dados: Omit<CriarSolicitacaoManutencaoParams, "enviar">,
): Promise<CriarSolicitacaoManutencaoResultado> {
  return criarSolicitacao(dados, true);
}

async function criarSolicitacao(
  dados: Omit<CriarSolicitacaoManutencaoParams, "enviar">,
  enviar: boolean,
): Promise<CriarSolicitacaoManutencaoResultado> {
  const payload = montarSolicitacaoManutencaoFormData(dados, false);

  try {
    const url = enviar
      ? "/solicitacoes-manutencao/solicitacao-ue/?enviar=true"
      : "/solicitacoes-manutencao/solicitacao-ue";
    const response = await requisicaoAutenticada<SolicitacaoManutencaoCriada>({
      method: "POST",
      url,
      data: payload,
      headers: { "Content-Type": "multipart/form-data" },
    });
    return { success: true, codigo: response.codigo };
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error;
    const mensagem = obterMensagemErro(error);
    return {
      success: false,
      error: "api-error",
      title: mensagem.titulo,
      message: mensagem.descricao,
      status: mensagem.status,
    };
  }
}
