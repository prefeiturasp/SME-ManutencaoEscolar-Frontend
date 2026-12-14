import type { ColunaTabela } from "@/components/shared/TabelaDeDados/types/TabelaDeDados.type";
import { DetalhesSolicitacaoIcon } from "@/components/icons/DetalhesSolicitacaoIcon";
import type { Opcao } from "@/components/types/opcao.types";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { SolicitacaoManutencaoResumo } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { podeAnalisarSolicitacaoDre } from "@/features/solicitacao_manutencao/utils/podeAnalisarSolicitacaoDre";
import { podeEditarSolicitacao } from "@/features/solicitacao_manutencao/utils/podeEditarSolicitacao";
import { format, isValid, parseISO } from "date-fns";
import { Pencil, Search, Send } from "lucide-react";
import Link from "next/link";

function obterRotulo(valor: string, opcoes: readonly { value: string; label: string }[]) {
  return opcoes.find((opcao) => opcao.value === valor)?.label ?? (valor || "—");
}

function formatarDataEnvio(valor: string | null) {
  if (!valor) return "—";
  const data = parseISO(valor);
  return isValid(data) ? format(data, "dd/MM/yyyy") : "—";
}

function renderizarAcoesSme(solicitacao: SolicitacaoManutencaoResumo) {
  const podeAnalisar = solicitacao.situacao === "aguardando_analise_gme_sme";
  const rotulo = `Analisar solicitação ${solicitacao.codigo}`;
  const visualizar = `/solicitacao_manutencao/visualizar/${solicitacao.uuid}`;
  return (
    <div className="flex w-max gap-2">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button asChild variant="outline" size="icon">
            <Link href={visualizar} aria-label={`Detalhes da solicitação ${solicitacao.codigo}`}>
              <Search className="size-4" />
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Detalhes da solicitação</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">
            {podeAnalisar ? (
              <Button asChild variant="outline" size="icon">
                <Link
                  href={`/solicitacao_manutencao/analisar/${solicitacao.uuid}`}
                  aria-label={rotulo}
                >
                  <DetalhesSolicitacaoIcon aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled
                aria-label={rotulo}
                className="disabled:pointer-events-auto disabled:cursor-not-allowed"
              >
                <DetalhesSolicitacaoIcon aria-hidden="true" className="size-4" />
              </Button>
            )}
          </span>
        </TooltipTrigger>
        <TooltipContent>Analisar solicitação</TooltipContent>
      </Tooltip>
    </div>
  );
}

export function criarColunasSolicitacaoManutencao(opcoes: {
  fases: Opcao[];
  situacoes: Opcao[];
  tipos: Opcao[];
  ehGestorDre?: boolean;
  ehGestorSme?: boolean;
  onEnviar?: (solicitacao: SolicitacaoManutencaoResumo) => void;
}): ColunaTabela<SolicitacaoManutencaoResumo>[] {
  const rotuloEnviar = opcoes.ehGestorDre ? "Enviar para GME/SME" : "Enviar para DRE";
  const colunaSolicitante: ColunaTabela<SolicitacaoManutencaoResumo>[] =
    opcoes.ehGestorSme || opcoes.ehGestorDre
      ? [
          {
            id: "solicitante",
            titulo: "Solicitante",
            classNameCabecalho: "w-[10%] border-l text-left font-bold text-gray",
            classNameCelula: "border-l",
            renderizar: (solicitacao) => solicitacao.solicitante || "—",
          },
        ]
      : [];
  return [
    {
      id: "codigo",
      titulo: "Código da solicitação",
      classNameCabecalho: "w-[15%] text-left font-bold text-gray",
      renderizar: (solicitacao) => String(solicitacao.codigo),
    },
    {
      id: "tipo_atendimento",
      titulo: "Tipo de atendimento",
      classNameCabecalho: "w-[15%] border-l text-left font-bold text-gray",
      classNameCelula: "border-l",
      renderizar: (solicitacao) => obterRotulo(solicitacao.tipo_atendimento, opcoes.tipos),
    },
    ...colunaSolicitante,
    {
      id: "data_envio",
      titulo: "Data de envio",
      classNameCabecalho: "w-[15%] border-l text-left font-bold text-gray",
      classNameCelula: "border-l",
      renderizar: (solicitacao) => formatarDataEnvio(solicitacao.data_envio),
    },
    {
      id: "fase",
      titulo: "Fase",
      classNameCabecalho: "w-[15%] border-l text-left font-bold text-gray",
      classNameCelula: "border-l",
      renderizar: (solicitacao) => obterRotulo(solicitacao.fase, opcoes.fases),
    },
    {
      id: "situacao",
      titulo: "Situação",
      classNameCabecalho: "border-l text-left font-bold text-gray",
      classNameCelula: "border-l",
      renderizar: (solicitacao) => obterRotulo(solicitacao.situacao, opcoes.situacoes),
    },
    {
      id: "acoes",
      tituloAcessivel: "Ações",
      classNameCabecalho: "w-px border-l whitespace-nowrap",
      classNameCelula: "w-px border-l whitespace-nowrap",
      renderizar: (solicitacao) => {
        if (opcoes.ehGestorSme) return renderizarAcoesSme(solicitacao);
        const podeAnalisar = opcoes.ehGestorDre && podeAnalisarSolicitacaoDre(solicitacao);
        const rotaEdicao = opcoes.ehGestorDre ? "editar-dre" : "editar";
        const podeEditar = podeEditarSolicitacao(solicitacao, opcoes.ehGestorDre ? "DRE" : "UE");
        return (
          <div className="flex w-max gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="outline" size="icon">
                  <Link
                    href={`/solicitacao_manutencao/visualizar/${solicitacao.uuid}`}
                    aria-label={`Detalhes da solicitação ${solicitacao.codigo}`}
                  >
                    <Search className="size-4" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Detalhes da solicitação</TooltipContent>
            </Tooltip>
            {podeEditar && podeAnalisar && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button asChild variant="outline" size="icon">
                    <Link
                      href={`/solicitacao_manutencao/${solicitacao.uuid}/editar-dre`}
                      aria-label={`Editar solicitação ${solicitacao.codigo}`}
                    >
                      <Pencil className="size-4" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Editar solicitação</TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                {podeEditar || podeAnalisar ? (
                  <Button asChild variant="outline" size="icon">
                    <Link
                      href={
                        podeAnalisar
                          ? `/solicitacao_manutencao/analisar/${solicitacao.uuid}`
                          : `/solicitacao_manutencao/${solicitacao.uuid}/${rotaEdicao}`
                      }
                      aria-label={`${podeAnalisar ? "Analisar" : "Editar"} solicitação ${solicitacao.codigo}`}
                    >
                      {podeAnalisar ? (
                        <DetalhesSolicitacaoIcon aria-hidden="true" className="size-4" />
                      ) : (
                        <Pencil className="size-4" />
                      )}
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled
                    aria-label={`Editar solicitação ${solicitacao.codigo}`}
                    className="disabled:pointer-events-auto disabled:cursor-not-allowed"
                  >
                    <Pencil className="size-4" />
                  </Button>
                )}
              </TooltipTrigger>
              <TooltipContent>
                {podeAnalisar ? "Analisar solicitação" : "Editar solicitação"}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`${rotuloEnviar} ${solicitacao.codigo}`}
                    disabled={
                      !opcoes.onEnviar ||
                      solicitacao.situacao !==
                        (opcoes.ehGestorDre ? "nao_enviado_gme_sme" : "nao_enviado_dre")
                    }
                    onClick={() => opcoes.onEnviar?.(solicitacao)}
                    className="disabled:pointer-events-auto disabled:cursor-not-allowed"
                  >
                    <Send className="size-4" />
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>{rotuloEnviar}</TooltipContent>
            </Tooltip>
          </div>
        );
      },
    },
  ];
}
