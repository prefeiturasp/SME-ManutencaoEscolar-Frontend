"use client";

import { useExcluirSolicitacaoManutencao } from "@/features/solicitacao_manutencao/hooks/useExcluirSolicitacaoManutencao";
import { ExcluirEntidadeModal } from "@/utils/ExcluirEntidadeModal";

export function ExcluirSolicitacaoManutencaoModal({ uuid }: Readonly<{ uuid: string }>) {
  const { mutateAsync, isPending } = useExcluirSolicitacaoManutencao(uuid);
  return (
    <ExcluirEntidadeModal
      titulo="Excluir solicitação?"
      descricao="Todas as informações e imagens anexadas serão excluídas permanentemente. Essa ação não pode ser desfeita. Deseja continuar?"
      textoBotao="Excluir solicitação"
      mensagemSucesso="A solicitação foi excluída."
      mensagemErro="Não conseguimos excluir a solicitação. Por favor, tente novamente."
      rotaRetorno="/solicitacao_manutencao"
      loading={isPending}
      onExcluir={mutateAsync}
    />
  );
}
