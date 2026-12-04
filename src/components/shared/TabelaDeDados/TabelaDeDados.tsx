import { cn } from "@/lib/utils";

import { DataTableProps } from "./types/TabelaDeDados.type";

const ELEMENTOS_INTERATIVOS = "a, button, input, label, select, textarea";

export function TabelaDeDados<T>({
  dados,
  colunas,
  obterChave,
  classNameLinha,
  aoClicarLinha,
  atualizando = false,
}: Readonly<DataTableProps<T>>) {
  return (
    <div
      className="w-full min-w-0 overflow-x-auto rounded-lg border border-b-0 border-gray-light"
      aria-busy={atualizando}
    >
      <table className="w-full min-w-max border-collapse text-sm text-gray">
        <thead className="border-b bg-white-smoke">
          <tr>
            {colunas.map((coluna) => (
              <th
                key={coluna.id}
                scope="col"
                className={cn("border-b border-gray-light px-2 py-4", coluna.classNameCabecalho)}
              >
                {coluna.cabecalho ?? coluna.titulo ?? (
                  <span className="sr-only">{coluna.tituloAcessivel}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {dados.map((item) => {
            const classeLinha =
              typeof classNameLinha === "function" ? classNameLinha(item) : classNameLinha;

            return (
              <tr
                key={obterChave(item)}
                className={
                  aoClicarLinha
                    ? cn("cursor-pointer hover:bg-white-smoke", classeLinha)
                    : classeLinha
                }
                onClick={
                  aoClicarLinha
                    ? (evento) => {
                        if ((evento.target as HTMLElement).closest(ELEMENTOS_INTERATIVOS)) return;
                        aoClicarLinha(item);
                      }
                    : undefined
                }
              >
                {colunas.map((coluna) => {
                  const classeCelula =
                    typeof coluna.classNameCelula === "function"
                      ? coluna.classNameCelula(item)
                      : coluna.classNameCelula;

                  return (
                    <td
                      key={coluna.id}
                      className={cn("border-b border-gray-light px-2 py-2", classeCelula)}
                    >
                      {coluna.renderizar(item)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
