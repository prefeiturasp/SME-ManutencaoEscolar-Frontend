import type { SolicitacaoManutencaoDetalhe } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { DadosSolicitacaoManutencao } from "./DadosSolicitacaoManutencao";
import { InformacoesAdicionais } from "./InformacoesAdicionais";
import { FasesSolicitacaoManutencao } from "./FasesSolicitacaoManutencao";
import { VisualizarServicosManutencao } from "./VisualizarServicosManutencao";
import { InformacoesUE } from "../ue/InformacoesUE";

export function DetalhesSolicitacaoManutencao({
  solicitacao,
  hrefEditar,
  exibirSituacao = false,
}: Readonly<{
  solicitacao: SolicitacaoManutencaoDetalhe;
  hrefEditar?: string;
  exibirSituacao?: boolean;
}>) {
  return (
    <>
      <InformacoesUE unidade={solicitacao.unidade_educacional} />
      <FasesSolicitacaoManutencao fase={solicitacao.fase} />
      <DadosSolicitacaoManutencao
        exibirServidorResponsavel={false}
        valor={solicitacao.tipo_atendimento}
        situacao={
          exibirSituacao || solicitacao.situacao === "nao_enviado_dre"
            ? solicitacao.situacao
            : undefined
        }
        somenteLeitura
      />
      <VisualizarServicosManutencao servicos={solicitacao.servicos} hrefEditar={hrefEditar} />
      <InformacoesAdicionais valor={solicitacao.informacoes_adicionais} somenteLeitura />
    </>
  );
}
