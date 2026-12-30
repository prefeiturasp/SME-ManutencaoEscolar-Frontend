import type { SolicitacaoManutencaoResumo } from "../types/solicitacaoManutencao.types";

export function podeAnalisarSolicitacaoDre(solicitacao: SolicitacaoManutencaoResumo) {
  if (solicitacao.situacao === "necessidade_revisao_dre") {
    const criador = solicitacao.criado_por_perfil?.trim().toUpperCase();
    if (criador) return criador === "UE";
  }
  return (
    solicitacao.solicitante?.trim().toLowerCase() !== "dre" &&
    (solicitacao.situacao === "aguardando_analise_dre" ||
      solicitacao.situacao === "necessidade_revisao_dre")
  );
}
