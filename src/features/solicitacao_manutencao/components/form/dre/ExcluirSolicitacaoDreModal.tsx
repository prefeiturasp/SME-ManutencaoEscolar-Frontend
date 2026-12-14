"use client";

import { useExcluirSolicitacaoDre } from "@/features/solicitacao_manutencao/hooks/useExcluirSolicitacaoDre";
import { ExcluirEntidadeModal } from "@/utils/ExcluirEntidadeModal";

export function ExcluirSolicitacaoDreModal({ uuid }: Readonly<{ uuid: string }>) {
  const { mutateAsync, isPending } = useExcluirSolicitacaoDre(uuid);
  return (
    <ExcluirEntidadeModal
      titulo="Confirmação de exclusão"
      descricao="Deseja realmente excluir esta solicitação? Todas as informações e fotos anexadas serão removidas permanentemente. Esta ação não pode ser desfeita."
      textoBotao="Excluir"
      textoBotaoConfirmar="Excluir Solicitação"
      mensagemSucesso="A solicitação foi excluída com sucesso."
      mensagemErro="Não conseguimos excluir a solicitação. Por favor, tente novamente."
      rotaRetorno="/solicitacao_manutencao"
      loading={isPending}
      onExcluir={mutateAsync}
    />
  );
}
