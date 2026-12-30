"use client";

import { FormError } from "@/components/form/FormError";
import { ConfirmDialog } from "@/components/ui/confirmaDialogo";
import { Label } from "@/components/ui/label";
import { toastSucesso } from "@/components/ui/toast-custom";
import { useEnviarSolicitacaoGmeSme } from "@/features/solicitacao_manutencao/hooks/useEnviarSolicitacaoGmeSme";
import { useReprovarSolicitacaoDre } from "@/features/solicitacao_manutencao/hooks/useReprovarSolicitacaoDre";
import { useRevisarSolicitacaoDre } from "@/features/solicitacao_manutencao/hooks/useRevisarSolicitacaoDre";
import {
  enviarSolicitacaoGmeSmeSchema,
  type EnviarSolicitacaoGmeSmeFormData,
} from "@/features/solicitacao_manutencao/schemas/analiseDreSchema";
import type { SituacaoDre } from "@/features/solicitacao_manutencao/types/analiseDre.types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";

const textosDecisao: Record<
  SituacaoDre,
  { titulo: string; confirmacao: string; descricao: string; placeholder: string; erro: string }
> = {
  aprovada_dre: {
    titulo: "Enviar solicitação para GME/SME",
    confirmacao: "Enviar para GME/SME",
    placeholder: "Digite as considerações...",
    erro: "Não foi possível enviar a solicitação. Tente novamente.",
    descricao:
      "Adicione um comentário no campo “observações” e confirme o envio da solicitação para aprovação da GME/SME. Após o envio, as informações não poderão mais ser editadas.",
  },
  reprovada_dre: {
    titulo: "Reprovar solicitação",
    confirmacao: "Reprovar solicitação",
    placeholder: "Justifique o motivo da reprovação...",
    erro: "Não foi possível reprovar a solicitação. Tente novamente.",
    descricao:
      "A solicitação será encerrada e não poderá ser editada ou reenviada. Informe uma justificativa para a reprovação no campo justificativa.",
  },
  necessidade_revisao_ue: {
    titulo: "Solicitar revisão",
    confirmacao: "Devolver para UE",
    placeholder: "Indique o que necessita ser alterado...",
    erro: "Não foi possível devolver a solicitação para revisão. Tente novamente.",
    descricao:
      "A solicitação será devolvida à unidade educacional para revisão. Utilize o campo de justificativa para indicar o que necessita ser alterado.",
  },
};

export function EnviarSolicitacaoGmeSmeModal({
  uuid,
  situacao,
  dataAlteracao,
  onFechar,
}: Readonly<{ uuid: string; situacao: SituacaoDre; dataAlteracao: string; onFechar: () => void }>) {
  const id = useId();
  const reprovada = situacao === "reprovada_dre";
  const revisao = situacao === "necessidade_revisao_ue";
  const router = useRouter();
  const { mutateAsync: enviarSolicitacao, isPending: enviando } = useEnviarSolicitacaoGmeSme();
  const { mutateAsync: reprovarSolicitacao, isPending: reprovando } = useReprovarSolicitacaoDre();
  const { mutateAsync: revisarSolicitacao, isPending: revisando } = useRevisarSolicitacaoDre();
  const isPending = enviando || reprovando || revisando;
  const envioEmAndamento = useRef(false);
  const {
    register,
    handleSubmit,
    trigger,
    formState: { isValid, isSubmitting, errors },
  } = useForm<EnviarSolicitacaoGmeSmeFormData>({
    resolver: zodResolver(enviarSolicitacaoGmeSmeSchema),
    mode: "onChange",
    defaultValues: { observacoes: "" },
  });
  const [erro, setErro] = useState("");

  async function enviar(dados: EnviarSolicitacaoGmeSmeFormData) {
    if (envioEmAndamento.current) return;
    envioEmAndamento.current = true;
    setErro("");
    try {
      const dadosEnvio = {
        uuid,
        situacao,
        observacoes: dados.observacoes,
        data_alteracao: dataAlteracao,
      };
      let resultado;
      switch (situacao) {
        case "aprovada_dre":
          resultado = await enviarSolicitacao(dadosEnvio);
          break;
        case "reprovada_dre":
          resultado = await reprovarSolicitacao(dadosEnvio);
          break;
        case "necessidade_revisao_ue":
          resultado = await revisarSolicitacao(dadosEnvio);
          break;
      }
      if (!resultado.success) {
        setErro(resultado.message || resultado.title);
        return;
      }
      toastSucesso({
        titulo: "Sucesso!",
        descricao: resultado.data.detail,
      });
      router.push("/solicitacao_manutencao");
      onFechar();
    } catch {
      setErro(textosDecisao[situacao].erro);
    } finally {
      envioEmAndamento.current = false;
    }
  }

  return (
    <ConfirmDialog
      open
      size="md"
      title={textosDecisao[situacao].titulo}
      cancelLabel="Voltar e revisar"
      confirmLabel={textosDecisao[situacao].confirmacao}
      confirmClassName="disabled:text-blocked-foreground disabled:opacity-100"
      confirmDisabled={!isValid || isSubmitting || isPending}
      loading={isPending || isSubmitting}
      loadingLabel={reprovada ? "Reprovando..." : "Enviando..."}
      closeOnConfirm={false}
      onOpenChange={(aberto) => {
        if (!aberto && !envioEmAndamento.current) onFechar();
      }}
      onConfirm={() => handleSubmit(enviar)()}
      description={
        <>
          <p className="text-gray">{textosDecisao[situacao].descricao}</p>
          <div className="mt-4 space-y-1">
            <Label htmlFor={`${id}-observacoes`} className="text-sm font-semibold">
              {reprovada || revisao ? "Justificativa" : "Observações"}
            </Label>
            <textarea
              id={`${id}-observacoes`}
              {...register("observacoes", {
                onChange: () => setErro(""),
                onBlur: () => {
                  void trigger("observacoes");
                },
              })}
              placeholder={textosDecisao[situacao].placeholder}
              disabled={isPending || isSubmitting}
              aria-invalid={Boolean(errors.observacoes)}
              aria-describedby={errors.observacoes ? `${id}-observacoes-erro` : undefined}
              className="h-20 w-full resize-none rounded-lg border border-input bg-white p-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
            />
            {errors.observacoes && (
              <div id={`${id}-observacoes-erro`}>
                <FormError message={errors.observacoes.message} />
              </div>
            )}
          </div>
          {erro && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {erro}
            </p>
          )}
        </>
      }
    />
  );
}
