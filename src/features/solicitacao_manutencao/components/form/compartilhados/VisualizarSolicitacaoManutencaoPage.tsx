"use client";

import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { Button } from "@/components/ui/button";
import { buscarSolicitacaoManutencaoAction } from "@/features/solicitacao_manutencao/services/buscarSolicitacaoManutencao.api";
import { podeAnalisarSolicitacaoDre } from "@/features/solicitacao_manutencao/utils/podeAnalisarSolicitacaoDre";
import { podeEditarSolicitacao } from "@/features/solicitacao_manutencao/utils/podeEditarSolicitacao";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { JustificativaRevisaoModal } from "../ue/JustificativaRevisaoModal";
import { DetalhesSolicitacaoManutencao } from "./DetalhesSolicitacaoManutencao";
import { HistoricoSolicitacaoManutencao } from "./HistoricoSolicitacaoManutencao";
import { AvisoRevisao } from "./AvisoRevisao";

export function VisualizarSolicitacaoManutencaoPage({ uuid }: Readonly<{ uuid: string }>) {
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [justificativaAberta, setJustificativaAberta] = useState(false);
  const perfil = useUsuarioStore((state) => state.usuario?.perfil?.codigo);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["solicitacoes-manutencao", "detalhe", uuid],
    queryFn: () => buscarSolicitacaoManutencaoAction(uuid),
    refetchOnWindowFocus: false,
  });
  const podeEditar = !isError && !!data && podeEditarSolicitacao(data, perfil);
  const rotaEdicao = perfil === "DRE" ? "editar-dre" : "editar";
  const hrefEditar = podeEditar ? `/solicitacao_manutencao/${uuid}/${rotaEdicao}` : undefined;
  const podeAnalisar =
    !isError &&
    !!data &&
    ((perfil === "DRE" && podeAnalisarSolicitacaoDre(data)) ||
      (perfil === "SME" && data.situacao === "aguardando_analise_gme_sme"));
  const reprovadaDre = perfil === "UE" && !isError && data?.situacao === "reprovada_dre";
  const revisaoUe = perfil === "UE" && !isError && data?.situacao === "necessidade_revisao_ue";
  const revisaoDre =
    (perfil === "UE" || perfil === "DRE") &&
    !isError &&
    data?.situacao === "necessidade_revisao_dre";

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
      {reprovadaDre && data && (
        <>
          <div className="flex items-start gap-2 rounded-md bg-orange-100 px-4 py-3 text-sm text-primary">
            <CircleAlert aria-hidden="true" className="size-5 shrink-0" strokeWidth={3} />
            <p>
              O usuário RF {data.username?.trim() || "não informado"} -{" "}
              {data.nome_usuario?.trim() || "Nome não informado"} reprovou essa solicitação.{" "}
              <button
                type="button"
                onClick={() => setJustificativaAberta(true)}
                className="cursor-pointer text-orange-600 underline focus-visible:outline-2 focus-visible:outline-primary"
              >
                Clique aqui
              </button>{" "}
              para exibir a mensagem inserida pela DRE.
            </p>
          </div>
          <JustificativaRevisaoModal
            aberto={justificativaAberta}
            onOpenChange={setJustificativaAberta}
            justificativa={data.observacoes_ultima_analise}
            titulo="Solicitação de manutenção reprovada pela DRE"
          />
        </>
      )}
      {revisaoDre && data && <AvisoRevisao solicitacao={data} />}
      {revisaoUe && data && <AvisoRevisao solicitacao={data} origem="DRE" />}
      {data && !isError && (
        <DetalhesSolicitacaoManutencao
          solicitacao={data}
          hrefEditar={hrefEditar}
          exibirSituacao={
            reprovadaDre ||
            revisaoDre ||
            revisaoUe ||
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
