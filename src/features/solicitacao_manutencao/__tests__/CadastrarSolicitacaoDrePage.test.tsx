import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { CadastrarSolicitacaoDrePage } from "../components/form/dre/CadastrarSolicitacaoDrePage";

const mutateDre = vi.fn();
vi.mock("@/hooks/useFeedbackEntidade", () => ({
  useFeedbackEntidade: () => ({ tratarResultado: vi.fn(), tratarErroInesperado: vi.fn() }),
}));
vi.mock("@/features/solicitacao_manutencao/hooks/useCriarSolicitacaoDre", () => ({
  useCriarSolicitacaoDre: () => ({ mutate: mutateDre, isPending: false }),
}));
vi.mock("@/stores/useUsuarioStore", () => ({
  useUsuarioStore: (selector: (state: object) => unknown) =>
    selector({ usuario: { diretoriaRegional: { codigo: "108500" } } }),
}));
vi.mock("../components/form/dre/InformacoesDre", () => ({ InformacoesDre: () => null }));
vi.mock("../components/form/compartilhados/DadosSolicitacaoManutencao", () => ({
  DadosSolicitacaoManutencao: ({ onChange }: { onChange: (value: string) => void }) => (
    <button onClick={() => onChange("comum")}>Selecionar atendimento</button>
  ),
}));
vi.mock("../components/form/compartilhados/ServicosManutencao", () => ({
  ServicosManutencao: ({ onChange }: { onChange: (value: object[]) => void }) => (
    <button
      onClick={() =>
        onChange([
          {
            id: "1",
            servico: "servico-1",
            local_reparo: "Cozinha",
            descricao: "Reparo",
            arquivos: [new File(["foto"], "foto.jpg", { type: "image/jpeg" })],
          },
        ])
      }
    >
      Adicionar serviço
    </button>
  ),
}));
vi.mock("../components/form/compartilhados/InformacoesAdicionais", () => ({
  InformacoesAdicionais: () => null,
}));

it("abre a confirmação da DRE após informar atendimento e serviço", async () => {
  render(<CadastrarSolicitacaoDrePage />);
  const user = userEvent.setup();
  expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Selecionar atendimento" }));
  await user.click(screen.getByRole("button", { name: "Adicionar serviço" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  expect(screen.getByRole("dialog", { name: "Enviar para aprovação?" })).toHaveTextContent(
    "GME/SME",
  );
  await user.click(screen.getByRole("button", { name: "Revisar informações" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it.each([
  ["Salvar e continuar depois", false],
  ["Enviar para aprovação", true],
])("solicitação da DRE usa código do login ao escolher %s", async (botao, enviar) => {
  mutateDre.mockClear();
  render(<CadastrarSolicitacaoDrePage />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Selecionar atendimento" }));
  await user.click(screen.getByRole("button", { name: "Adicionar serviço" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.click(screen.getByRole("button", { name: botao }));
  expect(mutateDre).toHaveBeenCalledWith(
    expect.objectContaining({ unidade_educacional: "108500", enviar }),
    expect.any(Object),
  );
});
