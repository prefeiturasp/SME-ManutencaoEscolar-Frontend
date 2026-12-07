import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DadosSolicitacaoManutencao } from "../components/form/compartilhados/DadosSolicitacaoManutencao";
import { InformacoesAdicionais } from "../components/form/compartilhados/InformacoesAdicionais";
import { InformacoesUE } from "../components/form/ue/InformacoesUE";

const consulta = vi.hoisted(() => ({
  data: undefined as { value: string; label: string }[] | undefined,
  isPending: false,
  isError: false,
  refetch: vi.fn(),
}));

it("preserva informações adicionais em somente leitura mesmo ao receber evento de alteração", () => {
  const onChange = vi.fn();
  render(<InformacoesAdicionais valor="Preservado" somenteLeitura onChange={onChange} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Alterado" } });
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole("textbox")).toHaveValue("Preservado");
});
beforeEach(() => {
  consulta.data = [
    { value: "comum", label: "Comum" },
    { value: "urgente", label: "Urgente" },
  ];
  consulta.isPending = false;
  consulta.isError = false;
  consulta.refetch.mockClear();
});

describe("campos da solicitação", () => {
  it("informa seleção de atendimento e término da interação", async () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    render(
      <DadosSolicitacaoManutencao exibirServidorResponsavel={false}
        valor=""
        onChange={onChange}
        onBlur={onBlur}
        erro="Obrigatório"
      />,
    );
    const select = screen.getByRole("combobox", { name: "Tipo de atendimento" });
    fireEvent.keyDown(select, { key: "ArrowDown" });
    const comum = await screen.findByRole("option", { name: "Comum" });
    expect(onBlur).not.toHaveBeenCalled();
    fireEvent.click(comum);
    fireEvent.keyDown(select, { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("option", { name: "Urgente" }));
    fireEvent.blur(select);
    expect(onChange.mock.calls).toEqual([["comum"], ["urgente"]]);
    expect(onBlur).toHaveBeenCalled();
    expect(screen.getByText("Obrigatório")).toBeInTheDocument();
    expect(select).toHaveAttribute("aria-invalid", "true");
    const ids = select.getAttribute("aria-describedby")!.split(" ");
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual([
      "Selecione o tipo de atendimento da sua solicitação.",
      "Obrigatório",
    ]);
  });
  it("permite usar os campos sem callbacks opcionais", async () => {
    render(
      <>
        <DadosSolicitacaoManutencao exibirServidorResponsavel={false} />
        <InformacoesAdicionais />
      </>,
    );
    const select = screen.getByRole("combobox", { name: "Tipo de atendimento" });
    fireEvent.keyDown(select, { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("option", { name: "Comum" }));
    fireEvent.blur(select);
    expect(select).toHaveAttribute("aria-invalid", "false");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Texto" } });
  });
  it("notifica alterações das informações adicionais", () => {
    const onChange = vi.fn();
    render(<InformacoesAdicionais valor="Inicial" onChange={onChange} className="custom" />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Detalhe" } });
    expect(onChange).toHaveBeenCalledWith("Detalhe");
  });
  it("exibe dados da UE sem espaços extras e usa fallback quando ausentes", () => {
    render(
      <InformacoesUE
        unidade={{
          id: 1,
          uuid: "ue1",
          codigo_eol: " 000086 ",
          nome: "Escola",
          tipo_escola: { sigla: "EMEI" },
          dados: { municipio: " " },
        }}
        className="custom"
      />,
    );
    expect(screen.getByText("000086")).toBeInTheDocument();
    expect(screen.getByText("EMEI")).toBeInTheDocument();
    expect(screen.getAllByText("Não informado")).toHaveLength(9);
    expect(screen.getByRole("region", { name: "Informações da UE" })).toHaveClass("custom");
  });
  it("exibe os nomes do login quando a unidade é informada como texto", () => {
    render(<InformacoesUE unidade="Escola do login" diretoriaRegional="DRE do login" />);
    expect(screen.getByText("Escola do login")).toBeInTheDocument();
    expect(screen.getByText("DRE do login")).toBeInTheDocument();
  });
});

vi.mock("../hooks/useOpcoesSolicitacaoManutencao", () => ({
  useOpcoesSolicitacaoManutencao: () => consulta,
}));

it("bloqueia o atendimento durante o carregamento sem mostrar erro de lista vazia", () => {
  consulta.data = undefined;
  consulta.isPending = true;
  render(<DadosSolicitacaoManutencao exibirServidorResponsavel={false} />);
  expect(screen.getByRole("combobox")).toBeDisabled();
  expect(screen.getByText("Carregando...")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.queryByText(/Nenhum tipo/)).not.toBeInTheDocument();
});

it("informa a falha e permite tentar carregar os atendimentos novamente", () => {
  consulta.data = undefined;
  consulta.isError = true;
  render(<DadosSolicitacaoManutencao exibirServidorResponsavel={false} />);
  expect(screen.getByRole("combobox")).toBeDisabled();
  expect(screen.getByText(/carregar os tipos de atendimento/)).toHaveAttribute("role", "alert");
  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(consulta.refetch).toHaveBeenCalledExactlyOnceWith();
  expect(screen.queryByText(/Nenhum tipo/)).not.toBeInTheDocument();
});

it("informa quando o backend retorna uma lista vazia de atendimentos", () => {
  consulta.data = [];
  render(<DadosSolicitacaoManutencao exibirServidorResponsavel={false} />);
  expect(screen.getByRole("combobox")).toBeDisabled();
  expect(screen.getByText(/Nenhum tipo de atendimento/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Tentar novamente" })).not.toBeInTheDocument();
});
