import type { Opcao } from "@/components/types/opcao.types";
import type {
  DiretoriaRegional,
  UnidadeEducacionalUsuario,
} from "@/features/login/types/login.types";
import type { UnidadeEducacional } from "@/features/unidade_educacional/types/unidadesEducacionais.types";
import type { z } from "zod";
import type { servicoManutencaoSchema } from "../schemas/adicionarServicoManutencaoSchema";
import type { dadosSolicitacaoManutencaoSchema } from "../schemas/dadosSolicitacaoManutencaoSchema";
import type { solicitacaoManutencaoSchema } from "../schemas/solicitacaoManutencaoSchema";

export type ServicoManutencao = z.infer<typeof servicoManutencaoSchema> & { nome_servico?: string };
export type TipoAtendimento = z.infer<typeof dadosSolicitacaoManutencaoSchema>["tipo_atendimento"];
export type SolicitacaoManutencaoFormData = z.infer<typeof solicitacaoManutencaoSchema>;

export type AdicionarServicoManutencaoModalProps = Readonly<{
  aberto: boolean;
  onOpenChange: (aberto: boolean) => void;
  opcoes: readonly { value: string; label: string }[];
  onAdicionar: (servico: ServicoManutencao) => void;
  servicoInicial?: ServicoManutencao;
  exibirGaleria?: boolean;
  somenteLeitura?: boolean;
  tamanhoArquivosOutrosServicos?: number;
}>;

export type DadosSolicitacaoManutencaoProps = Readonly<{
  exibirServidorResponsavel: boolean;
  servidoresResponsaveis?: readonly { value: string; label: string }[];
  servidorResponsavel?: string;
  nomeServidorResponsavel?: string;
  onServidorResponsavelChange?: (valor: string) => void;
  somenteLeitura?: boolean;
  valor?: TipoAtendimento;
  onChange?: (valor: TipoAtendimento) => void;
  onBlur?: () => void;
  erro?: string;
  className?: string;
  situacao?: string;
}>;

export type InformacoesAdicionaisProps = Readonly<{
  somenteLeitura?: boolean;
  valor?: string;
  onChange?: (valor: string) => void;
  className?: string;
}>;

export type DadosInformacoesUE = {
  codesc: string;
  tipoEscola: string;
  dre: string;
  unidadeEducacional: string;
  subprefeitura: string;
  lote: string;
  cep: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
};

export type InformacoesUEProps = Readonly<{
  unidade?: UnidadeEducacionalUsuario | string | null;
  diretoriaRegional?: DiretoriaRegional | string | null;
  className?: string;
}>;

export type ServicosManutencaoProps = Readonly<{
  valor?: ServicoManutencao[];
  onChange?: (servicos: ServicoManutencao[]) => void;
  exibirGaleria?: boolean;
  exibirVisualizacao?: boolean;
}>;

export type ConfirmarSolicitacaoManutencaoModalProps = Readonly<{
  aberto: boolean;
  destino?: "DRE" | "GME/SME";
  onOpenChange: (aberto: boolean) => void;
  onSalvar: () => void;
  onEnviar: () => void;
  processando?: boolean;
  erro?: string;
}>;

export type CriarSolicitacaoManutencaoParams = Omit<SolicitacaoManutencaoFormData, "servicos"> & {
  servicos: (Omit<ServicoManutencao, "id" | "arquivos"> & {
    arquivos: { arquivo: [File] }[];
  })[];
  enviar?: boolean;
  servidor_responsavel_ue?: string;
};

export type CriarSolicitacaoDreParams = Omit<
  CriarSolicitacaoManutencaoParams,
  "unidade_educacional"
> & {
  diretoria_regional: string;
};

export type SolicitacaoManutencaoCriada = {
  codigo: string | number;
};

export type EditarSolicitacaoManutencaoParams = Omit<
  CriarSolicitacaoManutencaoParams,
  "servicos"
> & {
  uuid: string;
  servicos: (Omit<CriarSolicitacaoManutencaoParams["servicos"][number], "arquivos"> & {
    uuid?: string;
    arquivos: ({ uuid: string } | { arquivo: [File] })[];
  })[];
};

export type EditarSolicitacaoDreParams = Omit<
  EditarSolicitacaoManutencaoParams,
  "unidade_educacional" | "servidor_responsavel_ue"
> & { devolutiva?: string } & (
    | { unidade_educacional: string; servidor_responsavel_ue?: string; diretoria_regional?: never }
    | { unidade_educacional?: never; servidor_responsavel_ue?: never; diretoria_regional: string }
  );

export type CriarSolicitacaoManutencaoResultado =
  | { success: true; codigo: SolicitacaoManutencaoCriada["codigo"] }
  | {
      success: false;
      error: "api-error";
      title: string;
      message: string;
      status?: number;
    };

export type SolicitacaoManutencaoEnviadaState = {
  codigo: string | number | null;
  enviada: boolean;
  editada: boolean;
  abrir: (codigo: string | number, enviada?: boolean, editada?: boolean) => void;
  fechar: () => void;
};

export type ModalCodigoProps = Readonly<{
  codigo: string | number;
  enviada: boolean;
  editada: boolean;
  onFechar: () => void;
}>;

export type SolicitacaoManutencaoResumo = {
  criado_por_perfil?: string | null;
  uuid: string;
  codigo: string | number;
  tipo_atendimento: TipoAtendimento;
  solicitante?: string;
  data_envio: string | null;
  fase: string;
  situacao: string;
};

export type HistoricoSituacaoSolicitacao = {
  uuid: string;
  situacao: string;
  fase: string;
  data_hora: string;
  nome: string | null;
  registro_funcional: string | null;
  observacoes: string;
};

export type ServicoManutencaoDetalhe = {
  uuid?: string;
  id?: string | number;
  servico_uuid: string | null;
  nome_servico: string | null;
  servico_especifico: string | null;
  local_reparo: string;
  descricao: string;
  arquivos: { uuid: string; arquivo: string; nome_original?: string | null }[];
};

export type SolicitacaoManutencaoDetalhe = SolicitacaoManutencaoResumo & {
  servidor_responsavel_ue?: { uuid: string; nome: string } | null;
  diretoria_regional?: DiretoriaRegional | null;
  criado_por_nome?: string | null;
  criado_por_username?: string | null;
  criado_em?: string | null;
  atualizado_por_nome?: string | null;
  atualizado_em?: string | null;
  unidade_educacional:
    (UnidadeEducacionalUsuario & Pick<UnidadeEducacional, "responsaveis">) | null;
  informacoes_adicionais: string;
  nome_usuario?: string | null;
  username?: string | null;
  observacoes_ultima_analise?: string | null;
  servicos: ServicoManutencaoDetalhe[];
};

export type RespostaSolicitacoesManutencao = {
  count: number;
  next: string | null;
  previous: string | null;
  results: SolicitacaoManutencaoResumo[];
};

export type SolicitacaoManutencaoFiltrosValues = {
  codigo: string;
  solicitante: string[];
  servico: string[];
  unidade_educacional: string;
  servidor_responsavel: string;
  fase: string[];
  situacao: string[];
  tipo_atendimento: string[];
  data_envio_before: string;
  data_envio_after: string;
};

export type SolicitacaoManutencaoListParams = Partial<
  Omit<
    SolicitacaoManutencaoFiltrosValues,
    "fase" | "situacao" | "tipo_atendimento" | "solicitante" | "servico"
  >
> & {
  solicitante?: string;
  servico?: string;
  fase?: string;
  situacao?: string;
  tipo_atendimento?: string;
  page: number;
  page_size: number;
};

export type SolicitacaoManutencaoFiltrosProps = Readonly<{
  ehGestorDre: boolean;
  ehGestorSme?: boolean;
  habilitarConsultaUnidades?: boolean;
  values: SolicitacaoManutencaoFiltrosValues;
  onChange: <Campo extends keyof SolicitacaoManutencaoFiltrosValues>(
    campo: Campo,
    valor: SolicitacaoManutencaoFiltrosValues[Campo],
  ) => void;
  onSearch: () => void;
  onClear: () => void;
}>;

export type SituacoesSolicitacaoPorFase = Record<string, Opcao[]>;

export type OpcoesSolicitacaoManutencaoPorCampo = {
  "tipos-atendimento": Opcao[];
  fases: Opcao[];
  situacoes: SituacoesSolicitacaoPorFase;
};
