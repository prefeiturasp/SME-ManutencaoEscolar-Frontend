import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { VisualizarServicosManutencao } from "../components/form/compartilhados/VisualizarServicosManutencao";
import { VisualizarSolicitacaoManutencaoPage } from "../components/form/compartilhados/VisualizarSolicitacaoManutencaoPage";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import type { LoginUser } from "@/features/login/types/login.types";

const buscar = vi.hoisted(() => vi.fn());
vi.mock("../services/buscarSolicitacaoManutencao.api", () => ({
  buscarSolicitacaoManutencaoAction: buscar,
}));
vi.mock("../hooks/useOpcoesSolicitacaoManutencao", () => ({
  useOpcoesSolicitacaoManutencao: () => ({
    data: [{ value: "comum", label: "Comum" }],
    isPending: false,
  }),
}));
vi.mock("../hooks/useHistoricoSolicitacaoManutencao", () => ({
  useHistoricoSolicitacaoManutencao: () => ({ isPending: false, isError: false, data: [] }),
}));
vi.mock("@/features/servico/hooks/useOpcoesServicos", () => ({
  useOpcoesServicos: () => ({ data: [] }),
}));

function preparar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <VisualizarSolicitacaoManutencaoPage uuid="s1" />
    </QueryClientProvider>,
  );
}

describe("Detalhes da solicitação", () => {
  it.each(["UE", "DRE"])("exibe para %s a situação aguardando análise GME/SME", async (perfil) => {
    useUsuarioStore.setState({ usuario: { perfil: { codigo: perfil } } as LoginUser });
    buscar.mockResolvedValue({
      uuid: "s1",
      situacao: "aguardando_analise_gme_sme",
      fase: "solicitacao",
      tipo_atendimento: "comum",
      unidade_educacional: { nome: "Escola" },
      informacoes_adicionais: "",
      servicos: [],
    });
    try {
      preparar();
      expect(await screen.findByText("Aguardando análise GME/SME")).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Analisar solicitação" })).not.toBeInTheDocument();
    } finally {
      useUsuarioStore.setState({ usuario: null });
    }
  });
  it("apresenta os dados em leitura para SME aguardando análise", async () => {
    useUsuarioStore.setState({ usuario: { perfil: { codigo: "SME" } } as LoginUser });
    buscar.mockResolvedValue({
      uuid: "s1",
      situacao: "aguardando_analise_gme_sme",
      fase: "solicitacao",
      tipo_atendimento: "comum",
      unidade_educacional: { nome: "Escola" },
      informacoes_adicionais: "Informações existentes",
      servicos: [],
    });
    try {
      preparar();
      await screen.findByText("Escola");
      expect(screen.getByText("Aguardando análise GME/SME")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Analisar solicitação" })).toHaveAttribute(
        "href",
        "/solicitacao_manutencao/analisar/s1",
      );
      expect(screen.queryByRole("button", { name: "Editar solicitação" })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Editar solicitação" })).not.toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Tipo de atendimento" })).toBeDisabled();
      expect(screen.getByLabelText("Informações adicionais (opcional)")).toHaveAttribute(
        "readonly",
      );
    } finally {
      useUsuarioStore.setState({ usuario: null });
    }
  });
  it.each(["UE", "DRE", "SME"])("exibe o responsável salvo para o perfil %s", async (perfil) => {
    useUsuarioStore.setState({ usuario: { perfil: { codigo: perfil } } as LoginUser });
    buscar.mockResolvedValue({
      uuid: "s1",
      situacao: "aguardando_analise_dre",
      fase: "solicitacao",
      tipo_atendimento: "comum",
      unidade_educacional: {
        nome: "Escola",
        responsaveis: [{ uuid: "r1", nome: "Maria" }],
      },
      servidor_responsavel_ue: { uuid: "r1", nome: "Maria" },
      informacoes_adicionais: "",
      servicos: [],
    });
    try {
      preparar();
      await screen.findByText("Escola");
      const campo = screen.queryByLabelText("Servidor responsável pelo cadastro");
      expect(campo).toBeDisabled();
      expect(campo).toHaveValue("Maria");
    } finally {
      useUsuarioStore.setState({ usuario: null });
    }
  });
  it.each([
    ["DRE", "ue", "aguardando_analise_dre", true],
    ["DRE", "ue", "necessidade_revisao_dre", true],
    ["DRE", "dre", "aguardando_analise_dre", false],
    ["DRE", "DRE", "necessidade_revisao_dre", false],
    ["DRE", "ue", "aprovada_dre", false],
    ["UE", "ue", "aguardando_analise_dre", false],
    ["SME", "ue", "necessidade_revisao_dre", false],
  ])(
    "controla o botão de análise para perfil %s, solicitante %s e situação %s",
    async (perfil, solicitante, situacao, permitido) => {
      useUsuarioStore.setState({ usuario: { perfil: { codigo: perfil } } as LoginUser });
      buscar.mockResolvedValue({
        uuid: "s1",
        solicitante,
        criado_por_perfil: solicitante.toUpperCase(),
        situacao,
        fase: "solicitacao",
        tipo_atendimento: "comum",
        unidade_educacional: { nome: "Escola" },
        informacoes_adicionais: "",
        servicos: [],
      });
      try {
        preparar();
        await screen.findByText("Escola");
        const analisar = screen.queryByRole("link", { name: "Analisar solicitação" });
        if (permitido) {
          expect(analisar).toHaveAttribute("href", "/solicitacao_manutencao/analisar/s1");
          expect(
            screen.queryByRole("button", { name: "Editar solicitação" }),
          ).not.toBeInTheDocument();
        } else if (perfil === "DRE" && solicitante.toUpperCase() === "DRE" && situacao === "necessidade_revisao_dre") {
          expect(analisar).not.toBeInTheDocument();
          expect(screen.getByRole("link", { name: "Editar solicitação" })).toHaveAttribute(
            "href",
            "/solicitacao_manutencao/s1/editar-dre",
          );
        } else {
          expect(analisar).not.toBeInTheDocument();
          expect(screen.getByRole("button", { name: "Editar solicitação" })).toBeDisabled();
        }
      } finally {
        useUsuarioStore.setState({ usuario: null });
      }
    },
  );
  it.each(["nao_enviado_gme_sme", "necessidade_revisao_dre"])(
    "permite edição da DRE em %s sem dados de unidade ou solicitante",
    async (situacao) => {
      useUsuarioStore.setState({ usuario: { perfil: { codigo: "DRE" } } as LoginUser });
      buscar.mockResolvedValue({
        uuid: "s1",
        criado_por_perfil: "DRE",
        situacao,
        fase: "solicitacao",
        tipo_atendimento: "comum",
        unidade_educacional: null,
        informacoes_adicionais: "",
        servicos: [],
      });
      try {
        preparar();
        expect(await screen.findByRole("link", { name: "Editar solicitação" })).toHaveAttribute(
          "href",
          "/solicitacao_manutencao/s1/editar-dre",
        );
      } finally {
        useUsuarioStore.setState({ usuario: null });
      }
    },
  );
  it.each(["DRE", "UE"])(
    "exibe a situação aguardando análise na visualização da %s",
    async (perfil) => {
      useUsuarioStore.setState({ usuario: { perfil: { codigo: perfil } } as LoginUser });
      buscar.mockResolvedValue({
        uuid: "s1",
        situacao: "aguardando_analise_dre",
        fase: "solicitacao",
        tipo_atendimento: "comum",
        unidade_educacional: { nome: "Escola" },
        informacoes_adicionais: "",
        servicos: [],
      });
      try {
        preparar();
        expect(await screen.findByText("Aguardando análise da DRE")).toBeInTheDocument();
      } finally {
        useUsuarioStore.setState({ usuario: null });
      }
    },
  );
  it.each([
    ["necessidade_revisao_ue", true],
    ["nao_enviado_dre", true],
    ["aguardando_analise_dre", false],
    ["execucao_agendada", false],
    [undefined, false],
  ])("controla edição pela situação %s", async (situacao, permitido) => {
    useUsuarioStore.setState({ usuario: { perfil: { codigo: "UE" } } as LoginUser });
    buscar.mockResolvedValue({
      uuid: "s1",
      criado_por_perfil: "UE",
      situacao,
      tipo_atendimento: "comum",
      unidade_educacional: { nome: "Escola" },
      informacoes_adicionais: "",
      servicos: [
        {
          servico_uuid: null,
          nome_servico: null,
          servico_especifico: "Pintura",
          local_reparo: "Sala",
          descricao: "Reparo",
          arquivos: [],
        },
      ],
    });
    preparar();
    await screen.findByText("Escola");
    expect(Boolean(screen.queryByRole("link", { name: "Editar solicitação" }))).toBe(permitido);
    if (!permitido)
      expect(screen.getByRole("button", { name: "Editar solicitação" })).toBeDisabled();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Visualizar serviço de Sala" }));
    const modal = within(screen.getByRole("dialog"));
    expect(Boolean(modal.queryByRole("link", { name: "Editar" }))).toBe(permitido);
    if (!permitido) expect(modal.getByRole("button", { name: "Editar" })).toBeDisabled();
  });
  it("renderiza serviços sem UUID sem aviso de chave do React", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(
        <VisualizarServicosManutencao
          servicos={[
            {
              id: 1,
              servico_uuid: null,
              nome_servico: null,
              servico_especifico: null,
              local_reparo: "Sala 1",
              descricao: "Reparo",
              arquivos: [],
            },
            {
              servico_uuid: null,
              nome_servico: null,
              servico_especifico: null,
              local_reparo: "Sala 2",
              descricao: "Reparo",
              arquivos: [],
            },
            {
              servico_uuid: null,
              nome_servico: null,
              servico_especifico: null,
              local_reparo: "Sala 3",
              descricao: "Reparo",
              arquivos: [],
            },
          ]}
        />,
      );
      expect(screen.getAllByRole("row")).toHaveLength(4);
      expect(consoleError.mock.calls.flat().join(" ")).not.toMatch(/unique.*key/i);
    } finally {
      consoleError.mockRestore();
    }
  });
  it("carrega os detalhes e permite consultar sem editar nem salvar", async () => {
    useUsuarioStore.setState({ usuario: { perfil: { codigo: "UE" } } as LoginUser });
    buscar.mockResolvedValue({
      uuid: "s1",
      criado_por_perfil: "UE",
      codigo: 123,
      situacao: "nao_enviado_dre",
      tipo_atendimento: "comum",
      unidade_educacional: { nome: "Escola da solicitação" },
      informacoes_adicionais: "Informação preservada",
      servicos: [
        {
          uuid: "sv1",
          servico_uuid: null,
          nome_servico: null,
          servico_especifico: "Pintura",
          local_reparo: "Sala",
          descricao: "Parede danificada",
          arquivos: [
            { uuid: "a1", arquivo: "https://example.com/foto.jpg" },
            { uuid: "a2", arquivo: "https://example.com/foto2.jpg" },
          ],
        },
      ],
    });
    preparar();
    expect(await screen.findByText("Escola da solicitação")).toBeInTheDocument();
    expect(buscar).toHaveBeenCalledWith("s1");
    expect(screen.getByRole("combobox")).toBeDisabled();
    const texto = screen.getByRole("textbox");
    expect(texto).toHaveAttribute("readonly");
    await userEvent.setup().type(texto, "alteração");
    expect(texto).toHaveValue("Informação preservada");
    expect(screen.getByRole("table", { name: "Serviços adicionados" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      "/solicitacao_manutencao",
    );
    expect(
      screen.queryByRole("button", { name: /salvar|editar|remover|adicionar|enviar/i }),
    ).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Visualizar serviço de Sala" }));
    const modal = within(screen.getByRole("dialog"));
    expect(modal.getByLabelText("Qual o serviço?")).toHaveValue("Pintura");
    for (const campo of modal.getAllByRole("textbox")) {
      expect(campo).toHaveAttribute("readonly");
      const inicial = (campo as HTMLInputElement).value;
      await user.type(campo, "alteração");
      expect(campo).toHaveValue(inicial);
    }
    expect(modal.getByLabelText("Breve descrição do serviço")).toHaveValue("Parede danificada");
    expect(modal.getByLabelText("Breve descrição do serviço")).toHaveAttribute("readonly");
    expect(modal.getByLabelText("Breve descrição do serviço")).toBeEnabled();
    expect(modal.getByRole("img")).toHaveAttribute("src", "https://example.com/foto.jpg");
    expect(modal.getByRole("button", { name: "Anexo anterior" })).toBeDisabled();
    await user.click(modal.getByRole("button", { name: "Próximo anexo" }));
    expect(modal.getByRole("img")).toHaveAttribute("src", "https://example.com/foto2.jpg");
    expect(modal.getByRole("button", { name: "Próximo anexo" })).toBeDisabled();
    expect(
      modal.queryByRole("button", { name: /salvar|adicionar|remover|escolher/i }),
    ).not.toBeInTheDocument();
    expect(modal.getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      "/solicitacao_manutencao/s1/editar",
    );
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue({ ok: true, blob: async () => new Blob(["imagem"]) } as Response);
    const criarUrl = vi.fn(() => "blob:imagem");
    const urlOriginal = URL.createObjectURL;
    const revogarOriginal = URL.revokeObjectURL;
    URL.revokeObjectURL = vi.fn();
    URL.createObjectURL = criarUrl;
    const clicar = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    try {
      await user.click(modal.getByRole("button", { name: "Baixar imagem" }));
      expect(fetchMock).toHaveBeenCalledWith("https://example.com/foto2.jpg");
      expect(criarUrl).toHaveBeenCalled();
      expect(clicar).toHaveBeenCalled();
    } finally {
      fetchMock.mockRestore();
      clicar.mockRestore();
      URL.createObjectURL = urlOriginal;
      URL.revokeObjectURL = revogarOriginal;
    }
    await user.click(modal.getAllByRole("button", { name: "Fechar" }).at(-1)!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("mostra falha e oferece nova tentativa sem exibir dados incompletos", async () => {
    buscar.mockRejectedValueOnce(new Error("Falha na API")).mockResolvedValue({
      situacao: "nao_enviado_dre",
      unidade_educacional: { nome: "Escola recuperada" },
      tipo_atendimento: "comum",
      servicos: [],
      informacoes_adicionais: "",
    });
    preparar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar");
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Escola recuperada")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("Histórico da solicitação", () => {
  it.each(["nao_enviado_dre", "nao_enviado_gme_sme"])(
    "exibe histórico nos detalhes quando a situação é %s",
    async (situacao) => {
      buscar.mockResolvedValue({
        uuid: "s1", situacao, tipo_atendimento: "comum",
        unidade_educacional: { nome: "Escola" }, informacoes_adicionais: "", servicos: [],
      });
      preparar();
      await screen.findByText("Escola");
      expect(screen.getByRole("button", { name: "Histórico da solicitação" })).toBeInTheDocument();
    },
  );
  it("abre o painel pelo botão do cabeçalho", async () => {
    buscar.mockResolvedValue({
      uuid: "s1",
      situacao: "aguardando_analise_dre",
      tipo_atendimento: "comum",
      unidade_educacional: { nome: "Escola" },
      informacoes_adicionais: "",
      servicos: [],
    });
    preparar();
    await screen.findByText("Escola");
    await userEvent.click(screen.getByRole("button", { name: "Histórico da solicitação" }));
    expect(await screen.findByText(/Confira o histórico de movimentações/)).toBeInTheDocument();
  });
});

it("exibe reprovação da DRE e sua justificativa nos detalhes da UE", async () => {
  useUsuarioStore.setState({ usuario: { perfil: { codigo: "UE" } } as LoginUser });
  buscar.mockResolvedValue({
    uuid: "s1",
    situacao: "reprovada_dre",
    fase: "solicitacao",
    tipo_atendimento: "comum",
    unidade_educacional: { nome: "Escola" },
    informacoes_adicionais: "",
    servicos: [],
    username: "1234567",
    nome_usuario: "Maria",
    observacoes: "Observação anterior.",
    observacoes_ultima_analise: "Fotos insuficientes.",
  });
  try {
    preparar();
    expect(
      await screen.findByText(/O usuário RF 1234567 - Maria reprovou essa solicitação/),
    ).toBeInTheDocument();
    expect(screen.getByText("Reprovada (DRE)")).toHaveClass("bg-trash-color");
    await userEvent.click(screen.getByRole("button", { name: "Clique aqui" }));
    const modal = screen.getByRole("dialog", {
      name: "Solicitação de manutenção reprovada pela DRE",
    });
    expect(within(modal).getByText("Fotos insuficientes.")).toBeInTheDocument();
    await userEvent.click(within(modal).getAllByRole("button", { name: "Fechar" })[1]);
    expect(
      screen.queryByRole("dialog", { name: "Solicitação de manutenção reprovada pela DRE" }),
    ).not.toBeInTheDocument();
  } finally {
    useUsuarioStore.setState({ usuario: null });
  }
});

it("não exibe o aviso de reprovação da UE para outros perfis", async () => {
  useUsuarioStore.setState({ usuario: { perfil: { codigo: "DRE" } } as LoginUser });
  buscar.mockResolvedValue({
    uuid: "s1",
    situacao: "reprovada_dre",
    fase: "solicitacao",
    tipo_atendimento: "comum",
    unidade_educacional: { nome: "Escola" },
    informacoes_adicionais: "",
    servicos: [],
  });
  try {
    preparar();
    await screen.findByText("Escola");
    expect(screen.queryByRole("button", { name: "Clique aqui" })).not.toBeInTheDocument();
  } finally {
    useUsuarioStore.setState({ usuario: null });
  }
});

it.each([null, "  ", undefined])(
  "informa quando a justificativa da última análise está indisponível: %s",
  async (observacoes) => {
    useUsuarioStore.setState({ usuario: { perfil: { codigo: "UE" } } as LoginUser });
    buscar.mockResolvedValue({
      uuid: "s1",
      situacao: "reprovada_dre",
      fase: "solicitacao",
      tipo_atendimento: "comum",
      unidade_educacional: { nome: "Escola" },
      informacoes_adicionais: "",
      servicos: [],
      observacoes_ultima_analise: observacoes,
    });
    try {
      preparar();
      await userEvent.click(await screen.findByRole("button", { name: "Clique aqui" }));
      expect(
        screen.getByRole("dialog", { name: "Solicitação de manutenção reprovada pela DRE" }),
      ).toHaveTextContent("Justificativa indisponível.");
    } finally {
      useUsuarioStore.setState({ usuario: null });
    }
  },
);


it.each([ ["UE", "UE"], ["DRE", "UE"], ["DRE", "DRE"], ["UE", "DRE"] ])("exibe a revisão da SME para perfil %s com solicitação criada por %s", async (perfil, criador) => {
  useUsuarioStore.setState({ usuario: { perfil: { codigo: perfil } } as LoginUser });
  buscar.mockResolvedValue({ uuid: "s1", situacao: "necessidade_revisao_dre", criado_por_perfil: criador, solicitante: criador.toLowerCase(), fase: "solicitacao", tipo_atendimento: "comum", unidade_educacional: { nome: "Escola" }, informacoes_adicionais: "", servicos: [], username: "1234567", nome_usuario: "Maria", observacoes_ultima_analise: "Complementar os dados." });
  try {
    preparar();
    expect(await screen.findByText(/O usuário RF 1234567 - Maria apontou a necessidade de revisão/)).toHaveTextContent("GME/SME");
    expect(screen.getByText("Necessidade de revisão (DRE)")).toHaveClass("bg-secondary");
    await userEvent.click(screen.getByRole("button", { name: "Clique aqui" }));
    const modal = screen.getByRole("dialog", { name: "Necessidade de revisão" });
    expect(modal).toHaveTextContent("Confira a justificativa registrada pela GME/SME.");
    expect(modal).toHaveTextContent("Complementar os dados.");
    await userEvent.click(within(modal).getAllByRole("button", { name: "Fechar" })[1]);
    expect(screen.queryByRole("dialog", { name: "Necessidade de revisão" })).not.toBeInTheDocument();
  } finally { useUsuarioStore.setState({ usuario: null }); }
});


it("mostra somente edição para a DRE em revisão quando criou solicitação para UE", async () => {
  useUsuarioStore.setState({ usuario: { perfil: { codigo: "DRE" } } as LoginUser });
  buscar.mockResolvedValue({ uuid: "s1", criado_por_perfil: "DRE", solicitante: "UE", situacao: "necessidade_revisao_dre", fase: "solicitacao", tipo_atendimento: "comum", unidade_educacional: { nome: "Escola" }, informacoes_adicionais: "", servicos: [] });
  try {
    preparar();
    expect(await screen.findByRole("link", { name: "Editar solicitação" })).toHaveAttribute("href", "/solicitacao_manutencao/s1/editar-dre");
    expect(screen.queryByRole("link", { name: "Analisar solicitação" })).not.toBeInTheDocument();
  } finally { useUsuarioStore.setState({ usuario: null }); }
});


it("exibe no detalhamento da UE o aviso e a justificativa de revisão da DRE", async () => {
  useUsuarioStore.setState({ usuario: { perfil: { codigo: "UE" } } as LoginUser });
  buscar.mockResolvedValue({ uuid: "s1", criado_por_perfil: "UE", situacao: "necessidade_revisao_ue", fase: "solicitacao", tipo_atendimento: "comum", unidade_educacional: { nome: "Escola" }, informacoes_adicionais: "", servicos: [], username: "1234567", nome_usuario: "Maria", observacoes_ultima_analise: "Corrigir fotos." });
  try {
    preparar();
    expect(await screen.findByText(/O usuário RF 1234567 - Maria apontou a necessidade de revisão/)).toHaveTextContent("mensagem inserida pela DRE");
    expect(screen.getByText("Necessidade de revisão (UE)")).toHaveClass("bg-secondary");
    await userEvent.click(screen.getByRole("button", { name: "Clique aqui" }));
    const modal = screen.getByRole("dialog", { name: "Necessidade de revisão" });
    expect(modal).toHaveTextContent("Corrigir fotos.");
    expect(modal).toHaveTextContent("Diretoria Regional de Educação");
    await userEvent.click(within(modal).getAllByRole("button", { name: "Fechar" })[1]);
    expect(screen.queryByRole("dialog", { name: "Necessidade de revisão" })).not.toBeInTheDocument();
  } finally { useUsuarioStore.setState({ usuario: null }); }
});
