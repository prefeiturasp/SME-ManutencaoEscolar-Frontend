import type { SolicitacaoManutencaoDetalhe } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { DadosSolicitacaoManutencao } from "./DadosSolicitacaoManutencao";
import { InformacoesAdicionais } from "./InformacoesAdicionais";
import { FasesSolicitacaoManutencao } from "./FasesSolicitacaoManutencao";
import { VisualizarServicosManutencao } from "./VisualizarServicosManutencao";
import { InformacoesUE } from "../ue/InformacoesUE";
import { InformacoesDre } from "../dre/InformacoesDre";

export function DetalhesSolicitacaoManutencao({
  solicitacao,
  hrefEditar,
  exibirSituacao = false,
  permitirExibirResponsavel = true,
}: Readonly<{
  solicitacao: SolicitacaoManutencaoDetalhe;
  hrefEditar?: string;
  exibirSituacao?: boolean;
  permitirExibirResponsavel?: boolean;
}>) {
  const responsavel = solicitacao.servidor_responsavel_ue;
  return (
    <>
      {solicitacao.unidade_educacional ? (
        <InformacoesUE unidade={solicitacao.unidade_educacional} />
      ) : (
        <InformacoesDre solicitacao={solicitacao} />
      )}
      <FasesSolicitacaoManutencao fase={solicitacao.fase} />
      <DadosSolicitacaoManutencao
        exibirServidorResponsavel={permitirExibirResponsavel && Boolean(responsavel)}
        nomeServidorResponsavel={responsavel?.nome}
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
