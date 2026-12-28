"use client";

import { useOpcoesSolicitacaoManutencao } from "@/features/solicitacao_manutencao/hooks/useOpcoesSolicitacaoManutencao";
import type { DadosSolicitacaoManutencaoProps } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { useId } from "react";

import { FormError } from "@/components/form/FormError";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function DadosSolicitacaoManutencao({
  somenteLeitura = false,
  valor,
  onChange,
  onBlur,
  erro,
  className,
  situacao,
  exibirServidorResponsavel,
  servidoresResponsaveis = [],
  servidorResponsavel,
  nomeServidorResponsavel,
  onServidorResponsavelChange,
}: DadosSolicitacaoManutencaoProps) {
  const id = useId();
  const {
    data: opcoes = [],
    isPending,
    isError,
    refetch,
  } = useOpcoesSolicitacaoManutencao("tipos-atendimento");
  let descricao = "Selecione o tipo de atendimento da sua solicitação.";
  if (somenteLeitura) descricao = "Tipo de atendimento da solicitação.";
  if (exibirServidorResponsavel && somenteLeitura) {
    descricao = "Tipo de atendimento e servidor responsável pela solicitação.";
  } else if (exibirServidorResponsavel) {
    descricao =
      "Selecione o tipo de atendimento e o servidor responsável pela solicitação dentro da unidade educacional. Esta é uma etapa obrigatória.";
  }

  return (
    <Card className={className}>
      <section aria-labelledby={`${id}-titulo`} className="space-y-4 p-2 text-gray">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={`${id}-titulo`} className="text-lg font-semibold">
              Dados da solicitação
            </h2>
            {situacao && <SituacaoSolicitacao valor={situacao} />}
          </div>
          <p id={`${id}-descricao`} className="text-sm">
            {descricao}
          </p>
        </div>

        <div className={exibirServidorResponsavel ? "grid gap-4 sm:grid-cols-2" : ""}>
          <div
            className={`w-full space-y-1 has-[:disabled]:cursor-not-allowed ${exibirServidorResponsavel ? "" : "sm:max-w-96"}`}
          >
            <Label htmlFor={id} className="text-sm font-semibold">
              Tipo de atendimento
            </Label>
            <Select
              name="tipo_atendimento"
              required
              disabled={somenteLeitura || isPending || isError || opcoes.length === 0}
              value={valor}
              onOpenChange={(aberto) => {
                if (!aberto) onBlur?.();
              }}
              onValueChange={(value) => onChange?.(value)}
            >
              <SelectTrigger
                id={id}
                className="w-full cursor-pointer"
                onBlur={onBlur}
                aria-invalid={Boolean(erro)}
                aria-describedby={erro ? `${id}-descricao ${id}-erro` : `${id}-descricao`}
              >
                <SelectValue placeholder={isPending ? "Carregando..." : "Selecione"} />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {opcoes.map((opcao) => (
                  <SelectItem key={opcao.value} value={opcao.value}>
                    {opcao.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isError && (
              <div role="alert">
                <FormError message="Não foi possível carregar os tipos de atendimento." />
                <button type="button" onClick={() => void refetch()}>
                  Tentar novamente
                </button>
              </div>
            )}
            {!isPending && !isError && opcoes.length === 0 && (
              <FormError message="Nenhum tipo de atendimento disponível." />
            )}
            {erro && (
              <div id={`${id}-erro`}>
                <FormError message={erro} />
              </div>
            )}
          </div>
          {exibirServidorResponsavel && (
            <div className="w-full space-y-1 has-[:disabled]:cursor-not-allowed">
              <Label htmlFor={`${id}-servidor`} className="text-sm font-semibold">
                Servidor responsável pelo cadastro
              </Label>
              {somenteLeitura ? (
                <Input id={`${id}-servidor`} value={nomeServidorResponsavel ?? ""} disabled />
              ) : (
                <Select
                  disabled={somenteLeitura || servidoresResponsaveis.length === 0}
                  value={servidorResponsavel}
                  onValueChange={onServidorResponsavelChange}
                >
                  <SelectTrigger id={`${id}-servidor`} className="w-full">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent position="popper" align="start">
                    {servidoresResponsaveis.map((servidor) => (
                      <SelectItem key={servidor.value} value={servidor.value}>
                        {servidor.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}
        </div>
      </section>
    </Card>
  );
}

function SituacaoSolicitacao({ valor }: Readonly<{ valor: string }>) {
  const { data } = useOpcoesSolicitacaoManutencao("situacoes");
  const rotulo = Object.values(data ?? {})
    .flat()
    .find((opcao) => opcao.value === valor)?.label;
  const rotulosPadrao: Record<string, string> = {
    aguardando_analise_dre: "Aguardando análise da DRE",
    aguardando_analise_gme_sme: "Aguardando análise GME/SME",
    nao_enviado_dre: "Não enviada para a DRE",
    reprovada_dre: "Reprovada (DRE)",
    necessidade_revisao_dre: "Necessidade de revisão (DRE)",
    necessidade_revisao_ue: "Necessidade de revisão (UE)",
  };
  return (
    <span
      className={`rounded-md px-2 py-1 text-xs font-medium text-white ${valor === "reprovada_dre" ? "bg-trash-color" : "bg-secondary"}`}
    >
      {rotulo ?? rotulosPadrao[valor] ?? valor}
    </span>
  );
}
