"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { UnidadePorCodigoEol } from "@/features/unidade_educacional/types/unidadesEducacionais.types";
import type { UnidadeEducacionalUsuario } from "@/features/login/types/login.types";
import { Info, Search } from "lucide-react";
import { mapearInformacoesUE } from "@/features/solicitacao_manutencao/utils/mapearInformacoesUE";
import { CamposInformacoesUE } from "./CamposInformacoesUE";

export function DadosUnidadeEducacional({
  codigo,
  onCodigoChange,
  onPesquisar,
  unidade,
  carregando,
  erro,
  erroVinculo,
}: Readonly<{
  codigo: string;
  onCodigoChange: (codigo: string) => void;
  onPesquisar: () => void;
  unidade?: UnidadePorCodigoEol | UnidadeEducacionalUsuario;
  carregando: boolean;
  erro: boolean;
  erroVinculo?: string;
}>) {
  return (
    <section className="mt-4 rounded-lg bg-white p-6 text-gray">
      <h2 className="text-lg font-semibold">Dados da Unidade Educacional</h2>
      <p className="mt-1 text-sm">
        Preencha os campos com os dados da Unidade Educacional que receberá a solicitação de
        manutenção.
      </p>
      <div className="mt-4 flex items-center gap-1">
        <label htmlFor="codigo-eol" className="text-sm font-semibold">
          CODESC (Código EOL)
        </label>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="Informações sobre o código EOL"
              className="text-primary"
            >
              <Info className="size-4" aria-hidden="true" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Informe o código EOL da UE que receberá a manutenção.</TooltipContent>
        </Tooltip>
      </div>
      <div className="mt-1 flex flex-wrap gap-2">
        <Input
          id="codigo-eol"
          value={codigo}
          onChange={(event) => onCodigoChange(event.target.value)}
          placeholder="Exemplo: 1234567"
          className="max-w-md"
        />
        <Button type="button" disabled={!codigo.trim() || carregando} onClick={onPesquisar}>
          <Search className="size-4" aria-hidden="true" />{" "}
          {carregando ? "Pesquisando..." : "Pesquisar"}
        </Button>
      </div>
      {erro && (
        <p role="alert" className="mt-2 text-xs text-[var(--trash-color)]">
          Digite um código válido.
        </p>
      )}
      {erroVinculo && (
        <p role="alert" className="mt-2 text-xs text-[var(--trash-color)]">
          {erroVinculo}
        </p>
      )}
      {unidade && <CamposInformacoesUE dados={mapearInformacoesUE(unidade)} pesquisa />}
    </section>
  );
}
