import { DetalheNotificacaoPage } from "@/features/notificacoes/components/DetalheNotificacaoPage";

export default async function Page({ params }: Readonly<{ params: Promise<{ uuid: string }> }>) {
  const { uuid } = await params;
  return <DetalheNotificacaoPage uuid={uuid} />;
}
