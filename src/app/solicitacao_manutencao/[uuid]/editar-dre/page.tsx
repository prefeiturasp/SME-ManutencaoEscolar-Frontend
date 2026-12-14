import { EditarSolicitacaoDrePage } from "@/features/solicitacao_manutencao/components/form/dre/EditarSolicitacaoDrePage";

export default async function Page({ params }: Readonly<{ params: Promise<{ uuid: string }> }>) {
  const { uuid } = await params;
  return <EditarSolicitacaoDrePage uuid={uuid} />;
}
