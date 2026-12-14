import type { SolicitacaoManutencaoResumo } from "../types/solicitacaoManutencao.types";

export function podeEditarSolicitacao(
  solicitacao: SolicitacaoManutencaoResumo,
  perfil: string | undefined,
) {
  if (solicitacao.criado_por_perfil?.trim().toUpperCase() !== perfil?.toUpperCase()) return false;
  if (perfil === "DRE")
    return ["nao_enviado_gme_sme", "necessidade_revisao_dre"].includes(solicitacao.situacao);
  if (perfil === "UE")
    return ["nao_enviado_dre", "necessidade_revisao_ue"].includes(solicitacao.situacao);
  return false;
}
