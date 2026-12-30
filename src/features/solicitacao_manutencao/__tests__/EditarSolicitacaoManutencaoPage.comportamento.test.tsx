import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { DadosSolicitacaoManutencao } from "../components/form/compartilhados/DadosSolicitacaoManutencao";
import { ConfirmarSolicitacaoManutencaoModal } from "../components/form/ue/ConfirmarSolicitacaoManutencaoModal";
import { EditarServicosManutencao } from "../components/form/ue/EditarServicosManutencao";
import { EditarSolicitacaoManutencaoPage } from "../components/form/ue/EditarSolicitacaoManutencaoPage";
import { useSolicitacaoManutencaoEnviadaStore } from "../stores/useSolicitacaoManutencaoEnviadaStore";

const mocks = vi.hoisted(() => ({
  consulta: {
    data: {} as Record<string, unknown>,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  },
  editar: vi.fn(),
  buscar: vi.fn(),
  replace: vi.fn(),
  sucesso: vi.fn(),
  erro: vi.fn(),
  isPending: false,
  perfil: "UE",
}));
vi.mock("@/stores/useUsuarioStore", () => ({
  useUsuarioStore: (selector: (state: unknown) => unknown) =>
    selector({ usuario: { perfil: { codigo: mocks.perfil } } }),
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => mocks.consulta }));
vi.mock("@/components/shared/LoadingGlobal/LoadingGlobal", () => ({
  LoadingGlobal: ({ mensagem }: { mensagem?: string }) => <div role="status">{mensagem}</div>,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("@/components/ui/toast-custom", () => ({
  toastSucesso: mocks.sucesso,
  toastErro: mocks.erro,
}));
vi.mock("../hooks/useEditarSolicitacaoManutencao", () => ({
  useEditarSolicitacaoManutencao: () => ({ mutateAsync: mocks.editar, isPending: mocks.isPending }),
}));
vi.mock("../hooks/useExcluirSolicitacaoManutencao", () => ({
  useExcluirSolicitacaoManutencao: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("../services/buscarSolicitacaoManutencao.api", () => ({
  buscarSolicitacaoManutencaoAction: mocks.buscar,
}));
vi.mock("../components/form/ue/EditarServicosManutencao", () => ({
  EditarServicosManutencao: vi.fn(() => null),
}));
vi.mock("../components/form/compartilhados/DadosSolicitacaoManutencao", () => ({
  DadosSolicitacaoManutencao: vi.fn(() => null),
}));
vi.mock("../components/form/ue/ConfirmarSolicitacaoManutencaoModal", () => ({
  ConfirmarSolicitacaoManutencaoModal: vi.fn(
    (props: ComponentProps<typeof ConfirmarSolicitacaoManutencaoModal>) =>
      props.aberto ? (
        <div role="dialog">
          <button onClick={props.onSalvar}>Salvar e continuar depois</button>
          <button onClick={props.onEnviar}>Confirmar envio</button>
        </div>
      ) : null,
  ),
}));

function servico() {
  return {
    uuid: "item1",
    servico_uuid: "p1",
    nome_servico: "Pintura",
    servico_especifico: null,
    local_reparo: "Sala",
    descricao: "Reparar",
    arquivos: [{ uuid: "a1", arquivo: "/foto.jpg" }],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  useSolicitacaoManutencaoEnviadaStore.getState().fechar();
  mocks.isPending = false;
  mocks.perfil = "UE";
  mocks.consulta.isPending = false;
  mocks.consulta.isError = false;
  mocks.consulta.data = {
    criado_por_perfil: "UE",
    uuid: "sol1",
    situacao: "necessidade_revisao_ue",
    username: "26755818011",
    nome_usuario: "DRE ADMIN",
    observacoes_ultima_analise: "Deve alterar algo logo",
    tipo_atendimento: "comum",
    informacoes_adicionais: null,
    unidade_educacional: {
      uuid: "ue1",
      nome: "Escola",
      diretoria_regional: { nome: "DRE completa" },
    },
    servicos: [servico()],
  };
  mocks.editar.mockResolvedValue({ success: true, codigo: "001" });
});

function modal() {
  return vi.mocked(ConfirmarSolicitacaoManutencaoModal).mock.lastCall![0];
}

it("bloqueia acesso direto pela UE a uma solicitação criada pela DRE", () => {
  mocks.consulta.data.criado_por_perfil = "DRE";
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(screen.getByRole("alert")).toHaveTextContent("não está disponível para edição");
});
function itens() {
  return vi.mocked(EditarServicosManutencao).mock.lastCall![0];
}

it("mostra a exclusão somente para a UE quando a solicitação não foi enviada à DRE", () => {
  mocks.consulta.data.situacao = "nao_enviado_dre";
  const { rerender } = render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(screen.getByRole("button", { name: "Excluir solicitação" })).toBeEnabled();
  mocks.consulta.data.situacao = "necessidade_revisao_ue";
  rerender(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(screen.queryByRole("button", { name: "Excluir solicitação" })).not.toBeInTheDocument();
  mocks.consulta.data.situacao = "nao_enviado_dre";
  mocks.perfil = "DRE";
  rerender(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(screen.queryByRole("button", { name: "Excluir solicitação" })).not.toBeInTheDocument();
});

it("exibe a justificativa e o responsável da revisão para a UE", () => {
  const { rerender } = render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(screen.getByText(/O usuário RF 26755818011 - DRE ADMIN apontou/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clique aqui" }));
  expect(screen.getByRole("dialog", { name: "Necessidade de revisão" })).toHaveTextContent(
    "Deve alterar algo logo",
  );
  fireEvent.click(screen.getAllByRole("button", { name: "Fechar" })[1]);
  expect(screen.queryByRole("dialog", { name: "Necessidade de revisão" })).not.toBeInTheDocument();
  mocks.consulta.data.situacao = "nao_enviado_dre";
  rerender(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(screen.queryByRole("button", { name: "Clique aqui" })).not.toBeInTheDocument();
  mocks.consulta.data.situacao = "necessidade_revisao_ue";
  mocks.perfil = "DRE";
  rerender(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(screen.queryByRole("button", { name: "Clique aqui" })).not.toBeInTheDocument();
});

it("informa quando a justificativa da última análise não está disponível", () => {
  mocks.consulta.data.observacoes_ultima_analise = null;
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  fireEvent.click(screen.getByRole("button", { name: "Clique aqui" }));
  expect(screen.getByRole("dialog", { name: "Necessidade de revisão" })).toHaveTextContent(
    "Justificativa indisponível.",
  );
});

it("informa quando o RF e o nome do responsável não estão disponíveis", () => {
  mocks.consulta.data.username = null;
  mocks.consulta.data.nome_usuario = " ";
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(
    screen.getByText(/O usuário RF não informado - Nome não informado apontou/),
  ).toBeInTheDocument();
});

it("exibe falha na consulta e permite tentar novamente", () => {
  mocks.consulta.isError = true;
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar");
  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(mocks.consulta.refetch).toHaveBeenCalledOnce();
});

it("salva sem envio, altera tipo e informações e preserva a identidade dos serviços e anexos", async () => {
  mocks.consulta.data.servicos = [
    servico(),
    { ...servico(), uuid: undefined, id: 7 },
    { ...servico(), uuid: undefined, servico_uuid: null, servico_especifico: "Vidraçaria" },
  ];
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(itens().valor.map((item) => item.chave)).toEqual(["item1", "7", "2"]);
  expect(screen.getByText("DRE completa")).toBeInTheDocument();
  act(() => vi.mocked(DadosSolicitacaoManutencao).mock.lastCall![0].onChange!("urgente"));
  fireEvent.change(screen.getByLabelText("Informações adicionais (opcional)"), {
    target: { value: "Nova observação" },
  });
  const novo = new File(["nova"], "nova.jpg", { type: "image/jpeg" });
  act(() => itens().onChange(itens().valor.map((item) => ({ ...item, novosArquivos: [novo] }))));
  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Salvar e continuar depois" }));
  });
  const payload = mocks.editar.mock.calls[0][0];
  expect(payload).toEqual(
    expect.objectContaining({
      enviar: false,
      tipo_atendimento: "urgente",
      informacoes_adicionais: "Nova observação",
    }),
  );
  expect(payload.servicos[0]).toEqual(
    expect.objectContaining({ uuid: "item1", arquivos: [{ uuid: "a1" }, { arquivo: [novo] }] }),
  );
  expect(payload.servicos[2]).toEqual(
    expect.objectContaining({ servico: "outros", servico_especifico: "Vidraçaria" }),
  );
  expect(mocks.sucesso).toHaveBeenCalledWith({
    titulo: "Sucesso!",
    descricao: "As alterações foram salvas.",
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(useSolicitacaoManutencaoEnviadaStore.getState()).toEqual(
    expect.objectContaining({
      codigo: "001",
      enviada: false,
      editada: true,
    }),
  );
});

it("impede duas gravações simultâneas e permite tentar novamente após erro da API", async () => {
  let concluir!: (value: unknown) => void;
  mocks.editar.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        concluir = resolve;
      }),
  );
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  fireEvent.change(screen.getByLabelText("Informações adicionais (opcional)"), {
    target: { value: "Dados atualizados" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
  act(() => {
    modal().onEnviar();
  });
  fireEvent.change(screen.getByLabelText("Devolutiva da revisão*"), { target: { value: "Revisado" } });
  act(() => {
    fireEvent.click(screen.getByRole("button", { name: "Reenviar solicitação" }));
    fireEvent.click(screen.getByRole("button", { name: "Reenviar solicitação" }));
  });
  expect(mocks.editar).toHaveBeenCalledOnce();
  await act(async () => {
    concluir({ success: false, title: "Erro", message: "Inválido" });
  });
  expect(screen.getByRole("alertdialog", { name: "Reenviar solicitação" })).toBeInTheDocument();
  expect(mocks.erro).toHaveBeenCalledWith({ titulo: "Erro", descricao: "Inválido" });
  expect(useSolicitacaoManutencaoEnviadaStore.getState().codigo).toBeNull();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Reenviar solicitação" }));
  });
  expect(mocks.editar).toHaveBeenCalledTimes(2);
  expect(useSolicitacaoManutencaoEnviadaStore.getState()).toEqual(
    expect.objectContaining({
      codigo: "001",
      enviada: true,
      editada: true,
    }),
  );
  expect(mocks.sucesso).toHaveBeenCalledWith({
    titulo: "Sucesso!",
    descricao: "A solicitação foi enviada com sucesso.",
  });
});

it("não abre confirmação nem envia quando os dados estão inválidos", async () => {
  mocks.consulta.data.unidade_educacional = undefined;
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  fireEvent.submit(screen.getByRole("button", { name: "Salvar" }).closest("form")!);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await act(async () => {
    modal().onEnviar();
  });
  expect(mocks.editar).not.toHaveBeenCalled();
});

it("não abre confirmação enquanto uma gravação está pendente", () => {
  mocks.isPending = true;
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  fireEvent.submit(screen.getByRole("button", { name: "Salvar" }).closest("form")!);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(mocks.editar).not.toHaveBeenCalled();
});

it("envia serviço novo com arquivo sem exigir uma lista de anexos existentes", async () => {
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  const novo = new File(["nova"], "nova.jpg", { type: "image/jpeg" });
  act(() =>
    itens().onChange([
      { ...itens().valor[0], arquivos: undefined, novosArquivos: [novo] },
    ] as unknown as ComponentProps<typeof EditarServicosManutencao>["valor"]),
  );
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Enviar para DRE" }));
  });
  fireEvent.change(screen.getByLabelText("Devolutiva da revisão*"), { target: { value: "Arquivo adicionado" } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Reenviar solicitação" }));
  });
  expect(mocks.editar).toHaveBeenCalledWith(
    expect.objectContaining({
      servicos: [expect.objectContaining({ arquivos: [{ arquivo: [novo] }] })],
    }),
  );
});

it("bloqueia o envio quando as imagens de serviços diferentes excedem o limite total", () => {
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  const arquivos = Array.from(
    { length: 6 },
    (_, indice) =>
      new File([new Uint8Array(2 * 1024 * 1024)], `foto-${indice}.jpg`, { type: "image/jpeg" }),
  );
  const primeiro = itens().valor[0];
  act(() =>
    itens().onChange([
      { ...primeiro, novosArquivos: arquivos.slice(0, 3) },
      { ...primeiro, chave: "item2", novosArquivos: arquivos.slice(3) },
    ]),
  );
  expect(screen.getByText("A soma dos arquivos não pode ultrapassar 10 MB!")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  expect(mocks.editar).not.toHaveBeenCalled();
});


it("habilita salvar apenas quando há alterações válidas e permite enviar sem alteração", () => {
  render(<EditarSolicitacaoManutencaoPage uuid="sol1" />);
  const salvar = screen.getByRole("button", { name: "Salvar" });
  const campo = screen.getByLabelText("Informações adicionais (opcional)");
  expect(salvar).toBeDisabled();
  expect(screen.getByRole("button", { name: "Enviar para DRE" })).toBeEnabled();
  fireEvent.change(campo, { target: { value: "Texto alterado" } });
  expect(salvar).toBeEnabled();
  fireEvent.change(campo, { target: { value: "" } });
  expect(salvar).toBeDisabled();
  act(() => itens().onChange([{ ...itens().valor[0], novosArquivos: [new File(["foto"], "nova.jpg", { type: "image/jpeg" })] }]));
  expect(salvar).toBeEnabled();
  act(() => itens().onChange([{ ...itens().valor[0], novosArquivos: [] }]));
  expect(salvar).toBeDisabled();
});
