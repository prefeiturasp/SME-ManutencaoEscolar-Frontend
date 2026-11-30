"use client";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirmaDialogo";
import { toastErro, toastSucesso } from "@/components/ui/toast-custom";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useExcluirNotificacoes } from "../hooks/useNotificacoes";

type ExcluirNotificacoesModalProps = Readonly<{
  uuids: string[];
  onExcluido: () => void;
}>;

export function ExcluirNotificacoesModal({ uuids, onExcluido }: ExcluirNotificacoesModalProps) {
  const [aberto, setAberto] = useState(false);
  const { mutateAsync, isPending } = useExcluirNotificacoes();
  const varias = uuids.length > 1;

  async function confirmar() {
    try {
      await mutateAsync(uuids);
    } catch {
      toastErro({
        titulo: "Erro",
        descricao: "Não conseguimos excluir as notificações. Por favor, tente novamente.",
      });
      return;
    }
    setAberto(false);
    toastSucesso({
      titulo: "Sucesso!",
      descricao: varias ? "As notificações foram excluídas." : "A notificação foi excluída.",
    });
    onExcluido();
  }

  return (
    <>
      <Button
        type="button"
        variant="destructive"
        size="big-lg"
        disabled={uuids.length === 0}
        onClick={() => setAberto(true)}
        className="max-w-[157px] border border-[var(--trash-color)] text-[var(--trash-color)]"
      >
        <Trash2 className="text-current" />
        Excluir
      </Button>
      <ConfirmDialog
        open={aberto}
        loading={isPending}
        title={varias ? "Excluir notificações?" : "Excluir notificação?"}
        description="A ação não poderá ser desfeita. Tem certeza que deseja continuar?"
        confirmLabel={varias ? "Excluir notificações" : "Excluir notificação"}
        onConfirm={confirmar}
        onOpenChange={setAberto}
      />
    </>
  );
}
