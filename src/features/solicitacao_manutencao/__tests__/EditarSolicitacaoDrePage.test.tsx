import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EditarSolicitacaoDrePage } from "../components/form/dre/EditarSolicitacaoDrePage";
import type { ServicoManutencao } from "../types/solicitacaoManutencao.types";

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  detalhe: vi.fn(),
  carregando: vi.fn(),
  pendente: vi.fn(),
  erro: vi.fn(),
  usuario: vi.fn(),
  pesquisa: vi.fn(),
  refetch: vi.fn(),
  resultado: vi.fn(),
  falha: vi.fn(),
  consulta: vi.fn(),
  buscar: vi.fn(),
  feedback: vi.fn(),
}));
vi.mock("../services/buscarSolicitacaoManutencao.api", () => ({
  buscarSolicitacaoManutencaoAction: mocks.buscar,
}));
vi.mock("../hooks/useEditarSolicitacaoDre", () => ({
  useEditarSolicitacaoDre: () => ({ mutate: mocks.mutate, isPending: false }),
}));
vi.mock("@/hooks/useFeedbackEntidade", () => ({
  useFeedbackEntidade: (opcoes: unknown) => {
    mocks.feedback(opcoes);
    return { tratarResultado: mocks.resultado, tratarErroInesperado: mocks.falha };
  },
}));

vi.mock("@tanstack/react-query", () => ({
  useMutationState: () => [],
  useQuery: (opcoes: unknown) => (
    mocks.consulta(opcoes),
    {
      data: { criado_por_perfil: "DRE", diretoria_regional: { codigo: "123" }, ...mocks.detalhe() },
      isPending: mocks.pendente(),
      isFetching: mocks.carregando(),
      isError: mocks.erro(),
    }
  ),
}));
vi.mock("@/stores/useUsuarioStore", () => ({
  useUsuarioStore: (selector: (state: object) => unknown) => selector({ usuario: mocks.usuario() }),
}));
vi.mock("@/features/unidade_educacional/hooks/useUnidadePorCodigoEol", () => ({
  useUnidadePorCodigoEol: (codigo: string) => mocks.pesquisa(codigo),
}));
vi.mock("../components/form/dre/ExcluirSolicitacaoDreModal", () => ({
  ExcluirSolicitacaoDreModal: ({ uuid }: { uuid: string }) => <button>{`Excluir ${uuid}`}</button>,
}));
vi.mock("../components/form/dre/InformacoesDre", () => ({ InformacoesDre: () => null }));
vi.mock("../components/form/compartilhados/FasesSolicitacaoManutencao", () => ({
  FasesSolicitacaoManutencao: () => null,
}));
vi.mock("../components/form/compartilhados/DadosSolicitacaoManutencao", () => ({
  DadosSolicitacaoManutencao: ({
    onServidorResponsavelChange,
    servidoresResponsaveis = [],
  }: {
    onServidorResponsavelChange?: (valor: string) => void;
    servidoresResponsaveis?: { value: string; label: string }[];
  }) => <><button onClick={() => onServidorResponsavelChange?.("r2")}>Selecionar responsável</button>{servidoresResponsaveis.map((servidor) => <span key={servidor.value}>{servidor.label}</span>)}</>,
}));
vi.mock("../components/form/compartilhados/InformacoesAdicionais", () => ({
  InformacoesAdicionais: ({ valor }: { valor: string }) => <p>{valor}</p>,
}));
vi.mock("../components/form/compartilhados/ServicosManutencao", () => ({
  ServicosManutencao: ({ onChange }: { onChange: (servicos: ServicoManutencao[]) => void }) => (
    <>
      <button
        onClick={() =>
          onChange([
            {
              id: "1",
              servico: "1",
              local_reparo: "Sala",
              descricao: "Reparo",
              arquivos: [new File(["foto"], "foto.jpg", { type: "image/jpeg" })],
            },
          ])
        }
      >
        Adicionar serviço
      </button>
      <button onClick={() => onChange([])}>Remover serviço</button>
      <button
        onClick={() =>
          onChange([
            {
              id: "novo",
              servico: "outros",
              servico_especifico: "Serralheria",
              local_reparo: "Sala",
              descricao: "Reparo",
              arquivos: [new File(["foto"], "foto.jpg", { type: "image/jpeg" })],
            },
          ])
        }
      >
        Adicionar outros
      </button>
    </>
  ),
}));

describe("EditarSolicitacaoDrePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.carregando.mockReturnValue(false);
    mocks.pendente.mockReturnValue(false);
    mocks.erro.mockReturnValue(false);
    mocks.usuario.mockReturnValue({
      perfil: { codigo: "DRE" },
      diretoriaRegional: { id: 3, codigo: "123" },
    });
    mocks.pesquisa.mockReturnValue({ isFetching: false, isError: false, refetch: mocks.refetch });
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "nao_enviado_gme_sme",
      servicos: [],
      tipo_atendimento: "comum",
    });
  });
  it("restringe o acesso ao perfil DRE", () => {
    mocks.usuario.mockReturnValue({ perfil: { codigo: "UE" } });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByRole("alert")).toHaveTextContent("disponível apenas para a DRE");
  });
  it.each([
    ["nao_enviado_gme_sme", true],
    ["necessidade_revisao_dre", true],
  ])("exibe o histórico na edição da DRE conforme a situação %s", (situacao, visivel) => {
    mocks.detalhe.mockReturnValue({ uuid: "sol1", situacao, servicos: [], tipo_atendimento: "comum" });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(Boolean(screen.queryByRole("button", { name: "Histórico da solicitação" }))).toBe(visivel);
  });
  it("mantém o responsável salvo disponível quando ele não está na lista da unidade", () => {
    mocks.detalhe.mockReturnValue({
      uuid: "sol1", situacao: "nao_enviado_gme_sme", tipo_atendimento: "comum", servicos: [],
      unidade_educacional: { uuid: "ue1", codigo_eol: "123", diretoria_regional: { id: 3 }, responsaveis: [{ uuid: "r2", nome: "João" }] },
      servidor_responsavel_ue: { uuid: "r1", nome: "Maria" },
    });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByText("Maria")).toBeInTheDocument();
    expect(screen.getByText("João")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    expect(mocks.mutate).toHaveBeenCalledWith(expect.objectContaining({ servidor_responsavel_ue: "r1" }), expect.any(Object));
  });
  it("envia a solicitação para UE sem responsável quando ela não possui um salvo", () => {
    mocks.detalhe.mockReturnValue({
      uuid: "sol1", situacao: "nao_enviado_gme_sme", tipo_atendimento: "comum", servicos: [],
      unidade_educacional: { uuid: "ue1", codigo_eol: "123", diretoria_regional: { id: 3 } },
      servidor_responsavel_ue: null,
    });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    expect(mocks.mutate.mock.calls[0][0]).not.toHaveProperty("servidor_responsavel_ue");
  });
  it("permite editar solicitação da DRE sem diretoria no usuário quando o detalhe tem o código", () => {
    mocks.usuario.mockReturnValue({ perfil: { codigo: "DRE" }, diretoriaRegional: null });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    expect(mocks.mutate).toHaveBeenCalledWith(expect.objectContaining({ diretoria_regional: "123" }), expect.any(Object));
  });
  it("bloqueia acesso direto a uma solicitação criada pela UE", () => {
    mocks.detalhe.mockReturnValue({ criado_por_perfil: "UE", situacao: "necessidade_revisao_dre" });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByRole("alert")).toHaveTextContent("não está disponível para edição");
  });
  it("busca a solicitação pelo UUID", async () => {
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    await mocks.consulta.mock.calls[0][0].queryFn();
    expect(mocks.buscar).toHaveBeenCalledWith("sol1");
  });
  it("mostra carregamento inicial e erro ao buscar", () => {
    mocks.pendente.mockReturnValue(true);
    const { rerender } = render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByText("Carregando a solicitação...")).toBeInTheDocument();
    mocks.pendente.mockReturnValue(false);
    mocks.erro.mockReturnValue(true);
    rerender(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar a solicitação.");
  });
  it("exibe o botão Excluir apenas na situação Não enviada para a GME/SME", () => {
    const { unmount } = render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByRole("button", { name: "Excluir sol1" })).toBeInTheDocument();
    unmount();
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "necessidade_revisao_dre",
      servicos: [],
      tipo_atendimento: "comum",
    });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.queryByRole("button", { name: /^Excluir/ })).not.toBeInTheDocument();
  });
  it("bloqueia a edição em outra situação", () => {
    mocks.detalhe.mockReturnValue({ situacao: "aguardando_analise_gme_sme" });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByRole("alert")).toHaveTextContent("não está disponível para edição");
  });
  it("permite abrir a edição quando a solicitação precisa de revisão da DRE", () => {
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "necessidade_revisao_dre",
      servicos: [],
      tipo_atendimento: "comum",
    });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByRole("heading", { name: "Editar solicitação" })).toBeInTheDocument();
  });
  it.each([
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ])("abre o modal de reenvio para UE=%s, com alteração=%s", (paraUe, alterado) => {
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "necessidade_revisao_dre",
      tipo_atendimento: "comum",
      unidade_educacional: paraUe
        ? { uuid: "ue1", codigo_eol: "123", diretoria_regional: { id: 3 } }
        : null,
      servicos: [{
        uuid: "s1", servico_uuid: "1", local_reparo: "Sala", descricao: "Reparo",
        arquivos: [{ uuid: "a1", arquivo: "/foto.jpg" }],
      }],
    });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    if (alterado) fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    expect(screen.getByRole("alertdialog", { name: "Reenviar solicitação" })).toBeInTheDocument();
    expect(screen.getByLabelText("Devolutiva da revisão*")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Reenviar solicitação" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Devolutiva da revisão*"), { target: { value: "   " } });
    expect(screen.getByRole("button", { name: "Reenviar solicitação" })).toBeDisabled();
    expect(mocks.mutate).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Devolutiva da revisão*"), { target: { value: "  Sem alterações necessárias  " } });
    fireEvent.click(screen.getByRole("button", { name: "Reenviar solicitação" }));
    fireEvent.click(screen.getByRole("button", { name: "Reenviar solicitação" }));
    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ enviar: true, devolutiva: "Sem alterações necessárias" }),
      expect.any(Object),
    );
    act(() => mocks.mutate.mock.calls[0][1].onSuccess({ success: true, codigo: "123" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
  it("aguarda a busca atualizada antes de preencher o formulário novamente", () => {
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "nao_enviado_gme_sme",
      servicos: [],
      tipo_atendimento: "comum",
      informacoes_adicionais: "Dados antigos",
    });
    mocks.carregando.mockReturnValue(true);
    const { rerender } = render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.queryByText("Dados antigos")).not.toBeInTheDocument();
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "nao_enviado_gme_sme",
      servicos: [],
      tipo_atendimento: "comum",
      informacoes_adicionais: "Dados atualizados",
    });
    mocks.carregando.mockReturnValue(false);
    rerender(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByText("Dados atualizados")).toBeInTheDocument();
  });
  it("exibe o aviso apenas enquanto não há serviços", () => {
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    const aviso = "Adicione pelo menos um serviço de manutenção para salvar a solicitação.";
    expect(screen.getByText(aviso)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    expect(screen.queryByText(aviso)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover serviço" }));
    expect(screen.getByText(aviso)).toBeInTheDocument();
  });
  it.each([false, true])("abre a confirmação e envia a opção escolhida: %s", (enviar) => {
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("GME/SME");
    fireEvent.click(
      screen.getByRole("button", {
        name: enviar ? "Enviar para aprovação" : "Salvar e continuar depois",
      }),
    );
    expect(mocks.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        uuid: "sol1",
        diretoria_regional: "123",
        enviar,
        servicos: [
          expect.objectContaining({ servico: "1", arquivos: [{ arquivo: [expect.any(File)] }] }),
        ],
      }),
      expect.any(Object),
    );
  });
  it("envia diretamente para GME/SME", () => {
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ enviar: true }),
      expect.any(Object),
    );
    expect(mocks.feedback.mock.lastCall![0].mensagemSucesso()).toBe(
      "A solicitação foi enviada com sucesso.",
    );
  });
  it("envia o código da DRE da solicitação, mesmo quando difere da DRE do usuário", () => {
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "nao_enviado_gme_sme",
      servicos: [],
      tipo_atendimento: "comum",
      diretoria_regional: { codigo: "108500" },
    });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    expect(mocks.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ diretoria_regional: "108500" }),
      expect.any(Object),
    );
  });
  it("envia serviço Outros com a descrição específica", () => {
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar outros" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    expect(mocks.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        servicos: [
          expect.objectContaining({ servico: "outros", servico_especifico: "Serralheria" }),
        ],
      }),
      expect.any(Object),
    );
  });
  it.each([undefined, { id: 3 }])(
    "bloqueia envio sem código da diretoria: %j",
    (diretoriaRegional) => {
      mocks.detalhe.mockReturnValue({
        uuid: "sol1",
        situacao: "nao_enviado_gme_sme",
        servicos: [],
        tipo_atendimento: "comum",
        diretoria_regional: diretoriaRegional,
      });
      render(<EditarSolicitacaoDrePage uuid="sol1" />);
      fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
      expect(screen.getByRole("button", { name: "Enviar para GME/SME" })).toBeDisabled();
    },
  );
  it.each([undefined, 7])(
    "apresenta serviço sem UUID usando identificador alternativo: %s",
    (id) => {
      mocks.detalhe.mockReturnValue({
        uuid: "sol1",
        situacao: "nao_enviado_gme_sme",
        tipo_atendimento: "comum",
        servicos: [
          {
            id,
            servico_uuid: null,
            servico_especifico: "Reparo",
            local_reparo: "Sala",
            descricao: "Conserto",
            arquivos: [{ uuid: "foto", arquivo: "foto.jpg" }],
          },
        ],
      });
      render(<EditarSolicitacaoDrePage uuid="sol1" />);
      fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
      expect(mocks.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          servicos: [expect.objectContaining({ servico: "outros", servico_especifico: "Reparo" })],
        }),
        expect.any(Object),
      );
    },
  );
  it.each([true, false])("trata o resultado de salvamento com sucesso=%s", (success) => {
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar e continuar depois" }));
    const callbacks = mocks.mutate.mock.calls[0][1];
    const resultado = success
      ? { success: true, codigo: "123" }
      : { success: false, error: "api-error" };
    act(() => {
      callbacks.onSuccess(resultado);
      callbacks.onSettled();
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mocks.resultado).toHaveBeenCalledWith(resultado);
    expect(mocks.feedback.mock.lastCall![0].mensagemSucesso()).toBe("As alterações foram salvas.");
  });
  it("trata falhas inesperadas e libera uma nova tentativa", () => {
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    const callbacks = mocks.mutate.mock.calls[0][1];
    const erro = new Error("Falha");
    act(() => {
      callbacks.onError(erro);
      callbacks.onSettled();
    });
    expect(mocks.falha).toHaveBeenCalledWith(erro);
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    expect(mocks.mutate).toHaveBeenCalledTimes(2);
  });
  it.each([undefined, 9])(
    "impede envio quando não confirma o vínculo da UE com a DRE: %s",
    (id) => {
      mocks.detalhe.mockReturnValue({
        uuid: "sol1",
        situacao: "nao_enviado_gme_sme",
        tipo_atendimento: "comum",
        unidade_educacional: { uuid: "ue1", codigo_eol: "123", diretoria_regional: { id } },
        servicos: [],
      });
      render(<EditarSolicitacaoDrePage uuid="sol1" />);
      expect(
        screen.getByText(
          id === undefined
            ? "Não foi possível verificar o vínculo da unidade com a sua DRE."
            : "Esta unidade educacional não está vinculada à sua DRE.",
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Enviar para GME/SME" })).toBeDisabled();
    },
  );
  it("pesquisa o código ao clicar e repete a pesquisa do mesmo código", () => {
    const unidade = { uuid: "ue1", codigo_eol: "123", diretoria_regional: { id: 3 } };
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "nao_enviado_gme_sme",
      tipo_atendimento: "comum",
      unidade_educacional: unidade,
      servicos: [],
    });
    mocks.pesquisa.mockImplementation((codigo: string) => ({
      data: codigo ? unidade : undefined,
      isFetching: false,
      isError: false,
      refetch: mocks.refetch,
    }));
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    fireEvent.change(screen.getByLabelText("CODESC (Código EOL)"), { target: { value: "456" } });
    expect(mocks.pesquisa).toHaveBeenLastCalledWith("");
    fireEvent.click(screen.getByRole("button", { name: "Pesquisar" }));
    expect(mocks.pesquisa).toHaveBeenLastCalledWith("456");
    fireEvent.click(screen.getByRole("button", { name: "Pesquisar" }));
    expect(mocks.refetch).toHaveBeenCalledOnce();
  });
  it.each(["carregando", "erro"])("trata pesquisa de UE com %s", (estado) => {
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "nao_enviado_gme_sme",
      tipo_atendimento: "comum",
      unidade_educacional: { uuid: "ue1", codigo_eol: "123", diretoria_regional: { id: 3 } },
      servicos: [],
    });
    mocks.pesquisa.mockImplementation((codigo: string) => ({
      isFetching: Boolean(codigo) && estado === "carregando",
      isError: Boolean(codigo) && estado === "erro",
      refetch: mocks.refetch,
    }));
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    fireEvent.change(screen.getByLabelText("CODESC (Código EOL)"), { target: { value: "456" } });
    fireEvent.click(screen.getByRole("button", { name: "Pesquisar" }));
    if (estado === "erro")
      expect(screen.getByText("Digite um código válido.")).toBeInTheDocument();
    else expect(screen.getByRole("button", { name: "Pesquisando..." })).toBeDisabled();
  });
  it("envia sem alterações os dados da UE com serviço e anexo existentes", () => {
    mocks.detalhe.mockReturnValue({
      uuid: "sol1",
      situacao: "nao_enviado_gme_sme",
      tipo_atendimento: "comum",
      unidade_educacional: {
        uuid: "ue1",
        codigo_eol: "123",
        nome: "Escola",
        diretoria_regional: { id: 3 },
        responsaveis: [{ uuid: "r1", nome: "Maria" }],
      },
      servidor_responsavel_ue: { uuid: "r1", nome: "Maria" },
      servicos: [
        {
          uuid: "servico1",
          servico_uuid: "tipo1",
          local_reparo: "Sala",
          descricao: "Reparo",
          arquivos: [{ uuid: "anexo1", arquivo: "foto.jpg" }],
        },
      ],
    });
    render(<EditarSolicitacaoDrePage uuid="sol1" />);
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Enviar para GME/SME" }));
    expect(mocks.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        unidade_educacional: "ue1",
        servidor_responsavel_ue: "r1",
        enviar: true,
        servicos: [expect.objectContaining({ uuid: "servico1", arquivos: [{ uuid: "anexo1" }] })],
      }),
      expect.any(Object),
    );
  });
});


it("apresenta a justificativa da SME na edição da solicitação criada pela DRE", () => {
  mocks.carregando.mockReturnValue(false); mocks.pendente.mockReturnValue(false); mocks.erro.mockReturnValue(false);
  mocks.usuario.mockReturnValue({ perfil: { codigo: "DRE" }, diretoriaRegional: { id: 3, codigo: "123" } });
  mocks.pesquisa.mockReturnValue({ isFetching: false, isError: false });
  mocks.detalhe.mockReturnValue({ uuid: "sol1", criado_por_perfil: "DRE", situacao: "necessidade_revisao_dre", servicos: [], tipo_atendimento: "comum", nome_usuario: "Analista", username: "123", observacoes_ultima_analise: "Corrigir dados." });
  render(<EditarSolicitacaoDrePage uuid="sol1" />);
  fireEvent.click(screen.getByRole("button", { name: "Clique aqui" }));
  expect(screen.getByRole("dialog", { name: "Necessidade de revisão" })).toHaveTextContent("Corrigir dados.");
});
