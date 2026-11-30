import type { Opcao } from "@/components/types/opcao.types";

export type SituacaoNotificacao = "lida" | "nao_lida";

export type NotificacaoResumo = {
  uuid: string;
  codigo: string;
  tipo: string;
  categoria: string;
  titulo: string;
  situacao: SituacaoNotificacao;
  criado_em: string;
};

export type NotificacaoDetalhe = NotificacaoResumo & {
  mensagem: string;
  solicitacao_manutencao_uuid: string | null;
  lida_em: string | null;
};

export type RespostaNotificacoes = {
  count: number;
  next: string | null;
  previous: string | null;
  results: NotificacaoResumo[];
};

export type NotificacaoFiltrosValues = {
  codigo: string;
  tipo: string;
  categoria: string;
  titulo: string;
  situacao: string;
};

export type NotificacaoListParams = Partial<NotificacaoFiltrosValues> & {
  page: number;
  page_size: number;
};

export type OpcoesNotificacoes = {
  tipos: Opcao[];
  categorias: Opcao[];
  situacoes: Opcao[];
};

export type QuantidadeNotificacoes = { quantidade: number };
export type QuantidadeNotificacoesNaoLidas = QuantidadeNotificacoes;
