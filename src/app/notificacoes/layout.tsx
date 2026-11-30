import { AppShell } from "@/components/layout/AppShell";
import { DomainBreadcrumb } from "@/components/navigation/Breadcrumb/DomainBreadcrumb";

const DOMINIOS_NOTIFICACOES = {
  detalhes: {
    rotuloPlural: "Detalhes",
    ocultarSubsegmentos: true,
  },
};

export default function NotificacoesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <AppShell>
      <div className="pt-[52px]">
        <DomainBreadcrumb
          basePath="/notificacoes"
          baseLabel="Notificações"
          domains={DOMINIOS_NOTIFICACOES}
          className="mb-8 mt-1 text-xs"
        />
        {children}
      </div>
    </AppShell>
  );
}
