"use client";

import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { Button } from "@/components/ui/button";
import { useEditarSolicitacaoDre } from "@/features/solicitacao_manutencao/hooks/useEditarSolicitacaoDre";
import { solicitacaoManutencaoSchema } from "@/features/solicitacao_manutencao/schemas/solicitacaoManutencaoSchema";
import { useSolicitacaoManutencaoEnviadaStore } from "@/features/solicitacao_manutencao/stores/useSolicitacaoManutencaoEnviadaStore";
import { buscarSolicitacaoManutencaoAction } from "@/features/solicitacao_manutencao/services/buscarSolicitacaoManutencao.api";
import type {
  ServicoManutencao,
  SolicitacaoManutencaoDetalhe,
} from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { useUnidadePorCodigoEol } from "@/features/unidade_educacional/hooks/useUnidadePorCodigoEol";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { useFeedbackEntidade } from "@/hooks/useFeedbackEntidade";
import { useQuery } from "@tanstack/react-query";
import { Info } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { DadosSolicitacaoManutencao } from "../compartilhados/DadosSolicitacaoManutencao";
import { FasesSolicitacaoManutencao } from "../compartilhados/FasesSolicitacaoManutencao";
import { InformacoesAdicionais } from "../compartilhados/InformacoesAdicionais";
import { ServicosManutencao } from "../compartilhados/ServicosManutencao";
import { DadosUnidadeEducacional } from "../ue/DadosUnidadeEducacional";
import { ConfirmarSolicitacaoManutencaoModal } from "../ue/ConfirmarSolicitacaoManutencaoModal";
import { InformacoesDre } from "./InformacoesDre";

export function EditarSolicitacaoDrePage({ uuid }: Readonly<{ uuid: string }>) {
  const perfil = useUsuarioStore((state) => state.usuario?.perfil?.codigo);
  const { data, isPending, isFetching, isError } = useQuery({
    queryKey: ["solicitacoes-manutencao", "detalhe", uuid],
    queryFn: () => buscarSolicitacaoManutencaoAction(uuid),
    enabled: perfil === "DRE",
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });
  if (perfil !== "DRE") return <p role="alert">Esta página está disponível apenas para a DRE.</p>;
  if (isPending || isFetching)
    return <LoadingGlobal local exibir titulo="Carregando a solicitação..." />;
  if (isError) return <p role="alert">Não foi possível carregar a solicitação.</p>;
  if (!["nao_enviado_gme_sme", "necessidade_revisao_dre"].includes(data.situacao))
    return <p role="alert">Esta solicitação não está disponível para edição na situação atual.</p>;
  return <FormularioEdicaoDre key={uuid} solicitacao={data} />;
}

function FormularioEdicaoDre({
  solicitacao,
}: Readonly<{ solicitacao: SolicitacaoManutencaoDetalhe }>) {
  const [tipo, setTipo] = useState(solicitacao.tipo_atendimento);
  const [informacoes, setInformacoes] = useState(solicitacao.informacoes_adicionais ?? "");
  const [confirmacaoAberta, setConfirmacaoAberta] = useState(false);
  const envioEmAndamento = useRef(false);
  const enviando = useRef(false);
  const { mutate, isPending } = useEditarSolicitacaoDre();
  const { tratarResultado, tratarErroInesperado } = useFeedbackEntidade({
    mensagemSucesso: () =>
      enviando.current ? "A solicitação foi enviada com sucesso." : "As alterações foram salvas.",
    contextoErro: "editar solicitação",
    rotaRetorno: "/solicitacao_manutencao",
    erroEmToast: true,
    redirecionarEmErro: true,
  });
  const [codigo, setCodigo] = useState(solicitacao.unidade_educacional?.codigo_eol ?? "");
  const [codigoPesquisado, setCodigoPesquisado] = useState("");
  const responsaveisIniciais = solicitacao.unidade_educacional?.responsaveis ?? [];
  const [responsavel, setResponsavel] = useState(
    responsaveisIniciais.length === 1 ? responsaveisIniciais[0].uuid : "",
  );
  const diretoria = useUsuarioStore((state) => state.usuario?.diretoriaRegional);
  const idDre = typeof diretoria === "object" && diretoria !== null ? diretoria.id : undefined;
  const pesquisa = useUnidadePorCodigoEol(codigoPesquisado);
  const unidadeRetornada = codigoPesquisado
    ? !pesquisa.isFetching && !pesquisa.isError
      ? pesquisa.data
      : undefined
    : (solicitacao.unidade_educacional ?? undefined);
  const idUnidadeDre = unidadeRetornada?.diretoria_regional?.id;
  let erroVinculo: string | undefined;
  if (unidadeRetornada) {
    if (
      idDre == null ||
      idUnidadeDre == null ||
      String(idDre).trim() === "" ||
      String(idUnidadeDre).trim() === ""
    )
      erroVinculo = "Não foi possível verificar o vínculo da unidade com a sua DRE.";
    else if (String(idDre) !== String(idUnidadeDre))
      erroVinculo = "Esta unidade educacional não está vinculada à sua DRE.";
  }
  const unidade = erroVinculo ? undefined : unidadeRetornada;
  const [servicos, setServicos] = useState<ServicoManutencao[]>(() =>
    solicitacao.servicos.map((servico, indice) => ({
      id: servico.uuid ?? String(servico.id ?? indice),
      servico: servico.servico_uuid ?? "outros",
      nome_servico: servico.nome_servico ?? undefined,
      servico_especifico: servico.servico_especifico ?? undefined,
      local_reparo: servico.local_reparo,
      descricao: servico.descricao,
      arquivos: [],
      arquivosExistentes: servico.arquivos,
    })),
  );
  const paraUe = Boolean(solicitacao.unidade_educacional);
  const codigoDre =
    typeof diretoria === "object" && diretoria !== null ? (diretoria.codigo ?? "") : "";
  const validacao = solicitacaoManutencaoSchema.safeParse({
    unidade_educacional: paraUe ? (unidade?.uuid ?? "") : codigoDre,
    tipo_atendimento: tipo,
    informacoes_adicionais: informacoes,
    servicos,
  });
  const dadosAtuais = { tipo, informacoes, unidade: unidade?.uuid ?? "", responsavel, servicos };
  const [dadosIniciais] = useState(() => JSON.stringify(dadosAtuais));
  const alterado = JSON.stringify(dadosAtuais) !== dadosIniciais;
  const valido =
    validacao.success && (!paraUe || Boolean(responsavel)) && !pesquisa.isFetching && !isPending;

  function confirmar(enviar: boolean) {
    if (!validacao.success || !valido || envioEmAndamento.current) return;
    const dados = validacao.data;
    const uuidsExistentes = new Set(
      solicitacao.servicos.map((servico) => servico.uuid).filter(Boolean),
    );
    const servicosEditados = dados.servicos.map((servico) => ({
      ...(uuidsExistentes.has(servico.id) ? { uuid: servico.id } : {}),
      servico: servico.servico,
      ...(servico.servico === "outros" ? { servico_especifico: servico.servico_especifico } : {}),
      local_reparo: servico.local_reparo,
      descricao: servico.descricao,
      arquivos: [
        ...(servico.arquivosExistentes ?? []).map((arquivo) => ({ uuid: arquivo.uuid })),
        ...servico.arquivos.map((arquivo): { arquivo: [File] } => ({ arquivo: [arquivo] })),
      ],
    }));
    const contexto = paraUe
      ? { unidade_educacional: dados.unidade_educacional, servidor_responsavel_ue: responsavel }
      : { diretoria_regional: codigoDre };
    envioEmAndamento.current = true;
    enviando.current = enviar;
    mutate(
      {
        ...contexto,
        uuid: solicitacao.uuid,
        tipo_atendimento: dados.tipo_atendimento,
        informacoes_adicionais: dados.informacoes_adicionais,
        servicos: servicosEditados,
        enviar,
      },
      {
        onSuccess: (resultado) => {
          setConfirmacaoAberta(false);
          if (resultado.success)
            useSolicitacaoManutencaoEnviadaStore.getState().abrir(resultado.codigo, enviar, true);
          tratarResultado(resultado);
        },
        onError: (error) => {
          setConfirmacaoAberta(false);
          tratarErroInesperado(error);
        },
        onSettled: () => {
          envioEmAndamento.current = false;
        },
      },
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Editar solicitação</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/solicitacao_manutencao">Voltar</Link>
          </Button>
          <Button
            type="button"
            disabled={!valido || !alterado}
            variant={valido && alterado ? "default" : "blocked"}
            onClick={() => setConfirmacaoAberta(true)}
          >
            Salvar
          </Button>
          <Button
            type="button"
            disabled={!valido}
            variant={valido ? "default" : "blocked"}
            onClick={() => confirmar(true)}
          >
            Enviar para GME/SME
          </Button>
        </div>
      </div>
      {servicos.length === 0 && (
        <output className="mt-6 flex items-start gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
          <Info className="size-5 shrink-0" aria-hidden="true" />
          Adicione pelo menos um serviço de manutenção para salvar a solicitação.
        </output>
      )}
      {paraUe ? (
        <DadosUnidadeEducacional
          codigo={codigo}
          onCodigoChange={setCodigo}
          onPesquisar={() => {
            setResponsavel("");
            const valor = codigo.trim();
            if (valor === codigoPesquisado) void pesquisa.refetch();
            else setCodigoPesquisado(valor);
          }}
          unidade={unidade}
          carregando={Boolean(codigoPesquisado) && pesquisa.isFetching}
          erro={Boolean(codigoPesquisado) && pesquisa.isError}
          erroVinculo={erroVinculo}
        />
      ) : (
        <InformacoesDre />
      )}
      <FasesSolicitacaoManutencao fase={solicitacao.fase} />
      <DadosSolicitacaoManutencao
        valor={tipo}
        onChange={setTipo}
        exibirServidorResponsavel={paraUe}
        servidoresResponsaveis={(unidade?.responsaveis ?? []).map((item) => ({
          value: item.uuid,
          label: item.nome,
        }))}
        servidorResponsavel={responsavel}
        onServidorResponsavelChange={setResponsavel}
      />
      <ServicosManutencao
        valor={servicos}
        onChange={setServicos}
        exibirGaleria
        exibirVisualizacao
      />
      <InformacoesAdicionais valor={informacoes} onChange={setInformacoes} />
      <ConfirmarSolicitacaoManutencaoModal
        aberto={confirmacaoAberta}
        destino="GME/SME"
        onOpenChange={setConfirmacaoAberta}
        onSalvar={() => confirmar(false)}
        onEnviar={() => confirmar(true)}
        processando={isPending}
      />
    </div>
  );
}
