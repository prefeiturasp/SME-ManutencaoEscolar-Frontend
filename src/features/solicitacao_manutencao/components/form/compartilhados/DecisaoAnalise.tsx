"use client";

import { FormError } from "@/components/form/FormError";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useId } from "react";

export function DecisaoAnalise({
  situacao,
  dataAlteracao,
  onChange,
  onBlur,
  erro,
  titulo = "Decisão da DRE",
  opcoes = [
    { value: "aprovada_dre", label: "Aprovada (DRE)" },
    { value: "reprovada_dre", label: "Reprovada (DRE)" },
    { value: "necessidade_revisao_ue", label: "Necessidade de revisão (UE)" },
  ],
}: Readonly<{
  situacao: string;
  dataAlteracao: string;
  onChange: (situacao: string) => void;
  onBlur?: () => void;
  erro?: string;
  titulo?: string;
  opcoes?: readonly { value: string; label: string }[];
}>) {
  const id = useId();
  return (
    <Card>
      <section aria-labelledby={`${id}-titulo`} className="space-y-4 p-2 text-gray">
        <div className="space-y-1">
          <h2 id={`${id}-titulo`} className="text-lg font-semibold">
            {titulo}
          </h2>
          <p className="text-sm">
            Selecione o resultado da análise da solicitação. A data da decisão será registrada
            automaticamente.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor={`${id}-situacao`} className="text-sm font-semibold">
              Situação
            </Label>
            <Select
              value={situacao}
              onValueChange={onChange}
              onOpenChange={(aberto) => {
                if (!aberto) onBlur?.();
              }}
            >
              <SelectTrigger
                id={`${id}-situacao`}
                className="w-full"
                onBlur={onBlur}
                aria-invalid={Boolean(erro)}
                aria-describedby={erro ? `${id}-erro` : undefined}
              >
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {opcoes.map((opcao) => (
                  <SelectItem key={opcao.value} value={opcao.value}>
                    {opcao.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {erro && (
              <div id={`${id}-erro`}>
                <FormError message={erro} />
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor={`${id}-data`} className="text-sm font-semibold">
              Data de alteração
            </Label>
            <Input
              id={`${id}-data`}
              value={dataAlteracao}
              placeholder="00/00/0000"
              readOnly
              className="bg-background"
            />
          </div>
        </div>
      </section>
    </Card>
  );
}
