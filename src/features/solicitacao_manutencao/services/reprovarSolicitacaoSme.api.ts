"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { obterMensagemErro } from "@/utils/erro";
import axios from "axios";

export type ReprovacaoSmeParams = {
  uuid: string;
  decisao: string;
  observacoes: string;
  data_alteracao: string;
};
export type ReprovacaoSmeResultado =
  | { success: true; data: { detail: string } }
  | { success: false; title: string; message: string; status?: number };

export async function reprovarSolicitacaoSmeAction({
  uuid,
  ...dados
}: ReprovacaoSmeParams): Promise<ReprovacaoSmeResultado> {
  try {
    const data = await requisicaoAutenticada<{ detail: string }>({
      method: "PUT",
      url: `/solicitacoes-manutencao/reprovar-solicitacao-pela-sme/${encodeURIComponent(uuid)}/`,
      data: dados,
    });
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
