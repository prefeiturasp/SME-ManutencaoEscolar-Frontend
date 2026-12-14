"use client";

import { PlusIcon } from "@/components/icons/plus";
import { Paginacao } from "@/components/navigation/paginacao/Paginacao";
import { ListaVazio } from "@/components/shared/ListaVazia/ListaVazia";
import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { TabelaDeDados } from "@/components/shared/TabelaDeDados/TabelaDeDados";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useOpcoesSolicitacaoManutencao } from "@/features/solicitacao_manutencao/hooks/useOpcoesSolicitacaoManutencao";
import { useSolicitacoesManutencao } from "@/features/solicitacao_manutencao/hooks/useSolicitacoesManutencao";
import { buscarSolicitacaoManutencaoAction } from "@/features/solicitacao_manutencao/services/buscarSolicitacaoManutencao.api";
import type {
  SolicitacaoManutencaoFiltrosValues,
  SolicitacaoManutencaoResumo,
} from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { useQueries } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { criarColunasSolicitacaoManutencao } from "./ColunasSolicitacaoManutencao";
import { SolicitacaoManutencaoFiltros } from "./SolicitacaoManutencaoFiltros";
import { EnviarSolicitacaoDreModal } from "./EnviarSolicitacaoDreModal";
import { EnviarSolicitacaoGmeSmeListaModal } from "./EnviarSolicitacaoGmeSmeListaModal";
import { SelecionarSolicitanteModal } from "./SelecionarSolicitanteModal";

const FILTROS_INICIAIS: SolicitacaoManutencaoFiltrosValues = {
  codigo: "",
  solicitante: [],
  servico: [],
  unidade_educacional: "",
  servidor_responsavel: "",
  fase: [],
  situacao: [],
  tipo_atendimento: [],
  data_envio_after: "",
  data_envio_before: "",
};
const ROTA_CADASTRO = "/solicitacao_manutencao/nova-solicitacao";

function obterFiltrosVisiveis(
  aplicados: SolicitacaoManutencaoFiltrosValues,
  ehGestorDre: boolean,
  ehGestorSme: boolean,
) {
  if (ehGestorDre) return aplicados;
  const filtrosComuns = {
    codigo: aplicados.codigo,
    fase: aplicados.fase,
    situacao: aplicados.situacao,
    tipo_atendimento: aplicados.tipo_atendimento,
    data_envio_after: aplicados.data_envio_after,
    data_envio_before: aplicados.data_envio_before,
  };
  if (ehGestorSme)
    return { ...filtrosComuns, solicitante: aplicados.solicitante, servico: aplicados.servico };
  return filtrosComuns;
}

export function SolicitacaoManutencaoLista() {
  const [selecionarSolicitante, setSelecionarSolicitante] = useState(false);
  const perfil = useUsuarioStore((state) => state.usuario?.perfil?.codigo);
  const ehGestorDre = perfil === "DRE";
  const ehGestorSme = perfil === "SME";
  const ehUe = perfil === "UE";
  const fases = useOpcoesSolicitacaoManutencao("fases");
  const situacoes = useOpcoesSolicitacaoManutencao("situacoes");
  const tipos = useOpcoesSolicitacaoManutencao("tipos-atendimento");
  const [solicitacaoParaEnviar, setSolicitacaoParaEnviar] =
    useState<SolicitacaoManutencaoResumo | null>(null);
  const colunas = criarColunasSolicitacaoManutencao({
    fases: fases.data ?? [],
    situacoes: Object.values(situacoes.data ?? {}).flat(),
    tipos: tipos.data ?? [],
    ehGestorDre,
    ehGestorSme,
    onEnviar: ehUe || ehGestorDre ? setSolicitacaoParaEnviar : undefined,
  });
  const [filtros, setFiltros] = useState(FILTROS_INICIAIS);
  const [aplicados, setAplicados] = useState(FILTROS_INICIAIS);
  const [pagina, setPagina] = useState(1);
  const [registrosPorPagina, setRegistrosPorPagina] = useState(10);
  const { data, isLoading, isFetching, isError } = useSolicitacoesManutencao({
    codigo: aplicados.codigo || undefined,
    fase: aplicados.fase.join(",") || undefined,
    situacao: aplicados.situacao.join(",") || undefined,
    tipo_atendimento: aplicados.tipo_atendimento.join(",") || undefined,
    data_envio_before: aplicados.data_envio_before || undefined,
    data_envio_after: aplicados.data_envio_after || undefined,
    ...(ehGestorDre || ehGestorSme
      ? {
          solicitante: aplicados.solicitante.join(",") || undefined,
          servico: aplicados.servico.join(",") || undefined,
        }
      : {}),
    ...(ehGestorDre
      ? {
          unidade_educacional: aplicados.unidade_educacional || undefined,
          servidor_responsavel: aplicados.servidor_responsavel.trim() || undefined,
        }
      : {}),
    page: pagina,
    page_size: registrosPorPagina,
  });
  const solicitacoesListadas = data?.results ?? [];
  const situacoesEditaveis = ehGestorDre
    ? ["nao_enviado_gme_sme", "necessidade_revisao_dre"]
    : ["nao_enviado_dre", "necessidade_revisao_ue"];
  const semPerfilCriador = solicitacoesListadas.filter(
    (solicitacao) =>
      !ehGestorSme &&
      !solicitacao.criado_por_perfil &&
      situacoesEditaveis.includes(solicitacao.situacao),
  );
  const detalhes = useQueries({
    queries: semPerfilCriador.map((solicitacao) => ({
      queryKey: ["solicitacoes-manutencao", "detalhe", solicitacao.uuid],
      queryFn: () => buscarSolicitacaoManutencaoAction(solicitacao.uuid),
      refetchOnWindowFocus: false,
    })),
  });
  const perfisPorUuid = new Map(
    semPerfilCriador.map((solicitacao, indice) => [
      solicitacao.uuid,
      detalhes[indice].data?.criado_por_perfil,
    ]),
  );
  const solicitacoes = solicitacoesListadas.map((solicitacao) => ({
    ...solicitacao,
    criado_por_perfil: solicitacao.criado_por_perfil || perfisPorUuid.get(solicitacao.uuid),
  }));
  const total = data?.count ?? 0;
  const filtrosVisiveis = obterFiltrosVisiveis(aplicados, ehGestorDre, ehGestorSme);
  const possuiFiltros = Object.values(filtrosVisiveis).some((valor) => valor.length > 0);

  const semFiltroDescricao = ehGestorSme
    ? "Ainda não há solicitações enviadas para análise."
    : "Que tal cadastrar a primeira solicitação agora?";
  const descricaoListaVazia = possuiFiltros
    ? "Experimente remover alguns filtros ou selecionar outros critérios de busca."
    : semFiltroDescricao;

  function buscar() {
    const normalizados = {
      ...filtros,
      codigo: filtros.codigo.trim(),
      servidor_responsavel: filtros.servidor_responsavel.trim(),
    };
    setFiltros(normalizados);
    setAplicados(normalizados);
    setPagina(1);
  }

  function limpar() {
    setFiltros(FILTROS_INICIAIS);
    setAplicados(FILTROS_INICIAIS);
    setPagina(1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold text-gray">Solicitações de manutenção</h1>
        {ehGestorDre ? (
          <Button
            type="button"
            variant="default"
            size="big-lg"
            onClick={() => setSelecionarSolicitante(true)}
          >
            <PlusIcon /> Nova solicitação
          </Button>
        ) : (
          !ehGestorSme && (
            <Button asChild variant="default" size="big-lg">
              <Link href={ROTA_CADASTRO} className="flex items-center gap-2">
                <PlusIcon />
                Nova solicitação
              </Link>
            </Button>
          )
        )}
      </div>
      <Card className="gap-4 p-6">
        <SolicitacaoManutencaoFiltros
          ehGestorDre={ehGestorDre}
          ehGestorSme={ehGestorSme}
          habilitarConsultaUnidades={!isLoading}
          values={filtros}
          onChange={(campo, valor) => setFiltros((atuais) => ({ ...atuais, [campo]: valor }))}
          onSearch={buscar}
          onClear={limpar}
        />
        <CardHeader className="p-0">
          <CardTitle className="text-xl font-bold text-gray">Solicitações cadastradas</CardTitle>
          <CardDescription>
            Estas são as solicitações que já estão cadastradas no sistema.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <LoadingGlobal local exibir={isLoading} titulo="Carregando as solicitações..." />
          {!isLoading && isError && (
            <p role="alert" className="my-4 text-center text-sm text-gray">
              Não foi possível carregar as solicitações.
            </p>
          )}
          {!isLoading &&
            !isError &&
            (total === 0 ? (
              <div className="text-center">
                <ListaVazio
                  titulo={
                    possuiFiltros
                      ? "Não encontramos dados para esta busca"
                      : "Não há solicitações cadastradas"
                  }
                  descricao={descricaoListaVazia}
                  textoBotao={possuiFiltros || ehGestorSme || ehGestorDre ? "" : "Nova solicitação"}
                  href={ROTA_CADASTRO}
                />
                {!possuiFiltros && ehGestorDre && (
                  <Button
                    type="button"
                    className="mt-4"
                    onClick={() => setSelecionarSolicitante(true)}
                  >
                    <PlusIcon /> Nova solicitação
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <div className="min-w-[760px]">
                    <TabelaDeDados
                      dados={solicitacoes}
                      colunas={colunas}
                      obterChave={(solicitacao) => solicitacao.uuid}
                      atualizando={isFetching}
                    />
                  </div>
                </div>
                <Paginacao
                  paginaAtual={pagina}
                  totalRegistros={total}
                  registrosPorPagina={registrosPorPagina}
                  onMudarPagina={setPagina}
                  onMudarRegistrosPorPagina={(quantidade) => {
                    setRegistrosPorPagina(quantidade);
                    setPagina(1);
                  }}
                />
              </>
            ))}
        </CardContent>
      </Card>
      {selecionarSolicitante && ehGestorDre && (
        <SelecionarSolicitanteComNavegacao onFechar={() => setSelecionarSolicitante(false)} />
      )}
      {ehUe && solicitacaoParaEnviar && (
        <EnviarSolicitacaoDreModal
          key={solicitacaoParaEnviar.uuid}
          uuid={solicitacaoParaEnviar.uuid}
          onFechar={() => setSolicitacaoParaEnviar(null)}
        />
      )}
      {ehGestorDre && solicitacaoParaEnviar && (
        <EnviarSolicitacaoGmeSmeListaModal
          key={solicitacaoParaEnviar.uuid}
          uuid={solicitacaoParaEnviar.uuid}
          onFechar={() => setSolicitacaoParaEnviar(null)}
        />
      )}
    </div>
  );
}

function SelecionarSolicitanteComNavegacao({ onFechar }: Readonly<{ onFechar: () => void }>) {
  const router = useRouter();
  return (
    <SelecionarSolicitanteModal
      onFechar={onFechar}
      onContinuar={(tipo) => router.push(`${ROTA_CADASTRO}/${tipo}`)}
    />
  );
}
