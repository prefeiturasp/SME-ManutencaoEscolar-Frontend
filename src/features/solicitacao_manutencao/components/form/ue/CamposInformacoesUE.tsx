import type { DadosInformacoesUE } from "@/features/solicitacao_manutencao/types/solicitacaoManutencao.types";
import { cn } from "@/lib/utils";

type Campo = { chave: keyof DadosInformacoesUE; rotulo: string };

const CAMPOS: Campo[] = [
  { chave: "codesc", rotulo: "CODESC (Código EOL)" },
  { chave: "tipoEscola", rotulo: "Tipo de escola" },
  { chave: "dre", rotulo: "DRE" },
  { chave: "unidadeEducacional", rotulo: "Unidade Educacional" },
  { chave: "subprefeitura", rotulo: "Subprefeitura" },
  { chave: "lote", rotulo: "Lote" },
  { chave: "cep", rotulo: "CEP" },
  { chave: "logradouro", rotulo: "Logradouro" },
  { chave: "numero", rotulo: "Número" },
  { chave: "bairro", rotulo: "Bairro" },
  { chave: "cidade", rotulo: "Cidade" },
  { chave: "estado", rotulo: "Estado" },
];

const CAMPOS_PESQUISA: Campo[] = [
  { chave: "tipoEscola", rotulo: "Tipo de escola" },
  { chave: "dre", rotulo: "Diretoria Regional de Educação" },
  { chave: "subprefeitura", rotulo: "Subprefeitura" },
  { chave: "unidadeEducacional", rotulo: "Unidade Educacional" },
  { chave: "lote", rotulo: "Lote" },
  { chave: "cep", rotulo: "CEP" },
  { chave: "logradouro", rotulo: "Logradouro" },
  { chave: "numero", rotulo: "Número" },
  { chave: "bairro", rotulo: "Bairro" },
  { chave: "estado", rotulo: "Estado" },
  { chave: "cidade", rotulo: "Cidade" },
];

export function CamposInformacoesUE({
  dados,
  pesquisa = false,
}: Readonly<{ dados: Partial<DadosInformacoesUE>; pesquisa?: boolean }>) {
  return (
    <dl
      className={cn(
        "grid grid-cols-1 gap-x-8 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-4",
        pesquisa && "mt-4 rounded-lg bg-gray-100 p-4",
      )}
    >
      {(pesquisa ? CAMPOS_PESQUISA : CAMPOS).map(({ chave, rotulo }) => (
        <div key={chave} className="min-w-0">
          <dt className="leading-tight">{rotulo}:</dt>
          <dd className="break-words font-semibold leading-tight">
            {dados[chave]?.trim() || "Não informado"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
