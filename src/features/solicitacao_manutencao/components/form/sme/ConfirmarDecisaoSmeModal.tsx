"use client";

import { FormError } from "@/components/form/FormError";
import { ConfirmDialog } from "@/components/ui/confirmaDialogo";
import { Label } from "@/components/ui/label";
import {
  enviarSolicitacaoGmeSmeSchema,
  type EnviarSolicitacaoGmeSmeFormData,
} from "@/features/solicitacao_manutencao/schemas/analiseDreSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";

function obterTextos(revisao: boolean, reprovacao: boolean) {
  if (revisao) {
    return {
      titulo: "Solicitar revisão",
      confirmacao: "Devolver para DRE",
      carregando: "Enviando...",
      descricao:
        "A solicitação será devolvida à Diretoria Regional de Educação para revisão. Utilize o campo de justificativa para indicar o que necessita ser alterado.",
      campo: "Justificativa",
      placeholder: "Indique o que necessita ser alterado...",
    };
  }
  if (reprovacao) {
    return {
      titulo: "Reprovar solicitação",
      confirmacao: "Reprovar solicitação",
      carregando: "Reprovando...",
      descricao:
        "A solicitação será encerrada e não poderá ser editada ou reenviada. Informe uma justificativa para a reprovação no campo justificativa.",
      campo: "Justificativa",
      placeholder: "Justifique o motivo da reprovação...",
    };
  }
  return {
    titulo: "Aprovar solicitação",
    confirmacao: "Aprovar solicitação",
    carregando: "Aprovando...",
    descricao:
      "Adicione um comentário no campo “observações” e confirme a aprovação da solicitação. Após o envio, as informações não poderão mais ser editadas.",
    campo: "Observações",
    placeholder: "Digite as considerações...",
  };
}

export function ConfirmarDecisaoSmeModal({
  onFechar,
  onConfirmar,
  processando,
  erro,
  reprovacao = false,
  revisao = false,
}: Readonly<{
  onFechar: () => void;
  onConfirmar: (observacoes: string) => Promise<void>;
  processando: boolean;
  erro: string;
  reprovacao?: boolean;
  revisao?: boolean;
}>) {
  const id = useId();
  const textos = obterTextos(revisao, reprovacao);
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
  return (
    <ConfirmDialog
      open
      size="md"
      descriptionClassName="w-full"
      title={textos.titulo}
      cancelLabel="Voltar e revisar"
      cancelClassName="border-primary-dark text-primary-dark"
      confirmLabel={textos.confirmacao}
      confirmClassName="disabled:text-[var(--blocked-foreground)] disabled:opacity-100"
      confirmDisabled={!isValid || isSubmitting || processando}
      loading={isSubmitting || processando}
      loadingLabel={textos.carregando}
      closeOnConfirm={false}
      onOpenChange={(aberto) => {
        if (!aberto && !isSubmitting && !processando) onFechar();
      }}
      onConfirm={() => handleSubmit(({ observacoes }) => onConfirmar(observacoes))()}
      description={
        <>
          <p className="text-gray">{textos.descricao}</p>
          <div className="mt-4 space-y-1">
            <Label htmlFor={`${id}-observacoes`} className="text-sm font-semibold">
              {textos.campo}
            </Label>
            <textarea
              id={`${id}-observacoes`}
              {...register("observacoes", {
                onBlur: () => {
                  void trigger("observacoes");
                },
              })}
              placeholder={textos.placeholder}
              disabled={processando || isSubmitting}
              aria-invalid={Boolean(errors.observacoes)}
              aria-describedby={errors.observacoes ? `${id}-erro` : undefined}
              className="h-20 w-full resize-none rounded-lg border border-input bg-white p-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
            />
            {errors.observacoes && (
              <div id={`${id}-erro`}>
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
