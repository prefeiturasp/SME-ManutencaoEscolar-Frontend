import { render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { useUsuarioStore } from "@/stores/useUsuarioStore";
import type { LoginUser } from "@/features/login/types/login.types";
import { InformacoesDre } from "../components/form/dre/InformacoesDre";

afterEach(() => useUsuarioStore.setState({ usuario: null }));

it("exibe os dados da DRE e o endereço do usuário logado", () => {
  const usuario: LoginUser = {
    nome: "DRE ADMIN",
    codigoRfOuCpf: "123",
    cargo: "Diretor",
    funcionalidades: [],
    unidadeEducacional: null,
    diretoriaRegional: {
      id: 3,
      codigo: "108500",
      nome_curto: "DRE GUAIANASES",
      dados: {
        logradouro: "RUA AGAPITO MALUF",
        numero: "58",
        bairro: "VILA PRINCESA ISABEL",
        cep: "08410131",
        municipio: "SAO PAULO",
        uf: "SP",
      },
    },
  };
  useUsuarioStore.setState({ usuario });
  render(<InformacoesDre />);
  const informacoes = within(screen.getByRole("region", { name: "Informações da DRE" }));
  for (const valor of [
    "DRE GUAIANASES",
    "108500",
    "DRE ADMIN - 123",
    "RUA AGAPITO MALUF",
    "58",
    "VILA PRINCESA ISABEL",
    "08410131",
    "SAO PAULO",
    "SP",
  ]) {
    expect(informacoes.getByText(valor)).toBeInTheDocument();
  }
  for (const rotulo of ["Tipo de escola:", "Subprefeitura:", "Lote:"]) {
    expect(informacoes.getByText(rotulo).nextElementSibling).toHaveTextContent("-");
  }
});

it("informa quando o usuário não possui DRE vinculada", () => {
  useUsuarioStore.setState({ usuario: null });
  render(<InformacoesDre />);
  expect(screen.getByRole("alert")).toHaveTextContent("O usuário precisa ter uma DRE vinculada.");
});

it("exibe o nome do lote informado no login", () => {
  useUsuarioStore.setState({
    usuario: {
      nome: "DRE ADMIN",
      codigoRfOuCpf: "123",
      cargo: "Diretor",
      funcionalidades: [],
      unidadeEducacional: null,
      diretoriaRegional: { nome: "DRE", lote: { uuid: "lote-1", nome: "Teste criar" } },
    },
  });
  render(<InformacoesDre />);
  expect(screen.getByText("Lote:").nextElementSibling).toHaveTextContent("Teste criar");
});

it("mostra o nome quando o código do usuário não está disponível", () => {
  useUsuarioStore.setState({
    usuario: {
      nome: "Maria",
      codigoRfOuCpf: "",
      cargo: "",
      funcionalidades: [],
      unidadeEducacional: null,
      diretoriaRegional: { nome: "DRE" },
    },
  });
  render(<InformacoesDre />);
  expect(screen.getByText("Maria")).toBeInTheDocument();
});

it("mostra o nome da DRE quando o login a fornece como texto", () => {
  useUsuarioStore.setState({
    usuario: {
      nome: "Maria",
      codigoRfOuCpf: "123",
      cargo: "",
      funcionalidades: [],
      unidadeEducacional: null,
      diretoriaRegional: "DRE Centro",
    },
  });
  render(<InformacoesDre />);
  expect(screen.getByText("DRE Centro")).toBeInTheDocument();
});
