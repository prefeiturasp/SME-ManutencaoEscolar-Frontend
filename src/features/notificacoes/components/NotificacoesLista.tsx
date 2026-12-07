"use client";

import { Paginacao } from "@/components/navigation/paginacao/Paginacao";
import { ListaVazio } from "@/components/shared/ListaVazia/ListaVazia";
import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { TabelaDeDados } from "@/components/shared/TabelaDeDados/TabelaDeDados";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toastErro, toastSucesso } from "@/components/ui/toast-custom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  useMarcarNotificacoesComoLidas,
  useNotificacoes,
  useOpcoesNotificacoes,
} from "../hooks/useNotificacoes";
import type { NotificacaoFiltrosValues } from "../types/notificacoes.types";
import { criarColunasNotificacoes, rotaDetalheNotificacao } from "./ColunasNotificacoes";
import { ExcluirNotificacoesModal } from "./ExcluirNotificacoesModal";
import { NotificacoesFiltros } from "./NotificacoesFiltros";

const FILTROS_INICIAIS: NotificacaoFiltrosValues = {
  codigo: "",
  tipo: "",
  categoria: "",
  titulo: "",
  situacao: "",
};

export function NotificacoesLista() {
  const router = useRouter();
  const opcoes = useOpcoesNotificacoes();
  const marcarComoLidas = useMarcarNotificacoesComoLidas();
  const [selecionadas, setSelecionadas] = useState<ReadonlySet<string>>(new Set());
  const [filtros, setFiltros] = useState(FILTROS_INICIAIS);
  const [aplicados, setAplicados] = useState(FILTROS_INICIAIS);
  const [pagina, setPagina] = useState(1);
  const [registrosPorPagina, setRegistrosPorPagina] = useState(10);
  const { data, isLoading, isFetching, isError } = useNotificacoes({
    codigo: aplicados.codigo || undefined,
    tipo: aplicados.tipo || undefined,
    categoria: aplicados.categoria || undefined,
    titulo: aplicados.titulo || undefined,
    situacao: aplicados.situacao || undefined,
    page: pagina,
    page_size: registrosPorPagina,
  });
  const notificacoes = data?.results ?? [];
  const total = data?.count ?? 0;
  const todasSelecionadas =
    notificacoes.length > 0 && notificacoes.every((item) => selecionadas.has(item.uuid));
  const colunas = criarColunasNotificacoes({
    tipos: opcoes.data?.tipos ?? [],
    categorias: opcoes.data?.categorias ?? [],
    situacoes: opcoes.data?.situacoes ?? [],
    selecionadas,
    todasSelecionadas,
    algumaSelecionada: selecionadas.size > 0,
    onAlternar: alternar,
    onAlternarTodas: alternarTodas,
  });
  const possuiFiltros = Object.values(aplicados).some((valor) => valor.length > 0);

  function alternar(uuid: string) {
    setSelecionadas((atuais) => {
      const proximas = new Set(atuais);
      if (!proximas.delete(uuid)) proximas.add(uuid);
      return proximas;
    });
  }

  function alternarTodas() {
    setSelecionadas(todasSelecionadas ? new Set() : new Set(notificacoes.map((item) => item.uuid)));
  }

  function mudarPagina(novaPagina: number) {
    setSelecionadas(new Set());
    setPagina(novaPagina);
  }

  async function marcarSelecionadasComoLidas() {
    try {
      await marcarComoLidas.mutateAsync([...selecionadas]);
    } catch {
      toastErro({
        titulo: "Erro",
        descricao: "Não conseguimos marcar as notificações como lidas. Tente novamente.",
      });
      return;
    }
    toastSucesso({ titulo: "Sucesso!", descricao: "As notificações foram marcadas como lidas." });
    setSelecionadas(new Set());
  }

  function buscar() {
    const normalizados = {
      ...filtros,
      codigo: filtros.codigo.trim(),
      titulo: filtros.titulo.trim(),
    };
    setFiltros(normalizados);
    setAplicados(normalizados);
    mudarPagina(1);
  }

  function limpar() {
    setFiltros(FILTROS_INICIAIS);
    setAplicados(FILTROS_INICIAIS);
    mudarPagina(1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold text-gray">Notificações</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="big-xxs">
            <Link href="/">Voltar</Link>
          </Button>
          <ExcluirNotificacoesModal
            uuids={[...selecionadas]}
            onExcluido={() => setSelecionadas(new Set())}
          />
          <Button
            type="button"
            variant="outline"
            size="big-lg"
            disabled={selecionadas.size === 0 || marcarComoLidas.isPending}
            onClick={() => void marcarSelecionadasComoLidas()}
          >
            Marcar como lida
          </Button>
        </div>
      </div>
      <Card className="gap-4 p-6">
        <NotificacoesFiltros
          values={filtros}
          onChange={(campo, valor) => setFiltros((atuais) => ({ ...atuais, [campo]: valor }))}
          onSearch={buscar}
          onClear={limpar}
        />
        <CardHeader className="p-0">
          <CardTitle className="text-xl font-bold text-gray">Notificações recebidas</CardTitle>
          <CardDescription>Estas são as notificações recebidas por você.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <LoadingGlobal local exibir={isLoading} titulo="Carregando as notificações..." />
          {!isLoading && isError && (
            <p role="alert" className="my-4 text-center text-sm text-gray">
              Não foi possível carregar as notificações.
            </p>
          )}
          {!isLoading &&
            !isError &&
            (total === 0 ? (
              <ListaVazio
                titulo={
                  possuiFiltros
                    ? "Não encontramos dados para esta busca"
                    : "Você não possui notificações"
                }
                descricao={
                  possuiFiltros
                    ? "Experimente remover alguns filtros ou selecionar outros critérios de busca."
                    : "As novas notificações aparecerão aqui."
                }
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <div className="min-w-[760px]">
                    <TabelaDeDados
                      dados={notificacoes}
                      colunas={colunas}
                      obterChave={(notificacao) => notificacao.uuid}
                      atualizando={isFetching}
                      aoClicarLinha={(notificacao) =>
                        router.push(rotaDetalheNotificacao(notificacao.uuid))
                      }
                    />
                  </div>
                </div>
                <Paginacao
                  paginaAtual={pagina}
                  totalRegistros={total}
                  registrosPorPagina={registrosPorPagina}
                  onMudarPagina={mudarPagina}
                  onMudarRegistrosPorPagina={(quantidade) => {
                    setRegistrosPorPagina(quantidade);
                    mudarPagina(1);
                  }}
                />
              </>
            ))}
        </CardContent>
      </Card>
    </div>
  );
}
