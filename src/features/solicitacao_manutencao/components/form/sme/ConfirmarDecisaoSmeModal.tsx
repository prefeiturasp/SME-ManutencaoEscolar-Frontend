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

export function ConfirmarDecisaoSmeModal({
  onFechar,
  onConfirmar,
  processando,
  erro,
  reprovacao = false,
}: Readonly<{
  onFechar: () => void;
  onConfirmar: (observacoes: string) => Promise<void>;
  processando: boolean;
  erro: string;
  reprovacao?: boolean;
}>) {
  const id = useId();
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
      title={reprovacao ? "Reprovar solicitação" : "Aprovar solicitação"}
      cancelLabel="Voltar e revisar"
      cancelClassName="border-primary-dark text-primary-dark"
      confirmLabel={reprovacao ? "Reprovar solicitação" : "Aprovar solicitação"}
      confirmClassName="disabled:text-[var(--blocked-foreground)] disabled:opacity-100"
      confirmDisabled={!isValid || isSubmitting || processando}
      loading={isSubmitting || processando}
      loadingLabel={reprovacao ? "Reprovando..." : "Aprovando..."}
      closeOnConfirm={false}
      onOpenChange={(aberto) => {
        if (!aberto && !isSubmitting && !processando) onFechar();
      }}
      onConfirm={() => handleSubmit(({ observacoes }) => onConfirmar(observacoes))()}
      description={
        <>
          <p className="text-gray">
            {reprovacao
              ? "A solicitação será encerrada e não poderá ser editada ou reenviada. Informe uma justificativa para a reprovação no campo justificativa."
              : "Adicione um comentário no campo “observações” e confirme a aprovação da solicitação. Após o envio, as informações não poderão mais ser editadas."}
          </p>
          <div className="mt-4 space-y-1">
            <Label htmlFor={`${id}-observacoes`} className="text-sm font-semibold">
              {reprovacao ? "Justificativa" : "Observações"}
            </Label>
            <textarea
              id={`${id}-observacoes`}
              {...register("observacoes", {
                onBlur: () => {
                  void trigger("observacoes");
                },
              })}
              placeholder={
                reprovacao ? "Justifique o motivo da reprovação..." : "Digite as considerações..."
              }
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
