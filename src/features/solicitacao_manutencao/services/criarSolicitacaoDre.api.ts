"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { obterMensagemErro } from "@/utils/erro";
import axios from "axios";
import type {
  CriarSolicitacaoDreParams,
  CriarSolicitacaoManutencaoParams,
  CriarSolicitacaoManutencaoResultado,
  SolicitacaoManutencaoCriada,
} from "../types/solicitacaoManutencao.types";
import { montarSolicitacaoManutencaoFormData } from "../utils/montarSolicitacaoManutencaoFormData";

export async function criarSolicitacaoDreAction({
  enviar = false,
  ...dados
}: CriarSolicitacaoDreParams | CriarSolicitacaoManutencaoParams): Promise<CriarSolicitacaoManutencaoResultado> {
  try {
    const resposta = await requisicaoAutenticada<SolicitacaoManutencaoCriada>({
      method: "POST",
      url: enviar
        ? "/solicitacoes-manutencao/solicitacao-dre/?enviar=true"
        : "/solicitacoes-manutencao/solicitacao-dre/",
      data: montarSolicitacaoManutencaoFormData(dados, true),
      headers: { "Content-Type": "multipart/form-data" },
    });
    return { success: true, codigo: resposta.codigo };
  } catch (error_) {
    if (!axios.isAxiosError(error_)) throw error_;
    const mensagem = obterMensagemErro(error_);
    return {
      success: false,
      error: "api-error",
      title: mensagem.titulo,
      message: mensagem.descricao,
      status: mensagem.status,
    };
  }
}
