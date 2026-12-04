"use client";

import { BellIcon } from "@/components/icons/BellIcon";
import { useRouter } from "next/navigation";
import { useQuantidadeNotificacoesNaoLidas } from "../hooks/useNotificacoes";

const LIMITE_EXIBICAO = 99;

export function BotaoNotificacoes() {
  const router = useRouter();
  const { data } = useQuantidadeNotificacoesNaoLidas();
  const quantidade = data?.quantidade ?? 0;
  const rotuloQuantidade =
    quantidade > LIMITE_EXIBICAO ? `${LIMITE_EXIBICAO}+` : String(quantidade);

  return (
    <button
      type="button"
      className="flex h-full min-w-15.5 flex-col items-center justify-center gap-1 text-zinc-400 hover:text-zinc-600 mr-4 cursor-pointer mr-8"
      aria-label={
        quantidade > 0 ? `Abrir notificações (${quantidade} não lidas)` : "Abrir notificações"
      }
      onClick={() => router.push("/notificacoes")}
    >
      <span className="relative">
        <BellIcon className="size-7 fill-blue-800 text-blue-800" />
        {quantidade > 0 && (
          <span
            data-testid="quantidade-notificacoes"
            className={`absolute -right-2 -top-1.5 flex size-4.5 shrink-0 items-center justify-center rounded-full bg-red-600 font-bold leading-none text-white ${
              rotuloQuantidade.length > 2 ? "text-[7px]" : "text-[9px]"
            }`}
          >
            {rotuloQuantidade}
          </span>
        )}
      </span>

      <span className="text-[14px] leading-none">Notificações</span>
    </button>
  );
}