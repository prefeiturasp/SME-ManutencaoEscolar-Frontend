"use client";

import { useEditarSolicitacaoDre } from "@/features/solicitacao_manutencao/hooks/useEditarSolicitacaoDre";
import { EnviarSolicitacaoListaModal } from "./EnviarSolicitacaoListaModal";

export function EnviarSolicitacaoGmeSmeListaModal({
  uuid,
  onFechar,
}: Readonly<{ uuid: string; onFechar: () => void }>) {
  const { mutateAsync, isPending } = useEditarSolicitacaoDre();
  return (
    <EnviarSolicitacaoListaModal
      uuid={uuid}
      onFechar={onFechar}
      destino="gmeSme"
      processando={isPending}
      enviarSolicitacao={mutateAsync}
    />
  );
}
