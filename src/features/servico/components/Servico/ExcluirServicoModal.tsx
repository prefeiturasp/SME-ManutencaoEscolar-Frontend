"use client";

import { useState } from "react";

import { AlertaErro } from "@/components/shared/AlertaErro/AlertaErro";
import { useExcluirServico } from "@/features/servico/hooks/useDeleteServico";
import { ExcluirEntidadeModal } from "@/utils/ExcluirEntidadeModal";

type ExcluirServicoModalProps = {
  uuid: string;
};

type ErroVinculoServico = {
  status: number;
  title?: string;
  message: string;
};

const TITULO_ERRO_VINCULO = "Não é possível excluir o serviço";

export function ExcluirServicoModal({
  uuid,
}: Readonly<ExcluirServicoModalProps>) {
  const { mutateAsync, isPending } = useExcluirServico(uuid);

  const [erroVinculo, setErroVinculo] = useState<ErroVinculoServico | null>(
    null,
  );

  function tratarErroExclusao(erro: unknown): boolean {
    const erroServico = erro as ErroVinculoServico;

    if (erroServico.status !== 400) {
      return false;
    }

    setErroVinculo(erroServico);

    return true;
  }

  return (
    <>
      <ExcluirEntidadeModal
        titulo="Excluir serviço?"
        textoBotao="Excluir serviço"
        mensagemSucesso="O serviço foi excluído."
        mensagemErro="Não conseguimos excluir o serviço. Por favor, tente novamente."
        rotaRetorno="/servicos"
        loading={isPending}
        onExcluir={mutateAsync}
        onErro={tratarErroExclusao}
      />

      <AlertaErro
        aberto={erroVinculo !== null}
        titulo={erroVinculo?.title ?? TITULO_ERRO_VINCULO}
        mensagem={erroVinculo?.message ?? ""}
        onOpenChange={(aberto) => {
          if (!aberto) {
            setErroVinculo(null);
          }
        }}
        width={536}
      />
    </>
  );
}
