"use client";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";

const fases = [
  { valor: "solicitacao", nome: "Solicitação" },
  { valor: "vistoria", nome: "Vistoria" },
  { valor: "execucao", nome: "Execução" },
  { valor: "encerramento", nome: "Encerramento" },
] as const;

export function FasesSolicitacaoManutencao({
  fase,
  faseSelecionada = fase,
  onSelecionar,
}: Readonly<{
  fase: string;
  faseSelecionada?: string;
  onSelecionar?: (fase: string) => void;
}>) {
  const indiceAtual = fases.findIndex((etapa) => etapa.valor === fase);
  return (
    <Card>
      <section aria-label="Fases da solicitação" className="space-y-3 p-2 text-gray">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Fases da solicitação</h2>
          <p className="text-sm">
            Selecione uma fase disponível para consultar ou editar suas informações.
          </p>
        </div>
        <ol className="flex flex-wrap gap-4">
          {fases.map((etapa, indice) => {
            const atual = etapa.valor === fase;
            const concluida = indiceAtual >= 0 && indice < indiceAtual;
            const selecionada = etapa.valor === faseSelecionada && (atual || concluida);
            const acessivel = atual || concluida;
            const disponivel = acessivel && Boolean(onSelecionar);
            let status = "Indisponível";
            if (concluida || selecionada) status = "Concluída";
            else if (atual) status = "Disponível";
            return (
              <li key={etapa.valor}>
                <button
                  type="button"
                  disabled={!disponivel}
                  aria-current={selecionada ? "step" : undefined}
                  onClick={() => onSelecionar?.(etapa.valor)}
                  className={cn(
                    "flex h-14 w-[196px] items-start gap-2 rounded-lg border p-2 text-left text-xs",
                    selecionada && "border-primary bg-primary/10 text-primary",
                    acessivel && !selecionada && "border-gray-light bg-white text-primary",
                    !acessivel && "border-gray-light text-gray-inactive",
                    disponivel && !selecionada && "hover:bg-primary/10",
                    disponivel ? "cursor-pointer" : "cursor-default",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border border-current text-[10px]",
                      selecionada && "bg-primary text-white",
                    )}
                  >
                    {concluida || selecionada ? (
                      <Check aria-hidden="true" className="size-3" />
                    ) : (
                      indice + 1
                    )}
                  </span>
                  <span className="flex-1 space-y-1">
                    <span className="block font-semibold">{etapa.nome}</span>
                    <span className="block text-[10px]">{status}</span>
                  </span>
                  {acessivel ? (
                    <ArrowRight aria-hidden="true" className="size-3.5 self-center" />
                  ) : (
                    <LockKeyhole aria-hidden="true" className="size-3.5 self-center" />
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </Card>
  );
}
