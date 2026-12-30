"use client";

import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { Button } from "@/components/ui/button";
import { toastSucesso } from "@/components/ui/toast-custom";
import { useSolicitarRevisaoSme } from "@/features/solicitacao_manutencao/hooks/useSolicitarRevisaoSme";
import { useReprovarSolicitacaoSme } from "@/features/solicitacao_manutencao/hooks/useReprovarSolicitacaoSme";
import { useAprovarSolicitacaoSme } from "@/features/solicitacao_manutencao/hooks/useAprovarSolicitacaoSme";
import { buscarSolicitacaoManutencaoAction } from "@/features/solicitacao_manutencao/services/buscarSolicitacaoManutencao.api";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import { formatarData, formatarDataHora } from "@/utils/formatadores";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { DetalhesSolicitacaoManutencao } from "../compartilhados/DetalhesSolicitacaoManutencao";
import { DecisaoAnalise } from "../compartilhados/DecisaoAnalise";
import { ConfirmarDecisaoSmeModal } from "./ConfirmarDecisaoSmeModal";
import { BotaoHistoricoSolicitacao } from "../compartilhados/HistoricoSolicitacaoManutencao";

export function AnalisarSolicitacaoManutencaoPage({ uuid }: Readonly<{ uuid: string }>) {
  const [situacao, setSituacao] = useState("");
  const [dataDecisao, setDataDecisao] = useState("");
  const reprovacao = situacao === "Reprovado GME/SME";
  const revisao = situacao === "Necessidade de revisão (DRE)";
  const situacaoDisponivel = situacao === "Aprovado GME/SME" || reprovacao || revisao;
  const [modalAberto, setModalAberto] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const envioEmAndamento = useRef(false);
  const router = useRouter();
  const { mutateAsync: aprovar, isPending: aprovando } = useAprovarSolicitacaoSme();
  const { mutateAsync: reprovar, isPending: reprovando } = useReprovarSolicitacaoSme();
  const { mutateAsync: solicitarRevisao, isPending: revisando } = useSolicitarRevisaoSme();
  const processando = aprovando || reprovando || revisando;
  const perfil = useUsuarioStore((state) => state.usuario?.perfil?.codigo);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["solicitacoes-manutencao", "detalhe", uuid],
    queryFn: () => buscarSolicitacaoManutencaoAction(uuid),
    enabled: perfil === "SME",
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });
  async function confirmarDecisao(observacoes: string) {
    if (envioEmAndamento.current) return;
    envioEmAndamento.current = true;
    setErroEnvio("");
    try {
      const dados = { uuid, observacoes, data_alteracao: dataDecisao };
      let resultado;
      if (revisao) {
        resultado = await solicitarRevisao({ ...dados, situacao: "necessidade_revisao_dre" });
      } else if (reprovacao) {
        resultado = await reprovar({ ...dados, situacao: "reprovada_gme_sme" });
      } else {
        resultado = await aprovar({ ...dados, situacao: "aprovada_gme_sme" });
      }
      if (resultado.success) {
        toastSucesso({ titulo: "Sucesso!", descricao: resultado.data.detail });
        setModalAberto(false);
        router.push("/solicitacao_manutencao");
      } else {
        setErroEnvio(resultado.message || resultado.title);
      }
    } catch {
      let mensagem = "Não foi possível aprovar a solicitação. Tente novamente.";
      if (revisao) {
        mensagem = "Não foi possível solicitar a revisão. Tente novamente.";
      } else if (reprovacao) {
        mensagem = "Não foi possível reprovar a solicitação. Tente novamente.";
      }
      setErroEnvio(mensagem);
    } finally {
      envioEmAndamento.current = false;
    }
  }
  if (perfil !== "SME") return <p role="alert">A análise está disponível apenas para a GME/SME.</p>;
  if (isPending) return <LoadingGlobal local exibir titulo="Carregando a solicitação..." />;
  if (isError)
    return (
      <div role="alert">
        <p>Não foi possível carregar a solicitação.</p>
        <Button type="button" onClick={() => void refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  if (data.situacao !== "aguardando_analise_gme_sme")
    return <p role="alert">Esta solicitação não está disponível para análise da GME/SME.</p>;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Detalhes da solicitação</h1>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="big-xxs">
            <Link href="/solicitacao_manutencao">Voltar</Link>
          </Button>
          <BotaoHistoricoSolicitacao uuid={uuid} />
          <Button
            type="button"
            variant={situacaoDisponivel ? "default" : "blocked"}
            disabled={!situacaoDisponivel || processando}
            onClick={() => {
              setErroEnvio("");
              setModalAberto(true);
            }}
          >
            Salvar
          </Button>
        </div>
      </div>
      {modalAberto && (
        <ConfirmarDecisaoSmeModal
          reprovacao={reprovacao}
          revisao={revisao}
          onFechar={() => setModalAberto(false)}
          onConfirmar={confirmarDecisao}
          processando={processando}
          erro={erroEnvio}
        />
      )}
      <DetalhesSolicitacaoManutencao solicitacao={data} exibirSituacao />
      <DecisaoAnalise
        titulo="Decisão da GME/SME"
        opcoes={[
          { value: "Aprovado GME/SME", label: "Aprovado GME/SME" },
          { value: "Reprovado GME/SME", label: "Reprovado GME/SME" },
          { value: "Necessidade de revisão (DRE)", label: "Necessidade de revisão (DRE)" },
        ]}
        situacao={situacao}
        dataAlteracao={formatarData(dataDecisao)}
        onChange={(valor) => {
          setSituacao(valor);
          setDataDecisao(new Date().toISOString());
        }}
      />
      <div className="text-xs font-bold text-gray">
        <p>
          INSERIDO por {data.criado_por_nome || "Não informado"} em{" "}
          {data.criado_em ? formatarDataHora(data.criado_em) : "Não informado"}
        </p>
        <p>
          ALTERADO por {data.atualizado_por_nome || "Não informado"} em{" "}
          {data.atualizado_em ? formatarDataHora(data.atualizado_em) : "Não informado"}
        </p>
      </div>
    </div>
  );
}
