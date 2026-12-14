"use client";

import { ConfirmDialog } from "@/components/ui/confirmaDialogo";
import { toastSucesso } from "@/components/ui/toast-custom";
import { solicitacaoManutencaoSchema } from "@/features/solicitacao_manutencao/schemas/solicitacaoManutencaoSchema";
import { buscarSolicitacaoManutencaoAction } from "@/features/solicitacao_manutencao/services/buscarSolicitacaoManutencao.api";
import { useSolicitacaoManutencaoEnviadaStore } from "@/features/solicitacao_manutencao/stores/useSolicitacaoManutencaoEnviadaStore";
import type {
  CriarSolicitacaoManutencaoResultado,
  EditarSolicitacaoDreParams,
  EditarSolicitacaoManutencaoParams,
  SolicitacaoManutencaoDetalhe,
} from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

function prepararEnvio(
  solicitacao: SolicitacaoManutencaoDetalhe,
  destino: "dre" | "gmeSme",
): EditarSolicitacaoDreParams | null {
  const situacao = destino === "dre" ? "nao_enviado_dre" : "nao_enviado_gme_sme";
  if (solicitacao.situacao !== situacao) return null;
  const unidade = solicitacao.unidade_educacional;
  const codigoDre = solicitacao.diretoria_regional?.codigo;
  const validacao = solicitacaoManutencaoSchema.safeParse({
    unidade_educacional: unidade?.uuid ?? (destino === "gmeSme" ? codigoDre : undefined) ?? "",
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
        ...(destino === "gmeSme" && solicitacao.servidor_responsavel_ue?.uuid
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

type Props = Readonly<{ uuid: string; onFechar: () => void; processando: boolean }> &
  (
    | {
        destino: "dre";
        enviarSolicitacao: (
          dados: EditarSolicitacaoManutencaoParams,
        ) => Promise<CriarSolicitacaoManutencaoResultado>;
      }
    | {
        destino: "gmeSme";
        enviarSolicitacao: (
          dados: EditarSolicitacaoDreParams,
        ) => Promise<CriarSolicitacaoManutencaoResultado>;
      }
  );

export function EnviarSolicitacaoListaModal(props: Props) {
  const { uuid, onFechar, destino, processando } = props;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isPending, isFetching, isError, refetch } = useQuery({
    queryKey: ["solicitacoes-manutencao", "detalhe", uuid],
    queryFn: () => buscarSolicitacaoManutencaoAction(uuid),
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });
  const enviando = useRef(false);
  const [erro, setErro] = useState("");
  const payload = data ? prepararEnvio(data, destino) : null;
  const desabilitado = !payload || isPending || isFetching || isError || processando;

  async function enviar() {
    if (desabilitado || !payload || enviando.current) return;
    enviando.current = true;
    setErro("");
    try {
      const resultado =
        props.destino === "dre"
          ? "unidade_educacional" in payload && payload.unidade_educacional
            ? await props.enviarSolicitacao({
                ...payload,
                unidade_educacional: payload.unidade_educacional,
              })
            : null
          : await props.enviarSolicitacao(payload);
      if (!resultado) return;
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
      title={`Envio de solicitação para ${destino === "dre" ? "DRE" : "GME/SME"}`}
      confirmLabel={`Enviar para ${destino === "dre" ? "DRE" : "GME/SME"}`}
      cancelLabel="Revisar informações"
      loading={processando}
      loadingLabel="Enviando..."
      confirmDisabled={desabilitado}
      closeOnConfirm={false}
      onConfirm={enviar}
      onCancel={() => router.push(`/solicitacao_manutencao/visualizar/${uuid}`)}
      onOpenChange={(aberto) => {
        if (!aberto && !processando && (destino === "dre" || !enviando.current)) onFechar();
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
              {destino === "dre"
                ? "Revise as informações. A solicitação precisa estar disponível para edição e ter todos os dados e anexos obrigatórios para ser enviada."
                : "Revise as informações. A solicitação precisa estar disponível para envio e ter todos os dados e anexos obrigatórios."}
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
