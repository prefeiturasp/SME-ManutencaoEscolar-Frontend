import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DadosSolicitacaoManutencao } from "../components/form/compartilhados/DadosSolicitacaoManutencao";
import { DetalhesSolicitacaoManutencao } from "../components/form/compartilhados/DetalhesSolicitacaoManutencao";
import type { SolicitacaoManutencaoDetalhe } from "../types/solicitacaoManutencao.types";
import { useUsuarioStore } from "@/stores/useUsuarioStore";

const mocks = vi.hoisted(() => ({ semSituacoes: false }));

it("mostra vazio o responsável somente leitura quando não há nome", () => {
  render(<DadosSolicitacaoManutencao exibirServidorResponsavel somenteLeitura />);
  expect(screen.getByLabelText("Servidor responsável pelo cadastro")).toHaveValue("");
  expect(screen.getByLabelText("Servidor responsável pelo cadastro")).toBeDisabled();
});

afterEach(() => useUsuarioStore.setState({ usuario: null }));

vi.mock("../hooks/useOpcoesSolicitacaoManutencao", () => ({
  useOpcoesSolicitacaoManutencao: (campo: string) => ({
    data:
      campo === "situacoes" && mocks.semSituacoes
        ? undefined
        : campo === "situacoes"
          ? {
              solicitacao: [
                { value: "aguardando_analise_dre", label: "Situação retornada pelo backend" },
              ],
            }
          : [],
    isPending: false,
    isError: false,
  }),
}));
vi.mock("../components/form/ue/InformacoesUE", () => ({ InformacoesUE: () => null }));
vi.mock("../components/form/compartilhados/VisualizarServicosManutencao", () => ({
  VisualizarServicosManutencao: () => null,
}));
vi.mock("../components/form/compartilhados/InformacoesAdicionais", () => ({
  InformacoesAdicionais: () => null,
}));

it("exibe no cabeçalho o rótulo da situação retornado pelo backend", () => {
  render(
    <DadosSolicitacaoManutencao
      exibirServidorResponsavel={false}
      somenteLeitura
      situacao="aguardando_analise_dre"
    />,
  );
  const titulo = screen.getByRole("heading", { name: "Dados da solicitação" });
  expect(titulo.parentElement).toContainElement(
    screen.getByText("Situação retornada pelo backend"),
  );
});

it("exibe o texto padrão enquanto as situações não estão disponíveis", () => {
  mocks.semSituacoes = true;
  try {
    render(
      <DadosSolicitacaoManutencao
        exibirServidorResponsavel={false}
        somenteLeitura
        situacao="aguardando_analise_dre"
      />,
    );
    expect(screen.getByText("Aguardando análise da DRE")).toBeInTheDocument();
  } finally {
    mocks.semSituacoes = false;
  }
});

it("exibe o código quando a situação não consta nas opções", () => {
  render(
    <DadosSolicitacaoManutencao
      exibirServidorResponsavel={false}
      somenteLeitura
      situacao="situacao_desconhecida"
    />,
  );
  expect(screen.getByText("situacao_desconhecida")).toBeInTheDocument();
});

it("exibe a situação não enviada para DRE mesmo sem o catálogo", () => {
  render(
    <DadosSolicitacaoManutencao exibirServidorResponsavel={false} situacao="nao_enviado_dre" />,
  );
  expect(screen.getByText("Não enviada para a DRE")).toBeInTheDocument();
});

it("exibe o texto padrão para a situação aguardando análise da GME/SME", () => {
  render(<DadosSolicitacaoManutencao exibirServidorResponsavel={false} somenteLeitura situacao="aguardando_analise_gme_sme" />);
  expect(screen.getByText("Aguardando análise GME/SME")).toBeInTheDocument();
});

it("exibe a situação nos detalhes quando solicitado", () => {
  const solicitacao: SolicitacaoManutencaoDetalhe = {
    uuid: "sol1",
    codigo: "001",
    solicitante: "UE",
    data_envio: null,
    fase: "solicitacao",
    situacao: "aguardando_analise_dre",
    tipo_atendimento: "comum",
    unidade_educacional: { id: 1, uuid: "ue1", codigo_eol: "123", nome: "Escola" },
    informacoes_adicionais: "",
    servicos: [],
  };
  render(<DetalhesSolicitacaoManutencao solicitacao={solicitacao} exibirSituacao />);
  expect(screen.getByText("Situação retornada pelo backend")).toBeInTheDocument();
  expect(screen.queryByLabelText("Servidor responsável pelo cadastro")).not.toBeInTheDocument();
});

it("exibe os dados da DRE e do criador da solicitação, não do usuário logado", () => {
  useUsuarioStore.setState({
    usuario: {
      nome: "Outro usuário",
      codigoRfOuCpf: "999",
      cargo: "Diretor",
      funcionalidades: [],
      unidadeEducacional: null,
      diretoriaRegional: { codigo: "999999", nome_curto: "Outra DRE" },
    },
  });
  const solicitacao: SolicitacaoManutencaoDetalhe = {
    uuid: "sol1",
    codigo: "001",
    solicitante: "DRE",
    data_envio: null,
    fase: "solicitacao",
    situacao: "nao_enviado_gme_sme",
    tipo_atendimento: "comum",
    unidade_educacional: null,
    informacoes_adicionais: "",
    servicos: [],
    diretoria_regional: {
      codigo: "108500",
      nome_curto: "DRE GUAIANASES",
      dados: { logradouro: "RUA AGAPITO MALUF" },
    },
    criado_por_nome: "DRE ADMIN",
    criado_por_username: "123",
  };
  render(<DetalhesSolicitacaoManutencao solicitacao={solicitacao} />);
  expect(screen.getByRole("region", { name: "Informações da DRE" })).toBeInTheDocument();
  expect(screen.getByText("108500")).toBeInTheDocument();
  expect(screen.getByText("DRE GUAIANASES")).toBeInTheDocument();
  expect(screen.getByText("DRE ADMIN - 123")).toBeInTheDocument();
  expect(screen.getByText("RUA AGAPITO MALUF")).toBeInTheDocument();
  expect(screen.queryByText("Outra DRE")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Servidor responsável pelo cadastro")).not.toBeInTheDocument();
});

it("exibe apenas o responsável salvo na solicitação sem permitir edição", () => {
  const responsavel = {
    uuid: "r1",
    registro_funcional: "123",
    nome: "Maria",
    email: "",
    telefone: "",
    celular: "",
    cargo: { codigo: "1", nome: "Diretor" },
    ativo: true,
    criado_pelo_sincronizador: true,
  };
  const solicitacao: SolicitacaoManutencaoDetalhe = {
    uuid: "sol1",
    codigo: "001",
    solicitante: "UE",
    data_envio: null,
    fase: "solicitacao",
    situacao: "aguardando_analise_dre",
    tipo_atendimento: "comum",
    unidade_educacional: {
      id: 1,
      uuid: "ue1",
      codigo_eol: "123",
      nome: "Escola",
      responsaveis: [responsavel],
    },
    informacoes_adicionais: "",
    servidor_responsavel_ue: { uuid: "r2", nome: "João" },
    servicos: [],
  };
  const { rerender } = render(<DetalhesSolicitacaoManutencao solicitacao={solicitacao} />);
  expect(screen.getByLabelText("Servidor responsável pelo cadastro")).toHaveValue("João");
  expect(screen.getByLabelText("Servidor responsável pelo cadastro")).toBeDisabled();

  solicitacao.servidor_responsavel_ue = null;
  rerender(<DetalhesSolicitacaoManutencao solicitacao={solicitacao} />);
  expect(screen.queryByLabelText("Servidor responsável pelo cadastro")).not.toBeInTheDocument();
});
