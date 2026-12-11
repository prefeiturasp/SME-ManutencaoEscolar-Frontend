import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProfissionalForm } from "../components/form/ProfissionalForm";
import { ProfissionalApiError } from "../hooks/useCreateProfissional";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  mutate: vi.fn(),
  updateMutate: vi.fn(),
  useProfissional: vi.fn(),
  useListarCargos: vi.fn(),
  toastErro: vi.fn(),
  toastSucesso: vi.fn(),
  submitClick: undefined as undefined | (() => void),
}));

vi.mock("@/components/ui/button", async (importOriginal) => {
  const { Button: RealButton } = await importOriginal<typeof import("@/components/ui/button")>();
  return {
    Button: (props: React.ComponentProps<typeof RealButton>) => {
      if (props.children === "Cadastrar profissional" || props.children === "Salvar") {
        mocks.submitClick = () => props.onClick?.({} as React.MouseEvent<HTMLButtonElement>);
      }
      return <RealButton {...props} />;
    },
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));
vi.mock("@/features/cargo/hooks/useListarCargo", () => ({
  useListarCargos: mocks.useListarCargos,
}));
vi.mock("../hooks/useCreateProfissional", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../hooks/useCreateProfissional")>()),
  useCreateProfissional: () => ({ mutate: mocks.mutate, isPending: false }),
}));
vi.mock("../hooks/useProfissional", () => ({
  useProfissional: mocks.useProfissional,
}));
vi.mock("../hooks/useUpdateProfissional", () => ({
  useUpdateProfissional: () => ({ mutate: mocks.updateMutate, isPending: false }),
}));
vi.mock("../components/form/ProfissionalExclusao", () => ({
  ProfissionalExclusao: () => <div data-testid="profissional-exclusao" />,
}));
vi.mock("@/components/ui/toast-custom", () => ({
  toastErro: mocks.toastErro,
  toastSucesso: mocks.toastSucesso,
}));
vi.mock("@/components/shared/LoadingGlobal/LoadingGlobal", () => ({
  LoadingGlobal: () => <div role="status">Carregando profissional</div>,
}));
vi.mock("@/components/shared/ListaVazia/ListaVazia", () => ({
  ListaVazio: ({ titulo }: { titulo: string }) => <div>{titulo}</div>,
}));

vi.mock("@/components/form", async () => {
  const { useFormContext } = await import("react-hook-form");
  type FieldProps = {
    name: string;
    label: string;
    options?: { value: string; label: string }[];
    onValueChange?: (value: string) => void;
    arquivoAtual?: { nome: string; url: string };
    onRemoverArquivoAtual?: () => void;
  };
  function TextField({ name, label }: FieldProps) {
    const { register } = useFormContext();
    return (
      <label>
        {label}
        <input aria-label={label} {...register(name)} />
      </label>
    );
  }
  function SelectField({ name, label, options }: FieldProps) {
    const { register } = useFormContext();
    return (
      <label>
        {label}
        <select aria-label={label} {...register(name)}>
          <option value="">Selecione</option>
          {options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function FileField({ name, label, arquivoAtual, onRemoverArquivoAtual }: FieldProps) {
    const { setValue } = useFormContext();
    return (
      <div>
        <label htmlFor={name}>{label}</label>
        {arquivoAtual && (
          <>
            <a href={arquivoAtual.url}>Baixar arquivo {arquivoAtual.nome}</a>
            <button type="button" onClick={onRemoverArquivoAtual}>
              Remover arquivo {arquivoAtual.nome}
            </button>
          </>
        )}
        <input
          id={name}
          aria-label={label}
          type="file"
          onChange={(event) =>
            setValue(name, Array.from(event.target.files ?? []), { shouldValidate: true })
          }
        />
      </div>
    );
  }
  return {
    FormTextField: TextField,
    FormMaskedField: TextField,
    FormSelectField: SelectField,
    FormFileField: FileField,
  };
});

vi.mock("@/components/form/FormComboboxField", async () => {
  const { useFormContext } = await import("react-hook-form");
  return {
    FormComboboxField: ({
      name,
      label,
      options,
      onValueChange,
    }: {
      name: string;
      label: string;
      options: { value: string; label: string }[];
      onValueChange: (value: string) => void;
    }) => {
      const { setValue, watch } = useFormContext();
      return (
        <label>
          {label}
          <select
            aria-label={label}
            value={watch(name) ?? ""}
            onChange={(event) => {
              setValue(name, event.target.value, { shouldValidate: true });
              onValueChange(event.target.value);
            }}
          >
            <option value="">Selecione</option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      );
    },
  };
});

const cargos = [
  {
    uuid: "cargo-1",
    nome: "Engenheiro",
    exige_documento: true,
    documentos: [{ id: 1, nome: "Registro" }],
  },
  { uuid: "cargo-2", nome: "Auxiliar", exige_documento: false, documentos: [] },
];

function preencherDados() {
  fireEvent.change(screen.getByLabelText("Nome do profissional"), {
    target: { value: "João da Silva" },
  });
  fireEvent.change(screen.getByLabelText("Registro Geral (RG)"), {
    target: { value: "123456789" },
  });
  fireEvent.change(screen.getByLabelText("CPF ou CIN"), { target: { value: "12345678901" } });
  fireEvent.change(screen.getByLabelText("Status"), { target: { value: "true" } });
}

/** Monta os documentos exigidos (snapshot do vínculo) a partir dos anexos do mock. */
function exigidosDe(documentos: { nome_documento?: string; [chave: string]: unknown }[]) {
  return documentos.map((documento, indice) => ({
    uuid: `exigido-${indice + 1}`,
    nome: documento.nome_documento ?? "Registro",
    ordem: indice + 1,
    documento,
  }));
}

describe("ProfissionalForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.submitClick = undefined;
    mocks.useProfissional.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    });
    mocks.useListarCargos.mockReturnValue({ data: { results: cargos } });
  });

  it("bloqueia cadastro incompleto, carrega todos os cargos e permite cancelar", () => {
    render(<ProfissionalForm />);
    expect(mocks.useListarCargos).toHaveBeenCalledWith({ page_size: "all" });
    expect(screen.getByRole("button", { name: "Cadastrar profissional" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(mocks.push).toHaveBeenCalledWith("/profissionais");
  });

  it("mostra o documento obrigatório e cadastra depois do anexo", async () => {
    render(<ProfissionalForm />);
    preencherDados();
    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-1" } });
    expect(screen.getByLabelText("Registro")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cadastrar profissional" })).toBeDisabled();
    const arquivo = new File(["registro"], "registro.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Registro"), {
      target: { files: [arquivo] },
    });

    const botaoCadastrar = screen.getByRole("button", {
      name: "Cadastrar profissional",
    });

    await waitFor(() => {
      expect(botaoCadastrar).toBeEnabled();
    });

    fireEvent.click(botaoCadastrar);
    await waitFor(() => expect(mocks.mutate).toHaveBeenCalledOnce());
    const [payload, callbacks] = mocks.mutate.mock.calls[0];
    expect(payload).toMatchObject({
      nome: "João da Silva",
      cpf: "12345678901",
      status: true,
      funcoes: [{ uuid_cargo: "cargo-1", documentos: [{ arquivo: [arquivo] }] }],
    });
    callbacks.onSuccess({ success: true });
    expect(mocks.toastSucesso).toHaveBeenCalled();
    expect(mocks.replace).toHaveBeenCalledWith("/profissionais");
  });

  it("limpa os documentos ao trocar para uma função que não exige anexo", async () => {
    render(<ProfissionalForm />);
    preencherDados();
    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-1" } });
    const arquivo = new File(["registro"], "registro.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Registro"), { target: { files: [arquivo] } });

    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-2" } });
    expect(screen.queryByLabelText("Registro")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar profissional" }));

    await waitFor(() => expect(mocks.mutate).toHaveBeenCalledOnce());
    expect(mocks.mutate.mock.calls[0][0].funcoes).toEqual([
      { uuid_cargo: "cargo-2", documentos: [] },
    ]);
  });

  it("adiciona e remove funções sem repetir cargos", () => {
    render(<ProfissionalForm />);
    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar função" }));
    const selects = screen.getAllByLabelText("Função");
    expect(
      within(selects[1]).queryByRole("option", { name: "Engenheiro" }),
    ).not.toBeInTheDocument();
    fireEvent.change(selects[1], { target: { value: "cargo-2" } });
    expect(screen.getByRole("button", { name: "Adicionar função" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Remover função 1" }));
    expect(screen.getAllByLabelText("Função")).toHaveLength(1);
  });

  it("ignora cargos sem UUID nas opções de função", () => {
    mocks.useListarCargos.mockReturnValue({
      data: { results: [...cargos, { nome: "Sem identificador", documentos: [] }] },
    });
    render(<ProfissionalForm />);

    expect(screen.queryByRole("option", { name: "Sem identificador" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar função" }));
    expect(screen.getByRole("button", { name: "Adicionar função" })).toBeDisabled();
  });

  it("trata erro da API e falha inesperada no onError", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ProfissionalForm />);
    preencherDados();
    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar profissional" }));
    await waitFor(() => expect(mocks.mutate).toHaveBeenCalledOnce());
    const callbacks = mocks.mutate.mock.calls[0][1];
    const erroApi = new ProfissionalApiError("CPF duplicado");
    callbacks.onError(erroApi);
    expect(mocks.toastErro).toHaveBeenCalledWith({
      titulo: "Erro",
      descricao: "Não conseguimos cadastrar o profissional. Por favor, tente novamente.",
    });
    expect(consoleError).toHaveBeenCalledWith("Erro ao cadastrar profissional:", erroApi);
    const erroInesperado = new Error("Falha inesperada");
    callbacks.onError(erroInesperado);
    expect(consoleError).toHaveBeenCalledWith("Erro ao cadastrar profissional:", erroInesperado);
    expect(mocks.toastErro).toHaveBeenCalledTimes(2);
    expect(mocks.replace).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it.each([
    [
      { cpf: true, rg: false },
      "Já existe um profissional cadastrado com este CPF. Verifique os dados informados ou consulte o cadastro existente antes de continuar.",
    ],
    [
      { cpf: false, rg: true },
      "Já existe um profissional cadastrado com este RG. Verifique os dados informados ou consulte o cadastro existente antes de continuar.",
    ],
    [
      { cpf: true, rg: true },
      "Já existe um profissional cadastrado com o CPF e o RG informados. Verifique os dados ou consulte o cadastro existente antes de continuar.",
    ],
  ])("abre o modal de duplicidade no cadastro (%j)", async (duplicidade, mensagem) => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ProfissionalForm />);
    preencherDados();
    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar profissional" }));
    await waitFor(() => expect(mocks.mutate).toHaveBeenCalledOnce());
    const callbacks = mocks.mutate.mock.calls[0][1];

    act(() => callbacks.onError(new ProfissionalApiError("Dados inválidos", duplicidade)));

    const modal = await screen.findByRole("alertdialog");
    expect(within(modal).getByText("Não é possível cadastrar o profissional")).toBeInTheDocument();
    expect(within(modal).getByText(mensagem)).toBeInTheDocument();
    expect(mocks.toastErro).not.toHaveBeenCalled();

    fireEvent.click(within(modal).getAllByRole("button", { name: "Fechar" })[0]);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    consoleError.mockRestore();
  });

  it("usa o título de edição no modal de duplicidade", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.useProfissional.mockReturnValue({
      data: {
        uuid: "profissional-1",
        nome: "Maria Souza",
        rg: "123456789",
        cpf: "12345678901",
        status: true,
        funcoes: [
          {
            uuid: "funcao-1",
            uuid_cargo: "cargo-1",
            nome_cargo: "Engenheiro",
            documentos: [
              {
                uuid: "documento-1",
                nome_original: "registro.pdf",
                arquivo: "https://example.com/registro.pdf",
              },
            ],
            documentos_exigidos: exigidosDe([
              {
                uuid: "documento-1",
                nome_original: "registro.pdf",
                arquivo: "https://example.com/registro.pdf",
              },
            ]),
          },
        ],
      },
      isLoading: false,
      isError: false,
    });
    render(<ProfissionalForm uuid="profissional-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mocks.updateMutate).toHaveBeenCalledOnce());
    act(() =>
      mocks.updateMutate.mock.calls[0][1].onError(
        new ProfissionalApiError("Dados inválidos", { cpf: true, rg: false }),
      ),
    );
    expect(await screen.findByText("Não é possível editar o profissional")).toBeInTheDocument();
    consoleError.mockRestore();
  });

  it("não envia dados inválidos e aguarda cargos quando a lista não chegou", () => {
    mocks.useListarCargos.mockReturnValue({ data: undefined });
    render(<ProfissionalForm />);
    expect(screen.getByRole("button", { name: "Adicionar função" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cadastrar profissional" })).toBeDisabled();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("bloqueia o envio quando o cargo selecionado desaparece da lista", async () => {
    const { rerender } = render(<ProfissionalForm />);
    preencherDados();
    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-2" } });
    expect(screen.getByRole("button", { name: "Cadastrar profissional" })).toBeEnabled();

    mocks.useListarCargos.mockReturnValue({ data: { results: [cargos[0]] } });
    rerender(<ProfissionalForm />);
    expect(screen.getByRole("button", { name: "Cadastrar profissional" })).toBeDisabled();

    await act(async () => {
      mocks.submitClick?.();
    });
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("não envia quando a validação do RG falha apesar dos campos preenchidos", async () => {
    render(<ProfissionalForm />);
    preencherDados();
    fireEvent.change(screen.getByLabelText("Registro Geral (RG)"), { target: { value: "123" } });
    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-2" } });

    fireEvent.click(screen.getByRole("button", { name: "Cadastrar profissional" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Cadastrar profissional" })).toBeEnabled(),
    );
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("carrega os dados existentes e atualiza o profissional", async () => {
    mocks.useProfissional.mockReturnValue({
      data: {
        uuid: "profissional-1",
        nome: "Maria Souza",
        rg: "123456789",
        cpf: "12345678901",
        status: true,
        funcoes: [
          {
            uuid: "funcao-1",
            uuid_cargo: "cargo-1",
            nome_cargo: "Engenheiro",
            criado_por: "João da Silva",
            registro_funcional: "1234567",
            criado_em: "2026-09-28T10:30:00",
            documentos: [
              {
                uuid: "documento-1",
                nome_original: "registro.pdf",
                arquivo: "https://example.com/registro.pdf",
              },
            ],
            documentos_exigidos: exigidosDe([
              {
                uuid: "documento-1",
                nome_original: "registro.pdf",
                arquivo: "https://example.com/registro.pdf",
              },
            ]),
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(<ProfissionalForm uuid="profissional-1" />);

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do profissional")).toHaveValue("Maria Souza"),
    );
    expect(screen.getByRole("heading", { name: "Edição de profissional" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /baixar arquivo registro\.pdf/i })).toHaveAttribute(
      "href",
      "https://example.com/registro.pdf",
    );
    expect(
      screen.getByText("Função inserida por João da Silva - RF N° 1234567 em 28/09/2026 às 10:30"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(mocks.updateMutate).toHaveBeenCalledOnce());
    expect(mocks.updateMutate.mock.calls[0][0]).toMatchObject({
      nome: "Maria Souza",
      funcoes: [
        {
          uuid: "funcao-1",
          uuid_cargo: "cargo-1",
          documentos: [{ uuid: "documento-1" }],
        },
      ],
    });
    mocks.updateMutate.mock.calls[0][1].onSuccess();
    expect(mocks.toastSucesso).toHaveBeenCalledWith({
      titulo: "Sucesso",
      descricao: "As alterações foram salvas.",
    });
  });

  it.each([
    [true, true],
    [false, false],
  ])("exibe o aviso de cargo alterado quando cargo_alterado=%s", async (cargoAlterado, visivel) => {
    mocks.useProfissional.mockReturnValue({
      data: {
        uuid: "profissional-1",
        nome: "Maria Souza",
        rg: "123456789",
        cpf: "12345678901",
        status: true,
        funcoes: [
          {
            uuid: "funcao-1",
            uuid_cargo: "cargo-1",
            nome_cargo: "Engenheiro",
            cargo_alterado: cargoAlterado,
            documentos: [
              {
                uuid: "documento-1",
                nome_original: "registro.pdf",
                arquivo: "https://example.com/registro.pdf",
              },
            ],
            documentos_exigidos: exigidosDe([
              {
                uuid: "documento-1",
                nome_original: "registro.pdf",
                arquivo: "https://example.com/registro.pdf",
              },
            ]),
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(<ProfissionalForm uuid="profissional-1" />);

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do profissional")).toHaveValue("Maria Souza"),
    );
    const aviso = screen.queryByText("Este cargo teve alterações no cadastro.");
    if (visivel) {
      expect(aviso).toBeInTheDocument();
      expect(screen.getByText(/remova o cargo e adicione novamente/i)).toBeInTheDocument();
    } else {
      expect(aviso).not.toBeInTheDocument();
    }
  });

  it("mantém os documentos salvos quando o cargo ganhou novos documentos depois do vínculo", async () => {
    mocks.useListarCargos.mockReturnValue({
      data: {
        results: [
          {
            uuid: "cargo-1",
            nome: "Pintor",
            exige_documento: true,
            documentos: [
              { id: 1, nome: "Belas Artes" },
              { id: 2, nome: "Pintura Técnica" },
              { id: 3, nome: "Senai" },
            ],
          },
        ],
      },
    });
    mocks.useProfissional.mockReturnValue({
      data: {
        uuid: "profissional-1",
        nome: "Maria Souza",
        rg: "123456789",
        cpf: "12345678901",
        status: true,
        funcoes: [
          {
            uuid: "funcao-1",
            uuid_cargo: "cargo-1",
            nome_cargo: "Pintor",
            cargo_alterado: true,
            documentos: [
              {
                uuid: "documento-1",
                nome_documento: "Pintura Técnica",
                nome_original: "pintura.pdf",
                arquivo: "https://example.com/pintura.pdf",
              },
              {
                uuid: "documento-2",
                nome_documento: "Senai",
                nome_original: "senai.pdf",
                arquivo: "https://example.com/senai.pdf",
              },
            ],
            documentos_exigidos: exigidosDe([
              {
                uuid: "documento-1",
                nome_documento: "Pintura Técnica",
                nome_original: "pintura.pdf",
                arquivo: "https://example.com/pintura.pdf",
              },
              {
                uuid: "documento-2",
                nome_documento: "Senai",
                nome_original: "senai.pdf",
                arquivo: "https://example.com/senai.pdf",
              },
            ]),
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(<ProfissionalForm uuid="profissional-1" />);

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do profissional")).toHaveValue("Maria Souza"),
    );
    expect(screen.getByText("Pintura Técnica")).toBeInTheDocument();
    expect(screen.getByText("Senai")).toBeInTheDocument();
    expect(screen.queryByText("Belas Artes")).not.toBeInTheDocument();
    expect(screen.getByText("pintura.pdf")).toBeInTheDocument();
    expect(screen.getByText("senai.pdf")).toBeInTheDocument();
    expect(screen.getByText("Este cargo teve alterações no cadastro.")).toBeInTheDocument();
  });

  it("não exige novos documentos de vínculo salvo sem documentos quando o cargo passou a exigi-los", async () => {
    mocks.useListarCargos.mockReturnValue({ data: { results: [cargos[0]] } });
    mocks.useProfissional.mockReturnValue({
      data: {
        uuid: "profissional-1",
        nome: "Maria Souza",
        rg: "123456789",
        cpf: "12345678901",
        status: true,
        funcoes: [
          {
            uuid: "funcao-1",
            uuid_cargo: "cargo-1",
            nome_cargo: "Engenheiro",
            cargo_alterado: true,
            documentos: [],
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(<ProfissionalForm uuid="profissional-1" />);

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do profissional")).toHaveValue("Maria Souza"),
    );
    expect(screen.queryByText("Registro")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });

  it("exige um novo anexo ao remover um documento já salvo", async () => {
    mocks.useProfissional.mockReturnValue({
      data: {
        uuid: "profissional-1",
        nome: "Maria Souza",
        rg: "123456789",
        cpf: "12345678901",
        status: true,
        funcoes: [
          {
            uuid: "funcao-1",
            uuid_cargo: "cargo-1",
            nome_cargo: "Engenheiro",
            documentos: [
              {
                uuid: "documento-1",
                nome_original: "registro.pdf",
                arquivo: "https://example.com/registro.pdf",
              },
            ],
            documentos_exigidos: exigidosDe([
              {
                uuid: "documento-1",
                nome_original: "registro.pdf",
                arquivo: "https://example.com/registro.pdf",
              },
            ]),
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(<ProfissionalForm uuid="profissional-1" />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled());

    fireEvent.click(screen.getByRole("button", { name: "Remover arquivo registro.pdf" }));

    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    expect(
      screen.queryByRole("link", { name: /baixar arquivo registro\.pdf/i }),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-2" } });
    expect(screen.queryByLabelText("Registro")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Função"), { target: { value: "cargo-1" } });

    expect(screen.getByRole("link", { name: /baixar arquivo registro\.pdf/i })).toHaveAttribute(
      "href",
      "https://example.com/registro.pdf",
    );
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });

  it("exibe os estados de carregamento e profissional indisponível", () => {
    mocks.useProfissional.mockReturnValue({ data: undefined, isLoading: true, isError: false });
    const { rerender } = render(<ProfissionalForm uuid="profissional-1" />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando profissional");

    mocks.useProfissional.mockReturnValue({ data: undefined, isLoading: false, isError: true });
    rerender(<ProfissionalForm uuid="profissional-1" />);
    expect(screen.getByText("Esta informação não está mais disponível!")).toBeInTheDocument();

    mocks.useProfissional.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    rerender(<ProfissionalForm uuid="profissional-1" />);
    expect(screen.getByText("Esta informação não está mais disponível!")).toBeInTheDocument();
  });

  it("mapeia valores vazios e exibe os fallbacks da auditoria", async () => {
    mocks.useProfissional.mockReturnValue({
      data: {
        uuid: "profissional-1",
        nome: "Maria Souza",
        rg: "123456789",
        cpf: "12345678901",
        status: false,
        criado_por: null,
        criado_em: "2026-09-28T10:30:00",
        registro_funcional_criador: null,
        atualizado_por: "Ana",
        atualizado_em: "2026-09-29T11:45:00",
        registro_funcional_editor: null,
        funcoes: [
          {
            uuid: "funcao-2",
            uuid_cargo: "cargo-2",
            nome_cargo: "Auxiliar",
            documentos: undefined,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    const { rerender } = render(<ProfissionalForm uuid="profissional-1" />);
    await waitFor(() => expect(screen.getByLabelText("Status")).toHaveValue("false"));
    expect(screen.getByText(/INSERIDO por Não informado/)).toBeInTheDocument();
    expect(screen.getByText(/ALTERADO por Ana/)).toHaveTextContent(
      "ALTERADO por Ana em 29/09/2026 às 11:45",
    );

    mocks.useProfissional.mockReturnValue({
      data: {
        uuid: "profissional-2",
        nome: "Sem função",
        rg: "123456789",
        cpf: "12345678901",
        status: true,
        criado_por: "Admin",
        criado_em: "2026-09-28T10:30:00",
        funcoes: [],
      },
      isLoading: false,
      isError: false,
    });
    rerender(<ProfissionalForm uuid="profissional-2" />);
    await waitFor(() =>
      expect(screen.getByLabelText("Nome do profissional")).toHaveValue("Sem função"),
    );
  });

  it("usa fallbacks de documento e auditoria da função e trata erro de edição", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.useProfissional.mockReturnValue({
      data: {
        uuid: "profissional-1",
        nome: "Maria Souza",
        rg: "123456789",
        cpf: "12345678901",
        status: true,
        criado_por: "Admin",
        criado_em: "2026-09-28T10:30:00",
        funcoes: [
          {
            uuid: "funcao-1",
            uuid_cargo: "cargo-1",
            nome_cargo: "Engenheiro",
            criado_por: null,
            registro_funcional: null,
            criado_em: "2026-09-28T10:30:00",
            documentos: [
              {
                uuid: "documento-1",
                nome_original: undefined,
                arquivo: "https://example.com/registro.pdf",
              },
            ],
            documentos_exigidos: exigidosDe([
              {
                uuid: "documento-1",
                nome_original: undefined,
                arquivo: "https://example.com/registro.pdf",
              },
            ]),
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(<ProfissionalForm uuid="profissional-1" />);
    await waitFor(() =>
      expect(
        screen.getByRole("link", { name: "Baixar arquivo Documento atual" }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText(/Função inserida por Não informado em/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mocks.updateMutate).toHaveBeenCalledOnce());
    const erro = new Error("Falha");
    mocks.updateMutate.mock.calls[0][1].onError(erro);
    expect(consoleError).toHaveBeenCalledWith("Erro ao atualizar profissional:", erro);
    expect(mocks.toastErro).toHaveBeenLastCalledWith({
      titulo: "Erro",
      descricao: "Não conseguimos salvar as alterações. Por favor, tente novamente.",
    });
    consoleError.mockRestore();
  });
});
