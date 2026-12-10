"use client";

import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { AnalisarSolicitacaoManutencaoPage as AnalisarDre } from "../dre/AnalisarSolicitacaoManutencaoPage";
import { AnalisarSolicitacaoManutencaoPage as AnalisarSme } from "../sme/AnalisarSolicitacaoManutencaoPage";

export function AnalisarSolicitacaoPorPerfil({ uuid }: Readonly<{ uuid: string }>) {
  const perfil = useUsuarioStore((state) => state.usuario?.perfil?.codigo);
  if (perfil === "SME") return <AnalisarSme uuid={uuid} />;
  if (perfil === "DRE") return <AnalisarDre uuid={uuid} />;
  return <p role="alert">Esta análise está disponível apenas para a DRE ou GME/SME.</p>;
}
