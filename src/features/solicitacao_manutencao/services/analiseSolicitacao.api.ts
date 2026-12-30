import "server-only";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { obterMensagemErro } from "@/utils/erro";
import axios from "axios";

export type AnaliseSolicitacaoParams = {
  uuid: string;
  situacao: string;
  observacoes: string;
  data_alteracao: string;
};

export type AnaliseSolicitacaoResultado<T> =
  { success: true; data: T } | { success: false; title: string; message: string; status?: number };

export async function enviarAnaliseSolicitacao<T>(
  endpoint: string,
  { uuid, ...dados }: AnaliseSolicitacaoParams,
  barraFinal = false,
): Promise<AnaliseSolicitacaoResultado<T>> {
  try {
    const url = `/solicitacoes-manutencao/${endpoint}/${encodeURIComponent(uuid)}${barraFinal ? "/" : ""}`;
    const data = await requisicaoAutenticada<T>({ method: "PUT", url, data: dados });
    return { success: true, data };
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error;
    const mensagem = obterMensagemErro(error);
    return {
      success: false,
      title: mensagem.titulo,
      message: mensagem.descricao,
      status: mensagem.status,
    };
  }
}
