"use client";

import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";

export function JustificativaRevisaoModal({
  aberto,
  onOpenChange,
  justificativa,
  titulo = "Necessidade de revisão",
  descricao = "Confira a justificativa registrada pela Diretoria Regional de Educação.",
}: Readonly<{
  aberto: boolean;
  onOpenChange: (aberto: boolean) => void;
  justificativa?: string | null;
  titulo?: string;
  descricao?: string;
}>) {
  return (
    <Dialog.Root open={aberto} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-70 bg-black/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-70 max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg bg-white p-6 font-normal text-gray shadow-lg">
          <Dialog.Title className="pr-8 text-lg font-semibold">{titulo}</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm">{descricao}</Dialog.Description>
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Fechar"
              className="absolute right-5 top-5 cursor-pointer rounded p-1 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <X className="size-5" />
            </button>
          </Dialog.Close>
          <div className="mt-6 space-y-1 text-sm">
            <p className="font-semibold">Justificativa</p>
            <p className="min-h-48 whitespace-pre-wrap rounded-md border border-input bg-muted p-2">
              {justificativa?.trim() || "Justificativa indisponível."}
            </p>
          </div>
          <div className="mt-6 flex justify-end">
            <Dialog.Close asChild>
              <Button type="button">Fechar</Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
