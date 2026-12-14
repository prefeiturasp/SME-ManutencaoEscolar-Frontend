"use client";

import { useEditarSolicitacaoManutencao } from "@/features/solicitacao_manutencao/hooks/useEditarSolicitacaoManutencao";
import { EnviarSolicitacaoListaModal } from "./EnviarSolicitacaoListaModal";

export function EnviarSolicitacaoDreModal({
  uuid,
  onFechar,
}: Readonly<{ uuid: string; onFechar: () => void }>) {
  const { mutateAsync, isPending } = useEditarSolicitacaoManutencao();
  return (
    <EnviarSolicitacaoListaModal
      uuid={uuid}
      onFechar={onFechar}
      destino="dre"
      processando={isPending}
      enviarSolicitacao={mutateAsync}
    />
  );
}
