import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { CadastrarSolicitacaoDrePage } from "../components/form/dre/CadastrarSolicitacaoDrePage";

const mutateDre = vi.fn();
const feedback = vi.hoisted(() => ({
  resultado: vi.fn(),
  erro: vi.fn(),
  mensagem: undefined as undefined | (() => string),
  codigo: "108500" as string | undefined,
  diretoriaTexto: false,
  servico: "servico-1",
  arquivos: true,
}));
vi.mock("@/hooks/useFeedbackEntidade", () => ({
  useFeedbackEntidade: (config: { mensagemSucesso: () => string }) => {
    feedback.mensagem = config.mensagemSucesso;
    return { tratarResultado: feedback.resultado, tratarErroInesperado: feedback.erro };
  },
}));
vi.mock("@/features/solicitacao_manutencao/hooks/useCriarSolicitacaoDre", () => ({
  useCriarSolicitacaoDre: () => ({ mutate: mutateDre, isPending: false }),
}));
vi.mock("@/stores/useUsuarioStore", () => ({
  useUsuarioStore: (selector: (state: object) => unknown) =>
    selector({
      usuario: { diretoriaRegional: feedback.diretoriaTexto ? "DRE" : { codigo: feedback.codigo } },
    }),
}));
vi.mock("../components/form/dre/InformacoesDre", () => ({ InformacoesDre: () => null }));
vi.mock("../components/form/compartilhados/DadosSolicitacaoManutencao", () => ({
  DadosSolicitacaoManutencao: ({ onChange }: { onChange: (value: string) => void }) => (
    <button onClick={() => onChange("comum")}>Selecionar atendimento</button>
  ),
}));
vi.mock("../components/form/compartilhados/ServicosManutencao", () => ({
  ServicosManutencao: ({ onChange }: { onChange: (value: object[]) => void }) => (
    <>
      <button
        onClick={() =>
          onChange([
            {
              id: "1",
              servico: feedback.servico,
              servico_especifico: "Pintura",
              local_reparo: "Cozinha",
              descricao: "Reparo",
              arquivos: feedback.arquivos
                ? [new File(["foto"], "foto.jpg", { type: "image/jpeg" })]
                : [],
            },
          ])
        }
      >
        Adicionar serviço
      </button>
      <button onClick={() => onChange([])}>Remover serviços</button>
    </>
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

it("mostra o aviso apenas enquanto não houver serviços", async () => {
  render(<CadastrarSolicitacaoDrePage />);
  const user = userEvent.setup();
  const mensagem = "Adicione pelo menos um serviço de manutenção para salvar a solicitação.";
  expect(screen.getByText(mensagem)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Adicionar serviço" }));
  expect(screen.queryByText(mensagem)).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Remover serviços" }));
  expect(screen.getByText(mensagem)).toBeInTheDocument();
});

it("não permite salvar sem código da DRE no login", async () => {
  feedback.codigo = undefined;
  const { rerender } = render(<CadastrarSolicitacaoDrePage />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Selecionar atendimento" }));
  await user.click(screen.getByRole("button", { name: "Adicionar serviço" }));
  expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  feedback.diretoriaTexto = true;
  rerender(<CadastrarSolicitacaoDrePage />);
  expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  feedback.codigo = "108500";
  feedback.diretoriaTexto = false;
});

it("valida serviços incompletos antes de enviar", async () => {
  feedback.arquivos = false;
  render(<CadastrarSolicitacaoDrePage />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Selecionar atendimento" }));
  await user.click(screen.getByRole("button", { name: "Adicionar serviço" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.click(screen.getByRole("button", { name: "Enviar para aprovação" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Confira os dados");
  feedback.arquivos = true;
});

it("trata sucesso, evita envio duplicado e inclui serviço específico", async () => {
  feedback.servico = "outros";
  mutateDre.mockClear();
  render(<CadastrarSolicitacaoDrePage />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Selecionar atendimento" }));
  await user.click(screen.getByRole("button", { name: "Adicionar serviço" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.click(screen.getByRole("button", { name: "Enviar para aprovação" }));
  await user.click(screen.getByRole("button", { name: "Enviar para aprovação" }));
  expect(mutateDre).toHaveBeenCalledTimes(1);
  expect(mutateDre.mock.calls[0][0].servicos[0].servico_especifico).toBe("Pintura");
  expect(feedback.mensagem?.()).toBe("A solicitação foi enviada com sucesso.");
  const callbacks = mutateDre.mock.calls[0][1];
  act(() => {
    callbacks.onSuccess({ success: true, codigo: "123" });
    callbacks.onSettled();
  });
  expect(feedback.resultado).toHaveBeenCalledWith({ success: true, codigo: "123" });
  feedback.servico = "servico-1";
});

it("trata erro inesperado e resultado recusado", async () => {
  mutateDre.mockClear();
  render(<CadastrarSolicitacaoDrePage />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Selecionar atendimento" }));
  await user.click(screen.getByRole("button", { name: "Adicionar serviço" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.click(screen.getByRole("button", { name: "Salvar e continuar depois" }));
  expect(feedback.mensagem?.()).toBe("A solicitação foi criada com sucesso.");
  let callbacks = mutateDre.mock.calls[0][1];
  act(() => {
    callbacks.onSuccess({ success: false });
    callbacks.onSettled();
  });
  await user.click(screen.getByRole("button", { name: "Salvar" }));
  await user.click(screen.getByRole("button", { name: "Salvar e continuar depois" }));
  callbacks = mutateDre.mock.calls[1][1];
  const erro = new Error("erro");
  act(() => {
    callbacks.onError(erro);
    callbacks.onSettled();
  });
  expect(feedback.erro).toHaveBeenCalledWith(erro);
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
    expect.objectContaining({ diretoria_regional: "108500", enviar }),
    expect.any(Object),
  );
});
