import type { SolicitacaoManutencaoResumo } from "../types/solicitacaoManutencao.types";

export function podeAnalisarSolicitacaoDre(solicitacao: SolicitacaoManutencaoResumo) {
  return (
    solicitacao.solicitante?.trim().toLowerCase() !== "dre" &&
    (solicitacao.situacao === "aguardando_analise_dre" ||
      solicitacao.situacao === "necessidade_revisao_dre")
  );
}
