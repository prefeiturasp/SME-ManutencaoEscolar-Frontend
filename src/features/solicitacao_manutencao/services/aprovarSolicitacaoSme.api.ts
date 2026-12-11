"use server";

import { requisicaoAutenticada } from "@/actions/http/requisicao-autenticada";
import { obterMensagemErro } from "@/utils/erro";
import axios from "axios";

export type AprovacaoSmeParams = {
  uuid: string;
  decisao: string;
  observacoes: string;
  data_alteracao: string;
};
export type AprovacaoSmeResultado =
  | { success: true; data: { detail: string } }
  | { success: false; title: string; message: string; status?: number };

export async function aprovarSolicitacaoSmeAction({
  uuid,
  ...dados
}: AprovacaoSmeParams): Promise<AprovacaoSmeResultado> {
  try {
    const data = await requisicaoAutenticada<{ detail: string }>({
      method: "PUT",
      url: `/solicitacoes-manutencao/aprovar-solicitacao-pela-sme/${encodeURIComponent(uuid)}`,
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
