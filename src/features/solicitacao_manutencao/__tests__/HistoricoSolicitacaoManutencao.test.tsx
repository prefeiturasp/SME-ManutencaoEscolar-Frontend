import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BotaoHistoricoSolicitacao, HistoricoSolicitacaoManutencao } from "../components/form/compartilhados/HistoricoSolicitacaoManutencao";

const hook = vi.hoisted(() => vi.fn());
const opcoes = vi.hoisted(() => ({ ausentes: false }));
vi.mock("../hooks/useHistoricoSolicitacaoManutencao", () => ({
  useHistoricoSolicitacaoManutencao: hook,
}));
vi.mock("../hooks/useOpcoesSolicitacaoManutencao", () => ({
  useOpcoesSolicitacaoManutencao: (campo: string) =>
    opcoes.ausentes
      ? { data: undefined }
      : campo === "fases"
        ? { data: [{ value: "solicitacao", label: "Solicitação" }] }
        : {
            data: {
              solicitacao: [{ value: "aguardando_analise_dre", label: "Aguardando análise DRE" }],
            },
          },
}));
vi.mock("@/components/shared/LoadingGlobal/LoadingGlobal", () => ({
  LoadingGlobal: () => <div>carregando</div>,
}));

const registro = {
  uuid: "h1",
  situacao: "aguardando_analise_dre",
  fase: "solicitacao",
  data_hora: "2026-11-20T14:30:00",
  nome: "Maria",
  registro_funcional: "123",
  observacoes: "Ajustar fotos",
};

it("abre e fecha o histórico para uma solicitação enviada", async () => {
  hook.mockReturnValue({ isPending: false, isError: false, data: [registro] });
  render(<BotaoHistoricoSolicitacao uuid="s1" />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Histórico da solicitação" }));
  expect(screen.getByText("Ajustar fotos")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Fechar" }));
  expect(screen.queryByText("Ajustar fotos")).not.toBeInTheDocument();
});

function abrir(onAbertoChange = vi.fn(), aberto = true) {
  render(
    <HistoricoSolicitacaoManutencao uuid="s1" aberto={aberto} onAbertoChange={onAbertoChange} />,
  );
  return onAbertoChange;
}

describe("HistoricoSolicitacaoManutencao", () => {
  beforeEach(() => {
    hook.mockReset();
    opcoes.ausentes = false;
  });

  it("exibe valores originais enquanto as opções não estão disponíveis", () => {
    opcoes.ausentes = true;
    hook.mockReturnValue({ isPending: false, isError: false, data: [registro] });
    abrir();
    expect(screen.getByText("aguardando_analise_dre")).toBeInTheDocument();
    expect(screen.getByText("Fase: solicitacao")).toBeInTheDocument();
  });

  it("mostra os cards do histórico", () => {
    hook.mockReturnValue({ isPending: false, isError: false, data: [registro] });
    abrir();
    expect(screen.getByText("Histórico da solicitação")).toBeInTheDocument();
    expect(screen.getByText("Aguardando análise DRE")).toBeInTheDocument();
    expect(screen.getByText("Fase: Solicitação")).toBeInTheDocument();
    expect(screen.getByText("20/11/2026")).toBeInTheDocument();
    expect(screen.getByText("14:30h")).toBeInTheDocument();
    expect(screen.getByText("Maria - 123")).toBeInTheDocument();
    expect(screen.getByText("Ajustar fotos")).toBeInTheDocument();
  });

  it("trata valores ausentes ou desconhecidos", () => {
    hook.mockReturnValue({
      isPending: false,
      isError: false,
      data: [
        {
          ...registro,
          uuid: "a",
          nome: null,
          observacoes: "",
          data_hora: "x",
          situacao: "outra",
          fase: "",
        },
        { ...registro, uuid: "b", registro_funcional: null },
      ],
    });
    abrir();
    expect(screen.getByText("outra")).toBeInTheDocument();
    expect(screen.getByText("Maria")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Justificativa:")).toHaveLength(1);
  });

  it("mostra carregando, vazio e erro", async () => {
    hook.mockReturnValue({ isPending: true });
    const { unmount } = render(
      <HistoricoSolicitacaoManutencao uuid="s1" aberto onAbertoChange={vi.fn()} />,
    );
    expect(screen.getByText("carregando")).toBeInTheDocument();
    unmount();

    hook.mockReturnValue({ isPending: false, isError: false, data: [] });
    const vazio = render(
      <HistoricoSolicitacaoManutencao uuid="s1" aberto onAbertoChange={vi.fn()} />,
    );
    expect(screen.getByText("Esta solicitação ainda não possui histórico.")).toBeInTheDocument();
    vazio.unmount();

    const refetch = vi.fn();
    hook.mockReturnValue({ isPending: false, isError: true, refetch });
    abrir();
    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("fecha pelo botão Fechar", async () => {
    hook.mockReturnValue({ isPending: false, isError: false, data: [] });
    const onChange = abrir();
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onChange).toHaveBeenCalledWith(false);
  });
});
