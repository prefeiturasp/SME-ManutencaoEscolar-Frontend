import { TAMANHO_MAXIMO_IMAGEM } from "@/constants/imagens";
import { otimizarImagemNoServidor } from "@/services/arquivos/otimizar-imagem";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRequire } from "node:module";
import { describe, expect, it, vi } from "vitest";
import { AdicionarServicoManutencaoModal } from "../components/form/compartilhados/AdicionarServicoManutencaoModal";
import type { ServicoManutencao } from "../types/solicitacaoManutencao.types";
import { MENSAGEM_LIMITE_TOTAL_ARQUIVOS } from "@/constants/constants";

const opcoes = [{ value: "pintura", label: "Pintura" }];
async function preencher() {
  const select = screen.getByRole("combobox", { name: "Qual o serviço?" });
  fireEvent.keyDown(select, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("option", { name: "Pintura" }));
  fireEvent.change(screen.getByLabelText("Qual local necessita do reparo?"), {
    target: { value: " Sala 1 " },
  });
  fireEvent.blur(screen.getByLabelText("Qual local necessita do reparo?"));
  fireEvent.change(screen.getByLabelText("Breve descrição do serviço"), {
    target: { value: " Pintar parede " },
  });
  fireEvent.blur(screen.getByLabelText("Breve descrição do serviço"));
}
vi.mock("@/services/arquivos/otimizar-imagem", () => ({
  otimizarImagemNoServidor: vi.fn(async (arquivo: File) => arquivo),
}));
describe("AdicionarServicoManutencaoModal", () => {
  it.each([
    [
      new Error("Falha na otimização."),
      "Falha na otimização. Os arquivos originais foram mantidos.",
    ],
    ["falha", "Não foi possível otimizar as imagens. Os arquivos originais foram mantidos."],
  ])("mantém o anexo original quando a otimização falha", async (falha, mensagem) => {
    vi.mocked(otimizarImagemNoServidor).mockRejectedValueOnce(falha);
    render(
      <AdicionarServicoManutencaoModal
        aberto
        opcoes={opcoes}
        onAdicionar={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Fotos do local do reparo"), {
      target: { files: [new File(["foto"], "original.jpg", { type: "image/jpeg" })] },
    });
    expect(await screen.findByText(mensagem)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remover arquivo original.jpg" }),
    ).toBeInTheDocument();
  });
  it("adiciona serviço, ignora seleção cancelada e evita duplicação de anexos", async () => {
    const onAdicionar = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <AdicionarServicoManutencaoModal
        aberto
        opcoes={opcoes}
        onAdicionar={onAdicionar}
        onOpenChange={onOpenChange}
      />,
    );
    const input = screen.getByLabelText("Fotos do local do reparo");
    fireEvent.change(input, { target: { files: null } });
    fireEvent.change(input, { target: { files: [] } });
    fireEvent.blur(input);
    expect(
      screen.getByText("Adicione pelo menos um arquivo do local do reparo."),
    ).toBeInTheDocument();
    await preencher();
    const a = new File(["a"], "foto.jpg", {
      type: "image/jpeg",
      lastModified: 1,
    });

    const b = new File(["bb"], "foto.jpg", {
      type: "image/jpeg",
      lastModified: 1,
    });

    const c = new File(["a"], "foto.jpg", {
      type: "image/jpeg",
      lastModified: 2,
    });

    const d = new File(["d"], "outra.png", {
      type: "image/png",
      lastModified: 1,
    });
    fireEvent.change(input, { target: { files: [a] } });
    fireEvent.change(input, { target: { files: [a, b, c, d] } });
    await waitFor(() => {
      expect(screen.getAllByRole("listitem")).toHaveLength(4);
    });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar serviço" }));
    expect(onAdicionar).toHaveBeenCalledWith(
      expect.objectContaining({
        servico: "pintura",
        local_reparo: "Sala 1",
        descricao: "Pintar parede",
        arquivos: [a, b, c, d],
      }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("fecha pelo X e valida o serviço específico vazio", async () => {
    const onOpenChange = vi.fn();
    render(
      <AdicionarServicoManutencaoModal
        aberto
        opcoes={opcoes}
        onAdicionar={vi.fn()}
        onOpenChange={onOpenChange}
      />,
    );
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("option", { name: "Outros" }));
    fireEvent.blur(screen.getByLabelText("Nome do serviço específico"));
    expect(screen.getByRole("button", { name: "Adicionar serviço" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
  it("rejeita PDF mesmo quando selecionado fora do filtro de formatos", () => {
    render(
      <AdicionarServicoManutencaoModal
        aberto
        opcoes={opcoes}
        onAdicionar={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );
    const input = screen.getByLabelText("Fotos do local do reparo");
    expect(input).toHaveAttribute("accept", ".png,.jpg,.jpeg,.webp");
    fireEvent.change(input, {
      target: { files: [new File(["pdf"], "anexo.pdf", { type: "application/pdf" })] },
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Selecione arquivos PNG, JPG, JPEG e WEBP.",
    );
    expect(
      screen.queryByRole("button", { name: "Remover arquivo anexo.pdf" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar serviço" })).toBeDisabled();
  });
  it.each(["@radix-ui/react-focus-scope", "@radix-ui/react-dismissable-layer"])(
    "Dialog e Select compartilham a mesma instalação de %s",
    (dependencia) => {
      const require = createRequire(import.meta.url);
      const radix = createRequire(require.resolve("radix-ui"));
      const dialog = createRequire(radix.resolve("@radix-ui/react-dialog"));
      const select = createRequire(radix.resolve("@radix-ui/react-select"));
      expect(select.resolve(dependencia)).toBe(dialog.resolve(dependencia));
    },
  );
  it("edita Outros preservando o id e valida a remoção do último anexo", async () => {
    const onAdicionar = vi.fn();
    const arquivo = new File(["imagem"], "anexo.jpg", { type: "image/jpeg" });
    const inicial: ServicoManutencao = {
      id: "mesmo-id",
      servico: "outros",
      servico_especifico: "Serralheria",
      local_reparo: "Portão",
      descricao: "Reparar",
      arquivos: [arquivo],
    };
    render(
      <AdicionarServicoManutencaoModal
        aberto
        opcoes={opcoes}
        servicoInicial={inicial}
        onAdicionar={onAdicionar}
        onOpenChange={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Nome do serviço específico"), {
      target: { value: " " },
    });
    fireEvent.blur(screen.getByLabelText("Nome do serviço específico"));
    expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Nome do serviço específico"), {
      target: { value: " Vidraçaria " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Remover arquivo anexo.jpg" }));
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(
      screen.getByText("Adicione pelo menos um arquivo do local do reparo."),
    ).toBeInTheDocument();
    fireEvent.blur(screen.getByLabelText("Fotos do local do reparo"));
    fireEvent.change(screen.getByLabelText("Fotos do local do reparo"), {
      target: { files: [arquivo] },
    });
    const botaoSalvar = await screen.findByRole("button", {
      name: "Salvar alterações",
    });

    fireEvent.click(botaoSalvar);
    expect(onAdicionar).toHaveBeenCalledWith(
      expect.objectContaining({ id: "mesmo-id", servico_especifico: "Vidraçaria" }),
    );
  });
  it("exibe erros de campos tocados e cancela sem modificar o serviço", async () => {
    const user = userEvent.setup();
    const onAdicionar = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <AdicionarServicoManutencaoModal
        aberto
        opcoes={[]}
        onAdicionar={onAdicionar}
        onOpenChange={onOpenChange}
      />,
    );
    const select = screen.getByRole("combobox", { name: "Qual o serviço?" });
    await user.tab();
    expect(select).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("option", { name: "Outros" })).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(select).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
      expect(select).toHaveFocus();
    });
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.blur(screen.getByLabelText("Qual local necessita do reparo?"));
    fireEvent.blur(screen.getByLabelText("Breve descrição do serviço"));
    expect(screen.getByRole("button", { name: "Adicionar serviço" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onAdicionar).not.toHaveBeenCalled();
  });

  it("rejeita imagem acima de 2 MB antes de executar a otimização", () => {
    render(
      <AdicionarServicoManutencaoModal
        aberto
        opcoes={opcoes}
        onAdicionar={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );

    const input = screen.getByLabelText("Fotos do local do reparo");

    const arquivo = new File([new Uint8Array(TAMANHO_MAXIMO_IMAGEM + 1)], "foto.jpg", {
      type: "image/jpeg",
    });

    fireEvent.change(input, {
      target: { files: [arquivo] },
    });

    expect(screen.getByRole("alert")).toHaveTextContent("A imagem deve ter no máximo 2 MB.");

    expect(
      screen.queryByRole("button", { name: "Remover arquivo foto.jpg" }),
    ).not.toBeInTheDocument();
  });

  it("deve exibir erro quando a soma dos arquivos ultrapassar o limite total", async () => {
    render(
      <AdicionarServicoManutencaoModal
        aberto
        opcoes={opcoes}
        onAdicionar={vi.fn()}
        onOpenChange={vi.fn()}
        tamanhoArquivosOutrosServicos={9 * 1024 * 1024}
      />,
    );

    const arquivo = new File([new Uint8Array(1.5 * 1024 * 1024)], "foto.jpg", {
      type: "image/jpeg",
    });

    fireEvent.change(screen.getByLabelText("Fotos do local do reparo"), {
      target: { files: [arquivo] },
    });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        MENSAGEM_LIMITE_TOTAL_ARQUIVOS,
      );
    });

    expect(screen.getByRole("button", { name: "Adicionar serviço" })).toBeDisabled();
  });
});
