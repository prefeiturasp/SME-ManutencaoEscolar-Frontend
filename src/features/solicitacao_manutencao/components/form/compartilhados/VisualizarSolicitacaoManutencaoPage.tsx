"use client";

import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { Button } from "@/components/ui/button";
import { buscarSolicitacaoManutencaoAction } from "@/features/solicitacao_manutencao/services/buscarSolicitacaoManutencao.api";
import { podeAnalisarSolicitacaoDre } from "@/features/solicitacao_manutencao/utils/podeAnalisarSolicitacaoDre";
import { podeEditarSolicitacao } from "@/features/solicitacao_manutencao/utils/podeEditarSolicitacao";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import { DetalhesSolicitacaoManutencao } from "./DetalhesSolicitacaoManutencao";
import { HistoricoSolicitacaoManutencao } from "./HistoricoSolicitacaoManutencao";

export function VisualizarSolicitacaoManutencaoPage({ uuid }: Readonly<{ uuid: string }>) {
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const perfil = useUsuarioStore((state) => state.usuario?.perfil?.codigo);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["solicitacoes-manutencao", "detalhe", uuid],
    queryFn: () => buscarSolicitacaoManutencaoAction(uuid),
    refetchOnWindowFocus: false,
  });
  const podeEditar = !isError && !!data && podeEditarSolicitacao(data, perfil);
  const rotaEdicao = perfil === "DRE" ? "editar-dre" : "editar";
  const hrefEditar = podeEditar ? `/solicitacao_manutencao/${uuid}/${rotaEdicao}` : undefined;
  const podeAnalisar = perfil === "DRE" && !isError && !!data && podeAnalisarSolicitacaoDre(data);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Detalhes da solicitação</h1>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="big-xxs">
            <Link href="/solicitacao_manutencao">Voltar</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="big-lg"
            className="w-[210px]"
            onClick={() => setHistoricoAberto(true)}
          >
            Histórico da solicitação
          </Button>
          {podeAnalisar && (
            <Button asChild variant="default" size="big-md" className="w-auto px-4">
              <Link
                href={`/solicitacao_manutencao/analisar/${uuid}`}
                className="flex items-center gap-2"
              >
                Analisar solicitação
              </Link>
            </Button>
          )}
          {hrefEditar && (
            <Button asChild variant="default" size="big-md">
              <Link href={hrefEditar} className="flex items-center gap-2">
                Editar solicitação
              </Link>
            </Button>
          )}
          {!podeAnalisar && !hrefEditar && (
            <Button type="button" variant="blocked" size="big-md" disabled>
              Editar solicitação
            </Button>
          )}
        </div>
      </div>
      <LoadingGlobal local exibir={isPending} titulo="Carregando a solicitação..." />
      {isError && (
        <div role="alert" className="space-y-3">
          <p>Não foi possível carregar a solicitação.</p>
          <Button type="button" variant="outline" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
      {data && !isError && (
        <DetalhesSolicitacaoManutencao
          solicitacao={data}
          hrefEditar={hrefEditar}
          exibirSituacao={
            ((perfil === "DRE" || perfil === "UE") && data.situacao === "aguardando_analise_dre") ||
            ((perfil === "SME" || perfil === "UE" || perfil === "DRE") &&
              data.situacao === "aguardando_analise_gme_sme")
          }
        />
      )}
      <HistoricoSolicitacaoManutencao
        uuid={uuid}
        aberto={historicoAberto}
        onAbertoChange={setHistoricoAberto}
      />
    </div>
  );
}
