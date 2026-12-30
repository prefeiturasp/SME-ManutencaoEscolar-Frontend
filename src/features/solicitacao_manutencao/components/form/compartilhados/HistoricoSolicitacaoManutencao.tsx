"use client";

import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useHistoricoSolicitacaoManutencao } from "@/features/solicitacao_manutencao/hooks/useHistoricoSolicitacaoManutencao";
import { useOpcoesSolicitacaoManutencao } from "@/features/solicitacao_manutencao/hooks/useOpcoesSolicitacaoManutencao";
import type { HistoricoSituacaoSolicitacao } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { format, isValid, parseISO } from "date-fns";
import { useState } from "react";

export function BotaoHistoricoSolicitacao({ uuid }: Readonly<{ uuid: string }>) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button type="button" variant="outline" size="big-lg" onClick={() => setAberto(true)}>
        Histórico da solicitação
      </Button>
      <HistoricoSolicitacaoManutencao uuid={uuid} aberto={aberto} onAbertoChange={setAberto} />
    </>
  );
}

function Campo({
  rotulo,
  children,
  className,
}: Readonly<{ rotulo: string; children: React.ReactNode; className?: string }>) {
  return (
    <div className={className}>
      <p className="font-bold">{rotulo}</p>
      <div>{children}</div>
    </div>
  );
}

function obterRotulo(valor: string, opcoes: readonly { value: string; label: string }[]) {
  return opcoes.find((opcao) => opcao.value === valor)?.label ?? (valor || "—");
}

function formatarUsuario(registro: HistoricoSituacaoSolicitacao) {
  if (!registro.nome) return "—";
  return registro.registro_funcional
    ? `${registro.nome} - ${registro.registro_funcional}`
    : registro.nome;
}

function CardHistorico({
  registro,
  situacoes,
  fases,
}: Readonly<{
  registro: HistoricoSituacaoSolicitacao;
  situacoes: { value: string; label: string }[];
  fases: { value: string; label: string }[];
}>) {
  const data = parseISO(registro.data_hora);
  return (
    <li className="space-y-3 rounded-md border border-gray-light p-4 text-sm text-gray">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_1fr_1.4fr]">
        <Campo rotulo="Ação:">
          {obterRotulo(registro.situacao, situacoes)}
          <span className="block text-xs">Fase: {obterRotulo(registro.fase, fases)}</span>
        </Campo>
        <Campo rotulo="Data e hora:">
          {isValid(data) ? (
            <>
              {format(data, "dd/MM/yyyy")}
              <span className="block">{format(data, "HH:mm")}h</span>
            </>
          ) : (
            "—"
          )}
        </Campo>
        <Campo rotulo="Usuário:">{formatarUsuario(registro)}</Campo>
      </div>
      {registro.observacoes && <Campo rotulo="Justificativa:">{registro.observacoes}</Campo>}
    </li>
  );
}

function ConteudoHistorico({ uuid }: Readonly<{ uuid: string }>) {
  const historico = useHistoricoSolicitacaoManutencao(uuid);
  const situacoes = useOpcoesSolicitacaoManutencao("situacoes");
  const fases = useOpcoesSolicitacaoManutencao("fases");
  const opcoesSituacao = Object.values(situacoes.data ?? {}).flat();

  if (historico.isPending) {
    return <LoadingGlobal local exibir titulo="Carregando o histórico..." />;
  }
  if (historico.isError) {
    return (
      <div role="alert" className="space-y-3 text-sm text-gray">
        <p>Não foi possível carregar o histórico da solicitação.</p>
        <Button type="button" variant="outline" onClick={() => void historico.refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }
  if (historico.data.length === 0) {
    return <p className="text-sm text-gray">Esta solicitação ainda não possui histórico.</p>;
  }
  return (
    <ul className="space-y-3 overflow-y-auto">
      {historico.data.map((registro) => (
        <CardHistorico
          key={registro.uuid}
          registro={registro}
          situacoes={opcoesSituacao}
          fases={fases.data ?? []}
        />
      ))}
    </ul>
  );
}

export function HistoricoSolicitacaoManutencao({
  uuid,
  aberto,
  onAbertoChange,
}: Readonly<{ uuid: string; aberto: boolean; onAbertoChange: (aberto: boolean) => void }>) {
  return (
    <Sheet open={aberto} onOpenChange={onAbertoChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Histórico da solicitação</SheetTitle>
          <SheetDescription>
            Confira o histórico de movimentações desta solicitação, incluindo aprovações,
            reprovações e solicitações de revisão.
          </SheetDescription>
        </SheetHeader>
        <ConteudoHistorico uuid={uuid} />
        <SheetFooter>
          <SheetClose asChild>
            <Button type="button" variant="default" size="big-md">
              Fechar
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
