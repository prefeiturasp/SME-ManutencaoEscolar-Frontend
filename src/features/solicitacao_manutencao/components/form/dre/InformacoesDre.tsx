"use client";

import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { Building2, Info } from "lucide-react";
import type { SolicitacaoManutencaoDetalhe } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";

export function InformacoesDre({
  solicitacao,
}: Readonly<{ solicitacao?: SolicitacaoManutencaoDetalhe }> = {}) {
  const usuario = useUsuarioStore((state) => state.usuario);
  const diretoria = solicitacao ? solicitacao.diretoria_regional : usuario?.diretoriaRegional;
  const nomeSolicitante = solicitacao ? solicitacao.criado_por_nome : usuario?.nome;
  const identificadorSolicitante = solicitacao
    ? solicitacao.criado_por_username
    : usuario?.codigoRfOuCpf;
  const dre = typeof diretoria === "object" ? diretoria : null;
  const endereco = dre?.dados;
  const campos = [
    ["CODESC (Código EOL)", dre?.codigo],
    ["Tipo de escola", "-"],
    [
      "DRE",
      dre?.nome_curto ?? dre?.nome ?? (typeof diretoria === "string" ? diretoria : undefined),
    ],
    [
      "Solicitante",
      nomeSolicitante
        ? [nomeSolicitante, identificadorSolicitante?.trim()].filter(Boolean).join(" - ")
        : undefined,
    ],
    ["Subprefeitura", "-"],
    ["Lote", dre?.lote?.nome?.trim() || "-"],
    ["CEP", endereco?.cep],
    ["Logradouro", endereco?.logradouro],
    ["Número", endereco?.numero],
    ["Bairro", endereco?.bairro],
    ["Cidade", endereco?.municipio],
    ["Estado", endereco?.uf],
  ];
  return (
    <section aria-label="Informações da DRE" className="rounded-lg bg-white p-6 text-gray">
      <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Building2 className="size-5" aria-hidden="true" />
        </span>
        <span>Informações da DRE</span>
      </h2>
      {!diretoria && !solicitacao && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          O usuário precisa ter uma DRE vinculada.
        </p>
      )}
      <dl className="grid grid-cols-1 gap-x-8 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {campos.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt>{rotulo}:</dt>
            <dd className="font-semibold">{valor || "Não informado"}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 flex items-start gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
        <Info className="size-5 shrink-0" aria-hidden="true" />
        As informações da Diretoria Regional de Educação e do solicitante são preenchidas
        automaticamente com os dados cadastrados no sistema.
      </p>
    </section>
  );
}
