"use client";

import { Paperclip, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Controller, FieldPath, FieldValues, useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TAMANHO_MAXIMO_ARQUIVO } from "@/constants/constants";
import { cn } from "@/lib/utils";
import { otimizarImagemNoServidor } from "@/services/arquivos/otimizar-imagem";

import { FormError } from "./FormError";

interface FormFileFieldProps<T extends FieldValues> {
  readonly name: FieldPath<T>;
  readonly label: string;
  readonly multiple?: boolean;
  readonly accept?: string;
  readonly className?: string;
  readonly limparAposSelecao?: boolean;
  readonly helperText?: string;
  readonly variant?: "default" | "documento";
  readonly description?: string;
  readonly exibirErro?: boolean;
  readonly otimizarImagens?: boolean;
}

export function FormFileField<T extends FieldValues>({
  name,
  label,
  multiple = true,
  accept,
  className,
  limparAposSelecao = false,
  helperText = "",
  variant = "default",
  description,
  exibirErro = true,
  otimizarImagens = false,
}: FormFileFieldProps<T>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [otimizando, setOtimizando] = useState(false);
  const [erroOtimizacao, setErroOtimizacao] = useState("");

  const {
    control,
    clearErrors,
    getFieldState,
    formState,
    trigger,
    setError,
  } = useFormContext<T>();

  const errorMessage = getFieldState(name, formState).error?.message;

  const documento = variant === "documento";

  return (
    <div
      className={cn(
        "space-y-1",
        documento && "flex min-h-48 flex-col gap-4 rounded-md border p-5",
        className,
      )}
    >
      <Label htmlFor={String(name)} className={cn(documento && "font-semibold")}>
        {label}
      </Label>

      {documento && description && <p className="text-sm text-gray">{description}</p>}

      <Controller
        control={control}
        name={name}
        render={({ field }) => {
          const arquivos = (field.value as File[] | undefined) ?? [];
          const nomesArquivos = limparAposSelecao
            ? ""
            : arquivos.map((arquivo) => arquivo.name).join(", ");
          const temArquivo = arquivos.length > 0;

          return (
            <div className={cn("flex", documento && "flex flex-1 flex-col gap-6")}>
              {documento && temArquivo && (
                <div className="flex min-w-0 items-center gap-2 rounded-md bg-[#E8F0FF] p-2 text-sm text-gray">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded bg-white text-primary">
                    <Paperclip className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate" title={nomesArquivos}>
                    {nomesArquivos}
                  </span>
                  <button
                    type="button"
                    className="flex size-7 shrink-0 items-center justify-center rounded text-trash-color hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive"
                    aria-label={`Remover arquivo ${nomesArquivos}`}
                    disabled={otimizando}
                    onClick={() => {
                      setErroOtimizacao("");
                      clearErrors(name);
                      field.onChange([]);
                    }}
                  >
                    <Trash2 className="size-5" />
                  </button>
                </div>
              )}
              {documento && !temArquivo && (
                <div className="flex items-center gap-2 px-1 py-2 text-sm text-muted-foreground">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded bg-blocked">
                    <Paperclip className="size-4 text-blocked-foreground" aria-hidden="true" />
                  </span>
                  <span className="text-[#BFBFC2]">Selecione um arquivo</span>
                </div>
              )}

              <Input
                id={String(name)}
                readOnly
                placeholder="Nenhum arquivo selecionado"
                value={nomesArquivos}
                aria-invalid={Boolean(errorMessage)}
                disabled={otimizando}
                onClick={() => inputRef.current?.click()}
                className={cn("cursor-pointer flex-1 rounded-r-none", documento && "sr-only")}
              />

              <input
                ref={inputRef}
                type="file"
                disabled={otimizando}
                multiple={multiple}
                accept={accept}
                className="hidden"
                onChange={(event) => {
                  const novosArquivos = Array.from(event.target.files ?? []);

                  if (novosArquivos.length === 0) return;

                  event.target.value = "";
                  setErroOtimizacao("");
                  clearErrors(name);

                  if (!otimizarImagens) {
                    field.onChange(
                      limparAposSelecao ? [...arquivos, ...novosArquivos] : novosArquivos,
                    );
                    void trigger(name);
                    return;
                  }

                  setOtimizando(true);
                  setError(name, {
                    type: "manual",
                    message: "Aguarde a otimização dos arquivos.",
                  });

                  void Promise.all(
                    novosArquivos.map((arquivo) =>
                      arquivo.size <= TAMANHO_MAXIMO_ARQUIVO
                        ? otimizarImagemNoServidor(arquivo)
                        : Promise.resolve(arquivo),
                    ),
                  )
                    .then((arquivosOtimizados) => {
                      field.onChange(
                        limparAposSelecao
                          ? [...arquivos, ...arquivosOtimizados]
                          : arquivosOtimizados,
                      );
                    })
                    .catch((error_: unknown) => {
                      field.onChange(
                        limparAposSelecao ? [...arquivos, ...novosArquivos] : novosArquivos,
                      );
                      setErroOtimizacao(
                        error_ instanceof Error
                          ? `${error_.message} Os arquivos originais foram mantidos.`
                          : "Não foi possível otimizar as imagens. Os arquivos originais foram mantidos.",
                      );
                    })
                    .finally(() => {
                      setOtimizando(false);
                      clearErrors(name);
                      void trigger(name);
                    });
                }}
              />

              {otimizando && (
                <p className="text-xs text-muted-foreground" role="status">
                  Otimizando arquivos...
                </p>
              )}

              {erroOtimizacao && (
                <p className="text-xs text-destructive" role="alert">
                  {erroOtimizacao}
                </p>
              )}

              <Button
                type="button"
                variant={documento ? "outline" : "default"}
                disabled={otimizando}
                onClick={() => inputRef.current?.click()}
                className={cn(
                  "rounded-l-none rounded-r-md",
                  documento && "mt-auto max-w-full rounded-md",
                )}
              >
                <Upload className="h-4 w-4" />
                {documento && temArquivo ? "Substituir arquivo" : "Escolher arquivo"}
              </Button>
            </div>
          );
        }}
      />

      {!errorMessage && helperText && <p className="text-xs text-muted-foreground">{helperText}</p>}

      {exibirErro && errorMessage && !documento && <FormError message={errorMessage} />}
    </div>
  );
}
