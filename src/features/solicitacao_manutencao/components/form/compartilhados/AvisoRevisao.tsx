"use client";

import type { SolicitacaoManutencaoDetalhe } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { CircleAlert } from "lucide-react";
import { useState } from "react";
import { JustificativaRevisaoModal } from "../ue/JustificativaRevisaoModal";

export function AvisoRevisao({
  solicitacao,
  origem = "SME",
}: Readonly<{ solicitacao: SolicitacaoManutencaoDetalhe; origem?: "DRE" | "SME" }>) {
  const [aberto, setAberto] = useState(false);
  const ehDre = origem === "DRE";

  return (
    <>
      <div
        className={`flex items-start gap-2 rounded-md bg-orange-100 px-4 py-3 text-sm text-primary ${ehDre ? "font-bold" : ""}`}
      >
        <CircleAlert aria-hidden="true" className="size-5 shrink-0" strokeWidth={3} />
        <p>
          O usuário RF {solicitacao.username?.trim() || "não informado"} -{" "}
          {solicitacao.nome_usuario?.trim() || "Nome não informado"} apontou a necessidade de
          revisão para essa solicitação.{" "}
          <button
            type="button"
            onClick={() => setAberto(true)}
            className="cursor-pointer text-orange-600 underline focus-visible:outline-2 focus-visible:outline-primary"
          >
            Clique aqui
          </button>{" "}
          para exibir a mensagem inserida pela {ehDre ? "DRE" : "GME/SME"}.
        </p>
      </div>
      <JustificativaRevisaoModal
        aberto={aberto}
        onOpenChange={setAberto}
        justificativa={solicitacao.observacoes_ultima_analise}
        descricao={
          ehDre
            ? "Confira a justificativa registrada pela Diretoria Regional de Educação."
            : "Confira a justificativa registrada pela GME/SME."
        }
      />
    </>
  );
}
