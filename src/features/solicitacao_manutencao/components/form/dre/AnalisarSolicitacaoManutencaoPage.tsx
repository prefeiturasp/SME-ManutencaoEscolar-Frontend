"use client";

import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { Button } from "@/components/ui/button";
import {
  decisaoDreSchema,
  type DecisaoDreFormData,
} from "@/features/solicitacao_manutencao/schemas/analiseDreSchema";
import { buscarSolicitacaoManutencaoAction } from "@/features/solicitacao_manutencao/services/buscarSolicitacaoManutencao.api";
import { podeAnalisarSolicitacaoDre } from "@/features/solicitacao_manutencao/utils/podeAnalisarSolicitacaoDre";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { formatarData } from "@/utils/formatadores";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { DecisaoAnalise } from "../compartilhados/DecisaoAnalise";
import { DetalhesSolicitacaoManutencao } from "../compartilhados/DetalhesSolicitacaoManutencao";
import { EnviarSolicitacaoGmeSmeModal } from "./EnviarSolicitacaoGmeSmeModal";
import { AvisoRevisao } from "../compartilhados/AvisoRevisao";
import { BotaoHistoricoSolicitacao } from "../compartilhados/HistoricoSolicitacaoManutencao";

export function AnalisarSolicitacaoManutencaoPage({ uuid }: Readonly<{ uuid: string }>) {
  return <AnaliseDre key={uuid} uuid={uuid} />;
}

function AnaliseDre({ uuid }: Readonly<{ uuid: string }>) {
  const {
    control,
    handleSubmit,
    trigger,
    getValues,
    formState: { isValid, isSubmitting },
  } = useForm<DecisaoDreFormData>({
    resolver: zodResolver(decisaoDreSchema),
    mode: "onChange",
  });
  const [dataAlteracao, setDataAlteracao] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const ehDre = useUsuarioStore((state) => state.usuario?.perfil?.codigo === "DRE");
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["solicitacoes-manutencao", "detalhe", uuid],
    queryFn: () => buscarSolicitacaoManutencaoAction(uuid),
    enabled: ehDre,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });
  const podeSalvar =
    ehDre &&
    !isPending &&
    !isError &&
    !!data &&
    podeAnalisarSolicitacaoDre(data) &&
    isValid &&
    !isSubmitting;

  function renderizarConteudo() {
    if (!ehDre)
      return <p role="alert">A análise da solicitação está disponível apenas para o perfil DRE.</p>;
    if (isPending) return <LoadingGlobal local exibir titulo="Carregando a solicitação..." />;
    if (isError)
      return (
        <div role="alert" className="space-y-3">
          <p>Não foi possível carregar a solicitação.</p>
          <Button type="button" variant="outline" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </div>
      );
    if (!podeAnalisarSolicitacaoDre(data))
      return <p role="alert">Esta solicitação não está disponível para análise da DRE.</p>;
    return (
      <>
        {data.situacao === "necessidade_revisao_dre" && <AvisoRevisao solicitacao={data} />}
        <DetalhesSolicitacaoManutencao solicitacao={data} exibirSituacao />
        <Controller
          name="situacao"
          control={control}
          render={({ field, fieldState }) => (
            <DecisaoAnalise
              situacao={field.value ?? ""}
              onBlur={() => {
                field.onBlur();
                void trigger("situacao");
              }}
              erro={fieldState.error?.message}
              dataAlteracao={formatarData(dataAlteracao)}
              onChange={(valor) => {
                field.onChange(valor);
                setDataAlteracao(new Date().toISOString());
              }}
            />
          )}
        />
        {modalAberto && (
          <EnviarSolicitacaoGmeSmeModal
            uuid={uuid}
            situacao={getValues("situacao")}
            dataAlteracao={dataAlteracao}
            onFechar={() => setModalAberto(false)}
          />
        )}
      </>
    );
  }

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={handleSubmit(() => {
        if (podeSalvar) setModalAberto(true);
      })}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Detalhes da solicitação</h1>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="big-xxs">
            <Link href="/solicitacao_manutencao">Voltar</Link>
          </Button>
          {ehDre && !isPending && !isError && data && podeAnalisarSolicitacaoDre(data) && (
            <BotaoHistoricoSolicitacao uuid={uuid} />
          )}
          <Button type="submit" variant={podeSalvar ? "default" : "blocked"} disabled={!podeSalvar}>
            Salvar
          </Button>
        </div>
      </div>
      {renderizarConteudo()}
    </form>
  );
}
