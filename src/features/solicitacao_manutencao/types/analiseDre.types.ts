export type SituacaoDre = "aprovada_dre" | "reprovada_dre" | "necessidade_revisao_ue";

export type EnviarSolicitacaoGmeSmeParams = {
  uuid: string;
  situacao: SituacaoDre;
  observacoes: string;
  data_alteracao: string;
};

export type AnaliseDreResposta = {
  dados: {
    uuid: string;
    perfil: string;
    situacao: SituacaoDre;
    observacoes: string;
    data_alteracao: string | null;
  };
  detail: string;
};

export type EnviarSolicitacaoGmeSmeResultado =
  | { success: true; data: AnaliseDreResposta }
  | { success: false; error: "api-error"; title: string; message: string; status?: number };
