"use client";

import { FormError } from "@/components/form/FormError";
import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { Button } from "@/components/ui/button";
import { MENSAGEM_LIMITE_TOTAL_ARQUIVOS } from "@/constants/constants";
import { useEditarSolicitacaoManutencao } from "@/features/solicitacao_manutencao/hooks/useEditarSolicitacaoManutencao";
import { solicitacaoManutencaoSchema } from "@/features/solicitacao_manutencao/schemas/solicitacaoManutencaoSchema";
import { buscarSolicitacaoManutencaoAction } from "@/features/solicitacao_manutencao/services/buscarSolicitacaoManutencao.api";
import { useSolicitacaoManutencaoEnviadaStore } from "@/features/solicitacao_manutencao/stores/useSolicitacaoManutencaoEnviadaStore";
import type {
  EditarSolicitacaoManutencaoParams,
  SolicitacaoManutencaoDetalhe,
} from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { podeEditarSolicitacao } from "@/features/solicitacao_manutencao/utils/podeEditarSolicitacao";
import { useFeedbackEntidade } from "@/hooks/useFeedbackEntidade";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { DadosSolicitacaoManutencao } from "../compartilhados/DadosSolicitacaoManutencao";
import { FasesSolicitacaoManutencao } from "../compartilhados/FasesSolicitacaoManutencao";
import { InformacoesAdicionais } from "../compartilhados/InformacoesAdicionais";
import { ConfirmarSolicitacaoManutencaoModal } from "./ConfirmarSolicitacaoManutencaoModal";
import { EditarServicosManutencao, type ServicoEmEdicao } from "./EditarServicosManutencao";
import { ExcluirSolicitacaoManutencaoModal } from "./ExcluirSolicitacaoManutencaoModal";
import { InformacoesUE } from "./InformacoesUE";
import { AvisoRevisao } from "../compartilhados/AvisoRevisao";
import { ReenviarSolicitacaoModal } from "../compartilhados/ReenviarSolicitacaoModal";
import { BotaoHistoricoSolicitacao } from "../compartilhados/HistoricoSolicitacaoManutencao";

export function EditarSolicitacaoManutencaoPage({ uuid }: Readonly<{ uuid: string }>) {
  const perfil = useUsuarioStore((state) => state.usuario?.perfil?.codigo);
  const { data, isPending, isFetching, isError, refetch } = useQuery({
    queryKey: ["solicitacoes-manutencao", "detalhe", uuid],
    queryFn: () => buscarSolicitacaoManutencaoAction(uuid),
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });
  if (isPending || isFetching)
    return <LoadingGlobal local exibir titulo="Carregando a solicitação..." />;
  if (isError)
    return (
      <div role="alert" className="space-y-3">
        <p>Não foi possível carregar a solicitação.</p>
        <Button type="button" variant="outline" onClick={() => void refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  if (!podeEditarSolicitacao(data, perfil))
    return (
      <div className="space-y-3">
        <p role="alert">Esta solicitação não está disponível para edição na situação atual.</p>
        <Button asChild variant="outline">
          <Link href={`/solicitacao_manutencao/visualizar/${uuid}`}>Voltar</Link>
        </Button>
      </div>
    );
  return <FormularioEdicao key={uuid} solicitacao={data} />;
}

function FormularioEdicao({
  solicitacao,
}: Readonly<{ solicitacao: SolicitacaoManutencaoDetalhe }>) {
  const [tipo, setTipo] = useState(solicitacao.tipo_atendimento);
  const ehUe = useUsuarioStore((state) => state.usuario?.perfil?.codigo === "UE");
  const router = useRouter();
  const { mutateAsync: editarSolicitacao, isPending } = useEditarSolicitacaoManutencao();
  const envioEmAndamento = useRef(false);
  const enviarParaDre = useRef(false);
  const { tratarResultado, tratarErroInesperado } = useFeedbackEntidade({
    mensagemSucesso: () =>
      enviarParaDre.current
        ? "A solicitação foi enviada com sucesso."
        : "As alterações foram salvas.",
    contextoErro: "editar solicitação",
    rotaRetorno: "/solicitacao_manutencao",
    erroEmToast: true,
    redirecionarEmErro: true,
  });
  const [confirmacaoAberta, setConfirmacaoAberta] = useState(false);
  const [reenvioAberto, setReenvioAberto] = useState(false);
  const [redirecionando, setRedirecionando] = useState(false);
  const [informacoes, setInformacoes] = useState(solicitacao.informacoes_adicionais ?? "");
  const [servicos, setServicos] = useState<ServicoEmEdicao[]>(() =>
    solicitacao.servicos.map((servico, indice) => ({
      ...servico,
      chave: servico.uuid ?? String(servico.id ?? indice),
      novosArquivos: [],
    })),
  );
  const [dadosIniciais] = useState(() => JSON.stringify({ tipo, informacoes, servicos }));
  const alterado =
    JSON.stringify({ tipo, informacoes, servicos }) !== dadosIniciais ||
    servicos.some((servico) => servico.novosArquivos.length > 0);
  const ue = solicitacao.unidade_educacional;
  const validacao = solicitacaoManutencaoSchema.safeParse({
    unidade_educacional: ue?.uuid ?? "",
    tipo_atendimento: tipo,
    informacoes_adicionais: informacoes,
    servicos: servicos.map((servico) => ({
      id: servico.chave,
      servico: servico.servico_uuid ?? "outros",
      servico_especifico: servico.servico_especifico ?? undefined,
      local_reparo: servico.local_reparo,
      descricao: servico.descricao,
      arquivos: servico.novosArquivos,
      arquivosExistentes: servico.arquivos,
    })),
  });
  const erroLimiteTotalImagens = validacao.success
    ? undefined
    : validacao.error.issues.find((issue) => issue.message === MENSAGEM_LIMITE_TOTAL_ARQUIVOS)
        ?.message;
  const botaoDesabilitado = !validacao.success || isPending;

  async function salvar(enviar: boolean, devolutiva?: string) {
    if (!validacao.success || envioEmAndamento.current) return;
    const dados = validacao.data;
    const payload: EditarSolicitacaoManutencaoParams = {
      uuid: solicitacao.uuid,
      enviar,
      ...(devolutiva ? { devolutiva } : {}),
      unidade_educacional: dados.unidade_educacional,
      tipo_atendimento: dados.tipo_atendimento,
      informacoes_adicionais: dados.informacoes_adicionais,
      servicos: dados.servicos.map((servico, indice) => ({
        ...(servicos[indice].uuid ? { uuid: servicos[indice].uuid } : {}),
        servico: servico.servico,
        ...(servico.servico === "outros" ? { servico_especifico: servico.servico_especifico } : {}),
        local_reparo: servico.local_reparo,
        descricao: servico.descricao,
        arquivos: [
          ...(servico.arquivosExistentes ?? []).map((arquivo) => ({ uuid: arquivo.uuid })),
          ...servico.arquivos.map((arquivo): { arquivo: [File] } => ({ arquivo: [arquivo] })),
        ],
      })),
    };
    envioEmAndamento.current = true;
    enviarParaDre.current = enviar;
    try {
      const resultado = await editarSolicitacao(payload);
      if (resultado.success) {
        setRedirecionando(true);
        setConfirmacaoAberta(false);
        useSolicitacaoManutencaoEnviadaStore.getState().abrir(resultado.codigo, enviar, true);
      }
      tratarResultado(resultado);
    } catch (error) {
      tratarErroInesperado(error);
      router.replace("/solicitacao_manutencao");
    } finally {
      envioEmAndamento.current = false;
    }
  }
  function solicitarEnvio() {
    if (solicitacao.situacao === "necessidade_revisao_ue") {
      setConfirmacaoAberta(false);
      setReenvioAberto(true);
    } else {
      void salvar(true);
    }
  }
  if (redirecionando)
    return (
      <LoadingGlobal
        local
        exibir
        titulo="Aguarde um momento!"
        mensagem="Voltando para a lista de solicitações..."
      />
    );
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (validacao.success && !isPending && alterado) setConfirmacaoAberta(true);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Editar solicitação</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href={`/solicitacao_manutencao/`}>Cancelar</Link>
          </Button>
          <BotaoHistoricoSolicitacao uuid={solicitacao.uuid} />
          {ehUe && solicitacao.situacao === "nao_enviado_dre" && (
            <ExcluirSolicitacaoManutencaoModal uuid={solicitacao.uuid} />
          )}
          <Button
            type="submit"
            disabled={botaoDesabilitado || !alterado}
            variant={botaoDesabilitado || !alterado ? "blocked" : "default"}
            className="disabled:pointer-events-auto disabled:cursor-not-allowed"
          >
            Salvar
          </Button>
          <Button
            type="button"
            onClick={solicitarEnvio}
            disabled={botaoDesabilitado}
            variant={botaoDesabilitado ? "blocked" : "default"}
            className="disabled:pointer-events-auto disabled:cursor-not-allowed"
          >
            Enviar para DRE
          </Button>
        </div>
      </div>
      {ehUe && solicitacao.situacao === "necessidade_revisao_ue" && (
        <AvisoRevisao solicitacao={solicitacao} origem="DRE" />
      )}
      {reenvioAberto && (
        <ReenviarSolicitacaoModal
          destino="DRE"
          onFechar={() => setReenvioAberto(false)}
          onConfirmar={(devolutiva) => void salvar(true, devolutiva)}
          processando={isPending}
        />
      )}
      <InformacoesUE unidade={ue} />
      <FasesSolicitacaoManutencao fase={solicitacao.fase} />
      <DadosSolicitacaoManutencao
        exibirServidorResponsavel={false}
        valor={tipo}
        onChange={setTipo}
        situacao={
          solicitacao.situacao === "nao_enviado_dre" ||
          solicitacao.situacao === "necessidade_revisao_ue"
            ? solicitacao.situacao
            : undefined
        }
      />
      <EditarServicosManutencao valor={servicos} onChange={setServicos} />
      {erroLimiteTotalImagens && <FormError message={erroLimiteTotalImagens} />}
      {servicos.length === 0 && <FormError message="Adicione pelo menos um serviço." />}
      <InformacoesAdicionais valor={informacoes} onChange={setInformacoes} />
      <ConfirmarSolicitacaoManutencaoModal
        aberto={confirmacaoAberta}
        onOpenChange={setConfirmacaoAberta}
        onSalvar={() => void salvar(false)}
        onEnviar={solicitarEnvio}
        processando={isPending}
      />
    </form>
  );
}
