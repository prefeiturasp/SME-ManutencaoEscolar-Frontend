"use client";

import { ConfirmDialog } from "@/components/ui/confirmaDialogo";
import { toastSucesso } from "@/components/ui/toast-custom";
import { useEditarSolicitacaoDre } from "@/features/solicitacao_manutencao/hooks/useEditarSolicitacaoDre";
import { solicitacaoManutencaoSchema } from "@/features/solicitacao_manutencao/schemas/solicitacaoManutencaoSchema";
import { buscarSolicitacaoManutencaoAction } from "@/features/solicitacao_manutencao/services/buscarSolicitacaoManutencao.api";
import { useSolicitacaoManutencaoEnviadaStore } from "@/features/solicitacao_manutencao/stores/useSolicitacaoManutencaoEnviadaStore";
import type {
  EditarSolicitacaoDreParams,
  SolicitacaoManutencaoDetalhe,
} from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

function prepararEnvio(
  solicitacao: SolicitacaoManutencaoDetalhe,
): EditarSolicitacaoDreParams | null {
  if (solicitacao.situacao !== "nao_enviado_gme_sme") return null;
  const unidade = solicitacao.unidade_educacional;
  const codigoDre = solicitacao.diretoria_regional?.codigo;
  const validacao = solicitacaoManutencaoSchema.safeParse({
    unidade_educacional: unidade?.uuid ?? codigoDre ?? "",
    tipo_atendimento: solicitacao.tipo_atendimento,
    informacoes_adicionais: solicitacao.informacoes_adicionais ?? "",
    servicos: solicitacao.servicos.map((servico, indice) => ({
      id: servico.uuid ?? String(servico.id ?? indice),
      servico: servico.servico_uuid ?? "outros",
      servico_especifico: servico.servico_especifico ?? undefined,
      local_reparo: servico.local_reparo,
      descricao: servico.descricao,
      arquivos: [],
      arquivosExistentes: servico.arquivos,
    })),
  });
  if (!validacao.success) return null;
  const dados = validacao.data;
  const contexto = unidade
    ? {
        unidade_educacional: dados.unidade_educacional,
        ...(solicitacao.servidor_responsavel_ue?.uuid
          ? { servidor_responsavel_ue: solicitacao.servidor_responsavel_ue.uuid }
          : {}),
      }
    : { diretoria_regional: dados.unidade_educacional };
  return {
    ...contexto,
    uuid: solicitacao.uuid,
    enviar: true,
    tipo_atendimento: dados.tipo_atendimento,
    informacoes_adicionais: dados.informacoes_adicionais,
    servicos: dados.servicos.map((servico, indice) => ({
      ...(solicitacao.servicos[indice].uuid ? { uuid: solicitacao.servicos[indice].uuid } : {}),
      servico: servico.servico,
      ...(servico.servico === "outros" ? { servico_especifico: servico.servico_especifico } : {}),
      local_reparo: servico.local_reparo,
      descricao: servico.descricao,
      arquivos: solicitacao.servicos[indice].arquivos.map((arquivo) => ({ uuid: arquivo.uuid })),
    })),
  };
}

export function EnviarSolicitacaoGmeSmeListaModal({
  uuid,
  onFechar,
}: Readonly<{ uuid: string; onFechar: () => void }>) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isPending, isFetching, isError, refetch } = useQuery({
    queryKey: ["solicitacoes-manutencao", "detalhe", uuid],
    queryFn: () => buscarSolicitacaoManutencaoAction(uuid),
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });
  const { mutateAsync, isPending: processando } = useEditarSolicitacaoDre();
  const enviando = useRef(false);
  const [erro, setErro] = useState("");
  const payload = data ? prepararEnvio(data) : null;
  const desabilitado = !payload || isPending || isFetching || isError || processando;

  async function enviar() {
    if (desabilitado || !payload || enviando.current) return;
    enviando.current = true;
    setErro("");
    try {
      const resultado = await mutateAsync(payload);
      if (!resultado.success) {
        setErro(resultado.message || resultado.title);
        return;
      }
      onFechar();
      useSolicitacaoManutencaoEnviadaStore.getState().abrir(resultado.codigo, true, true);
      toastSucesso({ titulo: "Sucesso!", descricao: "A solicitação foi enviada com sucesso." });
      void queryClient.refetchQueries({ queryKey: ["solicitacoes-manutencao"], type: "active" });
    } catch {
      setErro("Não foi possível enviar a solicitação. Tente novamente.");
    } finally {
      enviando.current = false;
    }
  }
  return (
    <ConfirmDialog
      open
      size="md"
      title="Envio de solicitação para GME/SME"
      confirmLabel="Enviar para GME/SME"
      cancelLabel="Revisar informações"
      loading={processando}
      loadingLabel="Enviando..."
      confirmDisabled={desabilitado}
      closeOnConfirm={false}
      onConfirm={enviar}
      onCancel={() => router.push(`/solicitacao_manutencao/visualizar/${uuid}`)}
      onOpenChange={(aberto) => {
        if (!aberto && !processando && !enviando.current) onFechar();
      }}
      description={
        <>
          <p className="text-gray leading-5">
            Revise os dados e verifique se as fotos do local foram anexadas corretamente. Imagens
            nítidas do ambiente e do problema agilizam o diagnóstico. Após confirmar, não será
            possível editar as informações.
          </p>
          {isError && (
            <div role="alert" className="mt-4 text-sm text-destructive">
              Não foi possível carregar a solicitação.{" "}
              <button type="button" className="underline" onClick={() => void refetch()}>
                Tentar novamente
              </button>
            </div>
          )}
          {!isPending && !isFetching && !isError && !payload && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Revise as informações. A solicitação precisa estar disponível para envio e ter todos
              os dados e anexos obrigatórios.
            </p>
          )}
          {erro && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {erro}
            </p>
          )}
        </>
      }
    />
  );
}
