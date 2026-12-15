import { zodResolver } from "@hookform/resolvers/zod";
import { fireEvent, render, screen } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DocumentoFuncaoField } from "@/features/profissional/components/form/DocumentoFuncaoField";
import {
  profissionalSchema,
  type ProfissionalSchema,
  type ProfissionalSchemaOutput,
} from "@/features/profissional/schemas/profissional.schema";

const { baixarArquivo, otimizarImagemNoServidor } = vi.hoisted(() => ({
  baixarArquivo: vi.fn(),
  otimizarImagemNoServidor: vi.fn(
    async (arquivo: File) =>
      new File(["webp"], arquivo.name.replace(/\.(jpe?g|png)$/i, ".webp"), {
        type: "image/webp",
      }),
  ),
}));

vi.mock("@/utils/arquivo", () => ({ baixarArquivo }));
vi.mock("@/services/arquivos/otimizar-imagem", () => ({ otimizarImagemNoServidor }));

function Wrapper({
  comDocumento = false,
  semArquivoInicial = false,
  comValidacao = false,
}: {
  readonly comDocumento?: boolean;
  readonly semArquivoInicial?: boolean;
  readonly comValidacao?: boolean;
}) {
  const methods = useForm<ProfissionalSchema, unknown, ProfissionalSchemaOutput>({
    resolver: comValidacao ? zodResolver(profissionalSchema) : undefined,
    defaultValues: {
      nome: "",
      rg: "",
      cpf: "",
      funcoes: [
        {
          uuid_cargo: "cargo-1",
          documentos: [
            comDocumento
              ? {
                  uuid: "documento-1",
                  nome_original: "registro.pdf",
                  arquivo_url: "https://example.com/registro.pdf",
                  arquivo: [],
                }
              : { arquivo: semArquivoInicial ? undefined : [] },
          ],
        },
      ],
    },
  });

  return (
    <FormProvider {...methods}>
      <DocumentoFuncaoField indiceFuncao={0} indiceDocumento={0} label="Registro" />
    </FormProvider>
  );
}

describe("DocumentoFuncaoField", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("exibe o estado vazio e abre o seletor de arquivos", () => {
    const { container } = render(<Wrapper semArquivoInicial />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const click = vi.spyOn(input, "click");

    expect(screen.getByText("Selecione um arquivo")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Escolher arquivo" }));

    expect(click).toHaveBeenCalledOnce();
  });

  it("ignora o cancelamento da seleção de arquivo", () => {
    const { container } = render(<Wrapper />);

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: null },
    });

    expect(screen.getByText("Selecione um arquivo")).toBeInTheDocument();
  });

  it("exibe e baixa o documento persistido", () => {
    render(<Wrapper comDocumento />);

    const link = screen.getByRole("link", { name: "Baixar arquivo registro.pdf" });
    expect(link).toHaveAttribute("href", "https://example.com/registro.pdf");
    fireEvent.click(link);
    expect(baixarArquivo).toHaveBeenCalledWith({
      nome: "registro.pdf",
      url: "https://example.com/registro.pdf",
    });
  });

  it("substitui o documento persistido por um arquivo local", () => {
    const { container } = render(<Wrapper comDocumento />);
    const arquivo = new File(["novo"], "novo.pdf", { type: "application/pdf" });

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [arquivo] },
    });

    expect(screen.getByText("novo.pdf")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /baixar arquivo/i })).not.toBeInTheDocument();
  });

  it("remove um arquivo local selecionado", () => {
    const { container } = render(<Wrapper />);
    const arquivo = new File(["novo"], "novo.pdf", { type: "application/pdf" });

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [arquivo] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Remover arquivo novo.pdf" }));

    expect(screen.getByText("Selecione um arquivo")).toBeInTheDocument();
  });

  it("exibe o erro de validação do arquivo selecionado e o limpa ao remover", async () => {
    const { container } = render(<Wrapper comValidacao />);

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(["x"], "documento.pdf", { type: "application/pdf" })] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A imagem deve ser um arquivo PNG, JPG, JPEG ou WEBP.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Remover arquivo documento.pdf" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("otimiza uma imagem selecionada e armazena o arquivo WebP", async () => {
    const { container } = render(<Wrapper comValidacao />);
    const imagem = new File(["png"], "documento.png", { type: "image/png" });

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [imagem] },
    });

    expect(await screen.findByText("documento.webp")).toBeInTheDocument();
    expect(otimizarImagemNoServidor).toHaveBeenCalledWith(imagem);
  });

  it("não exibe erro ao selecionar um arquivo válido", async () => {
    const { container } = render(<Wrapper comValidacao />);

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [new File(["x"], "documento.png", { type: "image/png" })] },
    });

    expect(await screen.findByText("documento.webp")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("remove o documento persistido e passa a exigir um novo arquivo", () => {
    render(<Wrapper comDocumento />);

    fireEvent.click(screen.getByRole("button", { name: "Remover arquivo registro.pdf" }));

    expect(screen.getByText("Selecione um arquivo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Escolher arquivo" })).toBeInTheDocument();
  });
  it("deve exibir erro de otimização quando a promessa rejeitar com valor diferente de Error", async () => {
    vi.mocked(otimizarImagemNoServidor).mockRejectedValueOnce("Falha");

    const { container } = render(<Wrapper />);

    const arquivo = new File(["imagem"], "foto.png", {
      type: "image/png",
    });

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [arquivo] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível otimizar a imagem. O arquivo original foi mantido.",
    );

    expect(screen.getByText("foto.png")).toBeInTheDocument();
  });
  it("não deve exibir erro de validação enquanto o campo não foi tocado e não possui arquivo", () => {
    render(<Wrapper comValidacao />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it.each([
    [new Error("Falha na conversão"), "Falha na conversão. O arquivo original foi mantido."],
    ["Falha", "Não foi possível otimizar a imagem. O arquivo original foi mantido."],
  ])("deve manter arquivo original quando otimização falhar", async (erro, mensagem) => {
    vi.mocked(otimizarImagemNoServidor).mockRejectedValueOnce(erro);

    const { container } = render(<Wrapper />);

    const arquivo = new File(["imagem"], "foto.png", {
      type: "image/png",
    });

    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [arquivo] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(mensagem);
    expect(screen.getByText("foto.png")).toBeInTheDocument();
  });
});
