"use client";

import { Button } from "@/components/ui/button";
import { useCriarSolicitacaoDre } from "@/features/solicitacao_manutencao/hooks/useCriarSolicitacaoDre";
import { solicitacaoManutencaoSchema } from "@/features/solicitacao_manutencao/schemas/solicitacaoManutencaoSchema";
import { useSolicitacaoManutencaoEnviadaStore } from "@/features/solicitacao_manutencao/stores/useSolicitacaoManutencaoEnviadaStore";
import type { ServicoManutencao } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { useFeedbackEntidade } from "@/hooks/useFeedbackEntidade";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { Info } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { DadosSolicitacaoManutencao } from "../compartilhados/DadosSolicitacaoManutencao";
import { InformacoesAdicionais } from "../compartilhados/InformacoesAdicionais";
import { ServicosManutencao } from "../compartilhados/ServicosManutencao";
import { ConfirmarSolicitacaoManutencaoModal } from "../ue/ConfirmarSolicitacaoManutencaoModal";
import { InformacoesDre } from "./InformacoesDre";

const solicitacaoDreSchema = solicitacaoManutencaoSchema
  .omit({ unidade_educacional: true })
  .extend({
    diretoria_regional: solicitacaoManutencaoSchema.shape.unidade_educacional,
  });

export function CadastrarSolicitacaoDrePage() {
  const [tipoAtendimento, setTipoAtendimento] = useState("");
  const [informacoes, setInformacoes] = useState("");
  const [servicos, setServicos] = useState<ServicoManutencao[]>([]);
  const [confirmacaoAberta, setConfirmacaoAberta] = useState(false);
  const [erro, setErro] = useState("");
  const envioEmAndamento = useRef(false);
  const enviarParaAprovacaoRef = useRef(false);
  const { mutate, isPending } = useCriarSolicitacaoDre();
  const diretoria = useUsuarioStore((state) => state.usuario?.diretoriaRegional);
  const codigoDre = typeof diretoria === "object" ? diretoria?.codigo : undefined;
  const codigoDiretoria = codigoDre ?? "";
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
  const podeSalvar =
    Boolean(tipoAtendimento) &&
    servicos.length > 0 &&
    Boolean(codigoDiretoria.trim()) &&
    !isPending;

  function confirmar(enviar: boolean) {
    if (envioEmAndamento.current) return;
    const resultado = solicitacaoDreSchema.safeParse({
      diretoria_regional: codigoDiretoria,
      tipo_atendimento: tipoAtendimento,
      informacoes_adicionais: informacoes,
      servicos,
    });
    if (!resultado.success) {
      const erroLimiteImagens = resultado.error.issues.find(
        (issue) => issue.path[0] === "servicos",
      )?.message;

      setErro(
        erroLimiteImagens ??
          "Confira os dados da solicitação e os serviços informados.",
      );

      return;
    }
    enviarParaAprovacaoRef.current = enviar;
    envioEmAndamento.current = true;
    setErro("");
    mutate(
      {
        ...resultado.data,
        servicos: resultado.data.servicos.map((servico) => ({
          servico: servico.servico,
          ...(servico.servico === "outros"
            ? { servico_especifico: servico.servico_especifico }
            : {}),
          local_reparo: servico.local_reparo,
          descricao: servico.descricao,
          arquivos: servico.arquivos.map((arquivo) => ({ arquivo: [arquivo] })),
        })),
        enviar,
      },
      {
        onSuccess: (resposta) => {
          setConfirmacaoAberta(false);
          if (resposta.success)
            useSolicitacaoManutencaoEnviadaStore.getState().abrir(resposta.codigo, enviar);
          tratarResultado(resposta);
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
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Nova solicitação</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/solicitacao_manutencao">Cancelar</Link>
          </Button>
          <Button
            type="button"
            variant={podeSalvar ? "default" : "blocked"}
            disabled={!podeSalvar}
            onClick={() => {
              setErro("");
              setConfirmacaoAberta(true);
            }}
          >
            Salvar
          </Button>
        </div>
      </div>
      {servicos.length === 0 && (
        <output className="mt-6 flex items-start gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
          <Info className="size-5 shrink-0" aria-hidden="true" />
          Adicione pelo menos um serviço de manutenção para salvar a solicitação.
        </output>
      )}
      <InformacoesDre />
      <DadosSolicitacaoManutencao exibirServidorResponsavel={false} valor={tipoAtendimento} onChange={setTipoAtendimento} />
      <ServicosManutencao valor={servicos} onChange={setServicos} />
      <InformacoesAdicionais valor={informacoes} onChange={setInformacoes} />
      <ConfirmarSolicitacaoManutencaoModal
        aberto={confirmacaoAberta}
        destino="GME/SME"
        onOpenChange={setConfirmacaoAberta}
        onSalvar={() => confirmar(false)}
        onEnviar={() => confirmar(true)}
        processando={isPending}
        erro={erro}
      />
    </div>
  );
}
