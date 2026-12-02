"use client";

import { ConfirmDialog } from "@/components/ui/confirmaDialogo";
import { Building2, School } from "lucide-react";
import { useState } from "react";

type TipoSolicitante = "ue" | "dre";

export function SelecionarSolicitanteModal({
  onFechar,
  onContinuar,
}: Readonly<{
  onFechar: () => void;
  onContinuar: (tipo: TipoSolicitante) => void;
}>) {
  const [selecionado, setSelecionado] = useState<TipoSolicitante>();

  return (
    <ConfirmDialog
      open
      size="sm"
      contentClassName="min-h-[312px] !max-w-[554px] rounded-lg p-6 sm:!max-w-[554px] [&_[data-slot=alert-dialog-header]]:gap-2"
      title="Solicitação de manutenção"
      confirmLabel="Continuar"
      confirmDisabled={!selecionado}
      onOpenChange={(aberto) => {
        if (!aberto) onFechar();
      }}
      onConfirm={() => {
        if (selecionado) onContinuar(selecionado);
      }}
      description={
        <>
          <p>Selecione o tipo de solicitante para a solicitação de manutenção</p>
          <div
            role="radiogroup"
            aria-label="Tipo de solicitante"
            className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            {(
              [
                { valor: "ue", titulo: "Unidade Educacional", Icone: School },
                { valor: "dre", titulo: "Diretoria Regional de Educação", Icone: Building2 },
              ] as const
            ).map(({ valor, titulo, Icone }) => (
              <label
                key={valor}
                className={`flex min-h-28 cursor-pointer flex-col items-start justify-center gap-3 rounded-lg border p-4 text-left has-[:focus-visible]:outline-2 ${selecionado === valor ? "border-[#F38D1C] font-semibold" : "border-input"}`}
              >
                <input
                  type="radio"
                  name="tipo-solicitante"
                  value={valor}
                  checked={selecionado === valor}
                  onChange={() => setSelecionado(valor)}
                  className="sr-only"
                />
                <span className="rounded-full bg-primary/10 p-2 text-primary">
                  <Icone className="size-5" aria-hidden="true" />
                </span>
                <span>{titulo}</span>
              </label>
            ))}
          </div>
        </>
      }
    />
  );
}
