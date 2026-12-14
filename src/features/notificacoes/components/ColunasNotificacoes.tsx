import type { ColunaTabela } from "@/components/shared/TabelaDeDados/types/TabelaDeDados.type";
import type { Opcao } from "@/components/types/opcao.types";
import { CheckCircle2, XCircle } from "lucide-react";
import Link from "next/link";
import type { NotificacaoResumo } from "../types/notificacoes.types";

export const ROTA_NOTIFICACOES = "/notificacoes";

export function rotaDetalheNotificacao(uuid: string) {
  return `${ROTA_NOTIFICACOES}/detalhes/${uuid}`;
}

function obterRotulo(valor: string, opcoes: readonly Opcao[]) {
  return opcoes.find((opcao) => opcao.value === valor)?.label ?? (valor || "—");
}

type OpcoesColunas = {
  tipos: Opcao[];
  categorias: Opcao[];
  situacoes: Opcao[];
  selecionadas?: ReadonlySet<string>;
  todasSelecionadas?: boolean;
  algumaSelecionada?: boolean;
  onAlternar?: (uuid: string) => void;
  onAlternarTodas?: () => void;
};

export function criarColunasNotificacoes(opcoes: OpcoesColunas): ColunaTabela<NotificacaoResumo>[] {
  const colunaSelecao: ColunaTabela<NotificacaoResumo>[] = opcoes.onAlternar
    ? [
        {
          id: "selecao",
          cabecalho: (
            <input
              type="checkbox"
              aria-label="Selecionar todas as notificações"
              checked={Boolean(opcoes.todasSelecionadas)}
              ref={(elemento) => {
                if (elemento)
                  elemento.indeterminate = !opcoes.todasSelecionadas && !!opcoes.algumaSelecionada;
              }}
              onChange={() => opcoes.onAlternarTodas?.()}
              className="size-4 accent-primary"
            />
          ),
          classNameCabecalho: "w-px",
          renderizar: (notificacao) => (
            <label className="-m-2 flex cursor-pointer items-center p-2">
              <input
                type="checkbox"
                aria-label={`Selecionar notificação ${notificacao.codigo}`}
                checked={opcoes.selecionadas?.has(notificacao.uuid) ?? false}
                onChange={() => opcoes.onAlternar?.(notificacao.uuid)}
                className="size-4 accent-primary"
              />
            </label>
          ),
        },
      ]
    : [];
  return [
    ...colunaSelecao,
    {
      id: "codigo",
      titulo: "Código",
      classNameCabecalho: "w-[12%] border-l text-left font-bold text-gray",
      classNameCelula: "border-l",
      renderizar: (notificacao) => notificacao.codigo,
    },
    {
      id: "tipo",
      titulo: "Tipo",
      classNameCabecalho: "w-[18%] border-l text-left font-bold text-gray",
      classNameCelula: "border-l",
      renderizar: (notificacao) => obterRotulo(notificacao.tipo, opcoes.tipos),
    },
    {
      id: "categoria",
      titulo: "Categoria",
      classNameCabecalho: "w-[12%] border-l text-left font-bold text-gray",
      classNameCelula: "border-l",
      renderizar: (notificacao) => obterRotulo(notificacao.categoria, opcoes.categorias),
    },
    {
      id: "titulo",
      titulo: "Título",
      classNameCabecalho: "border-l text-left font-bold text-gray",
      classNameCelula: "border-l",
      renderizar: (notificacao) => (
        <Link href={rotaDetalheNotificacao(notificacao.uuid)} className="hover:underline">
          {notificacao.titulo}
        </Link>
      ),
    },
    {
      id: "situacao",
      titulo: "Situação",
      classNameCabecalho: "w-[14%] border-l text-left font-bold text-gray",
      classNameCelula: "border-l",
      renderizar: (notificacao) => {
        const lida = notificacao.situacao === "lida";
        const Icone = lida ? CheckCircle2 : XCircle;
        return (
          <span className="flex items-center gap-2">
            <Icone
              aria-hidden="true"
              data-testid={lida ? "icone-lida" : "icone-nao-lida"}
              className={lida ? "size-4 text-green-600" : "size-4 text-red-600"}
            />
            {obterRotulo(notificacao.situacao, opcoes.situacoes)}
          </span>
        );
      },
    },
  ];
}
