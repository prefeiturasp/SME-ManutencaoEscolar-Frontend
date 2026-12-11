
"use client";

import { Download, Paperclip, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import {
  Controller,
  useFormContext,
  useFormState,
  useWatch,
  type FieldPath,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { imagemSchema } from "@/schemas/imagem.schema";
import { otimizarImagemNoServidor } from "@/services/arquivos/otimizar-imagem";
import type { ProfissionalSchema } from "@/features/profissional/schemas/profissional.schema";
import { baixarArquivo } from "@/utils/arquivo";

interface DocumentoFuncaoFieldProps {
  readonly indiceFuncao: number;
  readonly indiceDocumento: number;
  readonly label: string;
}

export function DocumentoFuncaoField({
  indiceFuncao,
  indiceDocumento,
  label,
}: DocumentoFuncaoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [otimizando, setOtimizando] = useState(false);
  const [erroOtimizacao, setErroOtimizacao] = useState("");

  const { clearErrors, control, getFieldState, setError, setValue, trigger } =
    useFormContext<ProfissionalSchema>();

  const nomeCampo =
    `funcoes.${indiceFuncao}.documentos.${indiceDocumento}.arquivo` as const;

  const nomeCampoErro = `${nomeCampo}.0` as FieldPath<ProfissionalSchema>;

  const formStateArquivo = useFormState({
    control,
    name: nomeCampoErro,
  });

  const documentoAtual = useWatch({
    control,
    name: `funcoes.${indiceFuncao}.documentos.${indiceDocumento}` as const,
  });

  return (
    <div className="flex min-h-48 flex-col gap-4 rounded-md border p-5">
      <Label htmlFor={nomeCampo} className="font-semibold">
        {label}
      </Label>

      <p className="text-sm text-gray">
        Selecione o arquivo obrigatório deste cargo.
      </p>

      <Controller
        control={control}
        name={nomeCampo}
        render={({ field, fieldState }) => {
          const arquivos = field.value ?? [];
          const arquivoSelecionado = arquivos[0];

          const nomeAtual =
            documentoAtual?.nome_original ?? "Documento atual";

          const urlAtual = documentoAtual?.uuid
            ? documentoAtual.arquivo_url
            : undefined;

          const nomeExibido =
            arquivoSelecionado?.name ??
            (urlAtual ? nomeAtual : undefined);

          const erroArquivo =
            getFieldState(nomeCampoErro, formStateArquivo).error?.message ??
            fieldState.error?.message;

          return (
            <div className="flex flex-1 flex-col gap-6">
              {nomeExibido ? (
                <div className="flex min-w-0 items-center gap-2 rounded-md bg-[#E8F0FF] p-2 text-sm text-gray">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded bg-white text-primary">
                    <Paperclip className="size-4" />
                  </span>

                  <span
                    className="min-w-0 flex-1 truncate"
                    title={nomeExibido}
                  >
                    {nomeExibido}
                  </span>

                  {!arquivoSelecionado && urlAtual && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <a
                          href={urlAtual}
                          download={nomeAtual}
                          onClick={(event) => {
                            event.preventDefault();
                            void baixarArquivo({
                              nome: nomeAtual,
                              url: urlAtual,
                            });
                          }}
                          aria-label={`Baixar arquivo ${nomeAtual}`}
                          className="flex size-7 shrink-0 items-center justify-center rounded text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <Download className="size-5" />
                        </a>
                      </TooltipTrigger>

                      <TooltipContent>Baixar arquivo</TooltipContent>
                    </Tooltip>
                  )}

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        disabled={otimizando}
                        className="flex size-7 shrink-0 items-center justify-center rounded text-trash-color hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive"
                        aria-label={`Remover arquivo ${nomeExibido}`}
                        onClick={() => {
                          if (arquivoSelecionado) {
                            field.onChange([]);
                          } else {
                            setValue(
                              `funcoes.${indiceFuncao}.documentos.${indiceDocumento}`,
                              {
                                arquivo: [],
                                nome_documento: label,
                              },
                              { shouldDirty: true },
                            );
                          }

                          clearErrors([nomeCampo, nomeCampoErro]);
                        }}
                      >
                        <Trash2 className="size-5" />
                      </button>
                    </TooltipTrigger>

                    <TooltipContent>Excluir arquivo</TooltipContent>
                  </Tooltip>
                </div>
              ) : (
                <div className="flex items-center gap-2 px-1 py-2 text-sm text-muted-foreground">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded bg-blocked">
                    <Paperclip
                      className="size-4 text-blocked-foreground"
                      aria-hidden="true"
                    />
                  </span>

                  <span className="text-[#BFBFC2]">
                    Selecione um arquivo
                  </span>
                </div>
              )}

              {erroOtimizacao && (
                <p className="text-sm text-destructive" role="alert">
                  {erroOtimizacao}
                </p>
              )}

              {erroArquivo && !otimizando && (fieldState.isTouched || arquivoSelecionado) && (
                <p className="text-sm text-destructive" role="alert">
                  {erroArquivo}
                </p>
              )}

              <input
                ref={inputRef}
                disabled={otimizando}
                id={nomeCampo}
                type="file"
                className="hidden"
                onChange={(event) => {
                  const arquivo = event.target.files?.[0];

                  if (!arquivo) return;

                  event.target.value = "";
                  setErroOtimizacao("");

                  const resultadoValidacao = imagemSchema.safeParse(arquivo);
                  if (!resultadoValidacao.success) {
                    field.onChange([arquivo]);
                    field.onBlur();
                    void trigger(nomeCampo);
                    return;
                  }

                  setOtimizando(true);
                  setError(nomeCampo, {
                    type: "manual",
                    message: "Aguarde a otimização da imagem.",
                  });
                  void otimizarImagemNoServidor(arquivo)
                    .then((arquivoOtimizado) => {
                      field.onChange([arquivoOtimizado]);
                      field.onBlur();
                    })
                    .catch((error_: unknown) => {
                      field.onChange([arquivo]);
                      field.onBlur();
                      setErroOtimizacao(
                        error_ instanceof Error
                          ? `${error_.message} O arquivo original foi mantido.`
                          : "Não foi possível otimizar a imagem. O arquivo original foi mantido.",
                      );
                    })
                    .finally(() => {
                      setOtimizando(false);
                      clearErrors(nomeCampo);
                      void trigger(nomeCampo);
                    });
                }}
              />

              {otimizando && (
                <p className="text-xs text-muted-foreground" role="status">
                  Otimizando imagem...
                </p>
              )}

              <Button
                type="button"
                disabled={otimizando}
                variant="outline"
                onClick={() => inputRef.current?.click()}
                className="mt-auto max-w-full rounded-md"
              >
                <Upload className="size-4" />
                {nomeExibido ? "Substituir arquivo" : "Escolher arquivo"}
              </Button>
            </div>
          );
        }}
      />
    </div>
  );
}
