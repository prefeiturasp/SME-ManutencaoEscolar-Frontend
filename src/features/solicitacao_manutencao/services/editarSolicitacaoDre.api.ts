"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { obterMensagemErro } from "@/utils/erro";
import axios from "axios";
import type {
  CriarSolicitacaoManutencaoResultado,
  EditarSolicitacaoDreParams,
  SolicitacaoManutencaoCriada,
} from "../types/solicitacaoManutencao.types";
import { montarSolicitacaoEdicaoFormData } from "../utils/montarSolicitacaoEdicaoFormData";

export async function editarSolicitacaoDreAction({
  uuid,
  enviar = false,
  ...dados
}: EditarSolicitacaoDreParams): Promise<CriarSolicitacaoManutencaoResultado> {
  try {
    const url = `/solicitacoes-manutencao/editar-solicitacao-dre/${encodeURIComponent(uuid)}/`;
    const resposta = await requisicaoAutenticada<SolicitacaoManutencaoCriada>({
      method: "PUT",
      url: enviar ? `${url}?enviar=true` : url,
      data: montarSolicitacaoEdicaoFormData(dados),
      headers: { "Content-Type": "multipart/form-data" },
    });
    return { success: true, codigo: resposta.codigo };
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
