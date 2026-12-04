"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Info } from "lucide-react";

import { FormError } from "@/components/form/FormError";
import { Button } from "@/components/ui/button";
import { useCriarSolicitacaoManutencao } from "@/features/solicitacao_manutencao/hooks/useCriarSolicitacaoManutencao";
import { solicitacaoManutencaoSchema } from "@/features/solicitacao_manutencao/schemas/solicitacaoManutencaoSchema";
import { useSolicitacaoManutencaoEnviadaStore } from "@/features/solicitacao_manutencao/stores/useSolicitacaoManutencaoEnviadaStore";
import type { SolicitacaoManutencaoFormData } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { useFeedbackEntidade } from "@/hooks/useFeedbackEntidade";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { useUnidadePorCodigoEol } from "@/features/unidade_educacional/hooks/useUnidadePorCodigoEol";
import { ConfirmarSolicitacaoManutencaoModal } from "./ConfirmarSolicitacaoManutencaoModal";
import { DadosSolicitacaoManutencao } from "../compartilhados/DadosSolicitacaoManutencao";
import { InformacoesUE } from "./InformacoesUE";
import { InformacoesAdicionais } from "../compartilhados/InformacoesAdicionais";
import { ServicosManutencao } from "../compartilhados/ServicosManutencao";
import { DadosUnidadeEducacional } from "./DadosUnidadeEducacional";

export default function CadastrarSolicitacaoManutencaoPage({
  paraUePelaDre = false,
}: Readonly<{ paraUePelaDre?: boolean }>) {
  const router = useRouter();
  const enviarParaAprovacaoRef = useRef(false);
  const { tratarResultado, tratarErroInesperado } = useFeedbackEntidade({
    mensagemSucesso: () =>
      enviarParaAprovacaoRef.current
        ? "A solicitação foi enviada com sucesso."
        : "A solicitação foi criada com sucesso.",
    contextoErro: "cadastrar solicitação",
    rotaRetorno: "/solicitacao_manutencao",
    erroEmToast: true,
    redirecionarEmErro: true,
    mensagemErro: "Não conseguimos registrar a solicitação. Por favor, tente novamente.",
  });
  const { mutate, isPending } = useCriarSolicitacaoManutencao(paraUePelaDre);
  const envioEmAndamento = useRef(false);
  const [confirmacaoAberta, setConfirmacaoAberta] = useState(false);
  const [dadosPendentes, setDadosPendentes] = useState<
    SolicitacaoManutencaoFormData & { servidor_responsavel_ue?: string }
  >();
  const [codigoEol, setCodigoEol] = useState("");
  const [codigoPesquisado, setCodigoPesquisado] = useState("");
  const [servidorResponsavel, setServidorResponsavel] = useState("");
  const pesquisaUnidade = useUnidadePorCodigoEol(paraUePelaDre ? codigoPesquisado : "");
  const unidadeRetornada =
    codigoPesquisado && !pesquisaUnidade.isFetching && !pesquisaUnidade.isError
      ? pesquisaUnidade.data
      : undefined;
  const usuario = useUsuarioStore((state) => state.usuario);
  const diretoria = usuario?.diretoriaRegional;
  const idDre = typeof diretoria === "object" && diretoria !== null ? diretoria.id : undefined;
  const idDreUnidade = unidadeRetornada?.diretoria_regional?.id;
  const vinculoNaoVerificavel =
    Boolean(unidadeRetornada) &&
    (idDre == null ||
      idDreUnidade == null ||
      String(idDre).trim() === "" ||
      String(idDreUnidade).trim() === "");
  const unidadeDeOutraDre =
    Boolean(unidadeRetornada) && !vinculoNaoVerificavel && String(idDre) !== String(idDreUnidade);
  const unidadePesquisada =
    vinculoNaoVerificavel || unidadeDeOutraDre ? undefined : unidadeRetornada;
  const unidade = usuario?.unidadeEducacional;
  const ue = typeof unidade === "object" && unidade !== null ? unidade : undefined;
  const {
    control,
    setValue,
    handleSubmit,
    trigger,
    formState: { isValid, isSubmitting, errors },
  } = useForm<SolicitacaoManutencaoFormData>({
    resolver: zodResolver(solicitacaoManutencaoSchema),
    mode: "onChange",
    defaultValues: { unidade_educacional: "", servicos: [], informacoes_adicionais: "" },
  });
  const servicos = useWatch({ control, name: "servicos" });
  useEffect(() => {
    setValue(
      "unidade_educacional",
      paraUePelaDre ? (unidadePesquisada?.uuid ?? "") : (ue?.uuid ?? ""),
      {
        shouldValidate: true,
      },
    );
  }, [ue?.uuid, unidadePesquisada?.uuid, paraUePelaDre, setValue]);
  const botaoDesabilitado =
    !isValid ||
    isSubmitting ||
    isPending ||
    !(paraUePelaDre ? unidadePesquisada?.uuid && servidorResponsavel : ue?.uuid);

  function onSubmit(dados: SolicitacaoManutencaoFormData) {
    if (paraUePelaDre && !servidorResponsavel) return;
    setDadosPendentes({
      ...dados,
      ...(paraUePelaDre ? { servidor_responsavel_ue: servidorResponsavel } : {}),
    });
    setConfirmacaoAberta(true);
  }

  function confirmar(enviarParaAprovacao: boolean) {
    if (!dadosPendentes || envioEmAndamento.current) return;
    enviarParaAprovacaoRef.current = enviarParaAprovacao;
    envioEmAndamento.current = true;
    mutate(
      {
        ...dadosPendentes,
        servicos: dadosPendentes.servicos.map((servico) => ({
          servico: servico.servico,
          ...(servico.servico === "outros"
            ? { servico_especifico: servico.servico_especifico }
            : {}),
          local_reparo: servico.local_reparo,
          descricao: servico.descricao,
          arquivos: servico.arquivos.map((arquivo) => ({ arquivo: [arquivo] })),
        })),
        enviar: enviarParaAprovacao,
      },
      {
        onSuccess: (resultado) => {
          setConfirmacaoAberta(false);
          if (resultado.success) {
            useSolicitacaoManutencaoEnviadaStore
              .getState()
              .abrir(resultado.codigo, enviarParaAprovacao);
          }
          tratarResultado(resultado);
        },
        onError: (error) => {
          setConfirmacaoAberta(false);
          tratarErroInesperado(error);
          router.replace("/solicitacao_manutencao");
        },
        onSettled: () => {
          envioEmAndamento.current = false;
        },
      },
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Nova solicitação</h1>

          <div className="flex gap-2">
            <Button asChild type="button" variant="outline" size="big-lg" className="max-w-[88px]">
              <Link href="/solicitacao_manutencao">Cancelar</Link>
            </Button>

            <Button
              type="submit"
              size="big-xxs"
              disabled={botaoDesabilitado}
              variant={botaoDesabilitado ? "blocked" : "default"}
            >
              Salvar
            </Button>
          </div>
        </div>
        {paraUePelaDre && servicos.length === 0 && (
          <output className="mt-6 flex items-start gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
            <Info className="size-5 shrink-0" aria-hidden="true" />
            Adicione pelo menos um serviço de manutenção para salvar a solicitação.
          </output>
        )}
        {paraUePelaDre ? (
          <DadosUnidadeEducacional
            codigo={codigoEol}
            onCodigoChange={(codigo) => {
              setCodigoEol(codigo);
              setCodigoPesquisado("");
              setServidorResponsavel("");
            }}
            onPesquisar={() => {
              setServidorResponsavel("");
              const codigo = codigoEol.trim();
              if (codigo === codigoPesquisado) void pesquisaUnidade.refetch();
              else setCodigoPesquisado(codigo);
            }}
            unidade={unidadePesquisada}
            carregando={Boolean(codigoPesquisado) && pesquisaUnidade.isFetching}
            erro={Boolean(codigoPesquisado) && pesquisaUnidade.isError}
            erroVinculo={
              vinculoNaoVerificavel
                ? "Não foi possível verificar o vínculo da unidade com a sua DRE."
                : unidadeDeOutraDre
                  ? "Esta unidade educacional não está vinculada à sua DRE."
                  : undefined
            }
          />
        ) : (
          <InformacoesUE
            unidade={unidade}
            diretoriaRegional={usuario?.diretoriaRegional}
            className="mt-4"
          />
        )}
        {!paraUePelaDre && !ue?.uuid && (
          <FormError message="O usuário logado precisa ter uma unidade educacional vinculada." />
        )}
        <Controller
          name="tipo_atendimento"
          control={control}
          render={({ field, fieldState }) => (
            <DadosSolicitacaoManutencao
              exibirServidorResponsavel={paraUePelaDre}
              servidoresResponsaveis={(unidadePesquisada?.responsaveis ?? []).map(
                (responsavel) => ({ value: responsavel.uuid, label: responsavel.nome }),
              )}
              servidorResponsavel={servidorResponsavel}
              onServidorResponsavelChange={setServidorResponsavel}
              valor={field.value ?? ""}
              onChange={field.onChange}
              onBlur={() => {
                field.onBlur();
                void trigger("tipo_atendimento");
              }}
              erro={fieldState.isTouched ? fieldState.error?.message : undefined}
            />
          )}
        />
        <Controller
          name="servicos"
          control={control}
          render={({ field }) => (
            <ServicosManutencao valor={field.value} onChange={field.onChange} />
          )}
        />
        {errors.servicos?.message && <FormError message={errors.servicos.message} />}
        <Controller
          name="informacoes_adicionais"
          control={control}
          render={({ field }) => (
            <InformacoesAdicionais valor={field.value} onChange={field.onChange} />
          )}
        />
      </form>
      <ConfirmarSolicitacaoManutencaoModal
        aberto={confirmacaoAberta}
        onOpenChange={setConfirmacaoAberta}
        onSalvar={() => confirmar(false)}
        onEnviar={() => confirmar(true)}
        processando={isPending}
      />
    </>
  );
}
