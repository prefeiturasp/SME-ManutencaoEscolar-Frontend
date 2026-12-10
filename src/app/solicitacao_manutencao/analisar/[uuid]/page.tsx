import { AnalisarSolicitacaoPorPerfil } from "@/features/solicitacao_manutencao/components/form/compartilhados/AnalisarSolicitacaoPorPerfil";

export default async function Page({ params }: Readonly<{ params: Promise<{ uuid: string }> }>) {
  const { uuid } = await params;
  return <AnalisarSolicitacaoPorPerfil uuid={uuid} />;
}
