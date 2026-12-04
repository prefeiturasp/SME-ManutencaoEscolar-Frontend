"use client";

import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useNotificacao, useOpcoesNotificacoes } from "../hooks/useNotificacoes";
import { ROTA_NOTIFICACOES } from "./ColunasNotificacoes";
import { ExcluirNotificacoesModal } from "./ExcluirNotificacoesModal";

function Campo({ rotulo, children }: Readonly<{ rotulo: string; children: React.ReactNode }>) {
  return (
    <div className="rounded-lg bg-white p-4">
      <p className="text-sm font-bold text-gray">{rotulo}</p>
      <div className="mt-1 text-sm text-gray">{children}</div>
    </div>
  );
}

const PALAVRA_LINK = /\b(aqui)\b/i;

function MensagemNotificacao({
  mensagem,
  solicitacaoUuid,
}: Readonly<{ mensagem: string; solicitacaoUuid?: string | null }>) {
  const partes = PALAVRA_LINK.exec(mensagem);
  if (!solicitacaoUuid || !partes) return <p>{mensagem}</p>;
  const inicio = partes.index;
  const fim = inicio + partes[0].length;
  return (
    <p>
      {mensagem.slice(0, inicio)}
      <Link
        href={`/solicitacao_manutencao/visualizar/${solicitacaoUuid}`}
        className="font-bold text-orange-500 underline"
      >
        {partes[0]}
      </Link>
      {mensagem.slice(fim)}
    </p>
  );
}

export function DetalheNotificacaoPage({ uuid }: Readonly<{ uuid: string }>) {
  const router = useRouter();
  const { data, isPending, isError, refetch } = useNotificacao(uuid);
  const opcoes = useOpcoesNotificacoes();
  const tipo = opcoes.data?.tipos.find((opcao) => opcao.value === data?.tipo)?.label ?? data?.tipo;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold text-gray">Notificações</h1>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="big-xxs">
            <Link href={ROTA_NOTIFICACOES}>Voltar</Link>
          </Button>
          {data && !isError && (
            <ExcluirNotificacoesModal
              uuids={[uuid]}
              onExcluido={() => router.replace(ROTA_NOTIFICACOES)}
            />
          )}
        </div>
      </div>
      <LoadingGlobal local exibir={isPending} titulo="Carregando a notificação..." />
      {isError && (
        <div role="alert" className="space-y-3">
          <p>Não foi possível carregar a notificação.</p>
          <Button type="button" variant="outline" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
      {data && !isError && (
        <Card className="p-6">
          <CardContent className="space-y-4 rounded-lg bg-white-smoke p-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[auto_auto_1fr]">
              <Campo rotulo="Código">
                <span className="text-xl font-bold">{data.codigo}</span>
              </Campo>
              <Campo rotulo="Tipo">{tipo}</Campo>
              <Campo rotulo="Título">{data.titulo}</Campo>
            </div>
            <div className="text-sm text-gray">
              <p className="font-bold">Mensagem:</p>
              <MensagemNotificacao
                mensagem={data.mensagem}
                solicitacaoUuid={data.solicitacao_manutencao_uuid}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
