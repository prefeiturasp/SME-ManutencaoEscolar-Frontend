"use client";

import { FiltroComboBoxField } from "@/components/filtro/FiltroComboBoxField";
import { Button } from "@/components/ui/button";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search } from "lucide-react";
import { useOpcoesNotificacoes } from "../hooks/useNotificacoes";
import type { NotificacaoFiltrosValues } from "../types/notificacoes.types";

type NotificacoesFiltrosProps = Readonly<{
  values: NotificacaoFiltrosValues;
  onChange: <Campo extends keyof NotificacaoFiltrosValues>(
    campo: Campo,
    valor: NotificacaoFiltrosValues[Campo],
  ) => void;
  onSearch: () => void;
  onClear: () => void;
}>;

export function NotificacoesFiltros({
  values,
  onChange,
  onSearch,
  onClear,
}: NotificacoesFiltrosProps) {
  const opcoes = useOpcoesNotificacoes();
  const indisponivel = opcoes.isPending || opcoes.isError;

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch();
      }}
    >
      {opcoes.isError && (
        <p role="alert">
          Não foi possível carregar as opções dos filtros.{" "}
          <button type="button" onClick={() => void opcoes.refetch()}>
            Tentar novamente
          </button>
        </p>
      )}
      <CardHeader className="p-0">
        <CardTitle className="text-xl font-bold text-gray">Refine sua busca</CardTitle>
        <CardDescription>Utilize o filtro para localizar as notificações.</CardDescription>
      </CardHeader>
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-6">
        <div className="space-y-1 md:col-span-2">
          <Label htmlFor="codigo-notificacao">Código da notificação</Label>
          <Input
            id="codigo-notificacao"
            placeholder="Exemplo: 12345"
            value={values.codigo}
            onChange={(event) => onChange("codigo", event.target.value)}
          />
        </div>
        <div className="space-y-1 md:col-span-2">
          <Label htmlFor="tipo-notificacao">Tipo da notificação</Label>
          <FiltroComboBoxField
            id="tipo-notificacao"
            aria-label="Tipo da notificação"
            value={values.tipo}
            options={opcoes.data?.tipos ?? []}
            disabled={indisponivel}
            onChange={(value) => onChange("tipo", value)}
          />
        </div>
        <div className="space-y-1 md:col-span-2">
          <Label htmlFor="categoria-notificacao">Categoria</Label>
          <FiltroComboBoxField
            id="categoria-notificacao"
            aria-label="Categoria"
            value={values.categoria}
            options={opcoes.data?.categorias ?? []}
            disabled={indisponivel}
            onChange={(value) => onChange("categoria", value)}
          />
        </div>
        <div className="space-y-1 md:col-span-3">
          <Label htmlFor="titulo-notificacao">Título da notificação</Label>
          <Input
            id="titulo-notificacao"
            placeholder="Digite o título"
            value={values.titulo}
            onChange={(event) => onChange("titulo", event.target.value)}
          />
        </div>
        <div className="space-y-1 md:col-span-3">
          <Label htmlFor="situacao-notificacao">Situação</Label>
          <FiltroComboBoxField
            id="situacao-notificacao"
            aria-label="Situação"
            value={values.situacao}
            options={opcoes.data?.situacoes ?? []}
            disabled={indisponivel}
            onChange={(value) => onChange("situacao", value)}
          />
        </div>
      </div>
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" className="bg-white" onClick={onClear}>
          Limpar filtros
        </Button>
        <Button type="submit" variant="outline" className="bg-white">
          <Search />
          Buscar notificação
        </Button>
      </div>
    </form>
  );
}
