"use client";

import { ConfirmDialog } from "@/components/ui/confirmaDialogo";
import { Label } from "@/components/ui/label";
import { useId, useState } from "react";

export function ReenviarSolicitacaoModal({
  onFechar,
  onConfirmar,
  processando,
  destino = "GME/SME",
}: Readonly<{
  onFechar: () => void;
  onConfirmar: (devolutiva: string) => void;
  processando: boolean;
  destino?: "DRE" | "GME/SME";
}>) {
  const id = useId();
  const [devolutiva, setDevolutiva] = useState("");

  return (
    <ConfirmDialog
      open
      size="md"
      title="Reenviar solicitação"
      confirmLabel="Reenviar solicitação"
      cancelLabel="Voltar e revisar"
      confirmDisabled={!devolutiva.trim() || processando}
      loading={processando}
      loadingLabel="Reenviando..."
      closeOnConfirm={false}
      onOpenChange={(aberto) => {
        if (!aberto && !processando) onFechar();
      }}
      onConfirm={() => {
        const texto = devolutiva.trim();
        if (texto && !processando) onConfirmar(texto);
      }}
      description={
        <>
          <p>
            Antes de reenviar a solicitação à {destino}, descreva as alterações realizadas ou
            justifique por que não foi necessário alterar as informações.
          </p>
          <div className="mt-4 space-y-1">
            <Label htmlFor={id} className="text-sm font-semibold">
              Devolutiva da revisão*
            </Label>
            <textarea
              id={id}
              value={devolutiva}
              onChange={(event) => setDevolutiva(event.target.value)}
              disabled={processando}
              placeholder="Descreva o resultado da revisão da solicitação..."
              className="h-24 w-full resize-none rounded-lg border border-input bg-white p-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </div>
        </>
      }
    />
  );
}
