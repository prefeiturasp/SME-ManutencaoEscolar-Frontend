import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type PropsExcluirEntidadeModal = {
  titulo: string;
  textoBotao: string;
  mensagemSucesso: string;
  mensagemErro: string;
  rotaRetorno: string;
  loading: boolean;
  onExcluir: () => Promise<unknown>;
  onErro: (erro: unknown) => boolean;
};

type PropsAlertaErro = {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  width?: number;
  onOpenChange: (aberto: boolean) => void;
};

const {
  mutateAsyncMock,
  useExcluirServicoMock,
  excluirEntidadeModalMock,
  alertaErroMock,
} = vi.hoisted(() => ({
  mutateAsyncMock: vi.fn(),
  useExcluirServicoMock: vi.fn(),
  excluirEntidadeModalMock: vi.fn((_props: PropsExcluirEntidadeModal) => {
    void _props;
    return null;
  }),
  alertaErroMock: vi.fn((_props: PropsAlertaErro) => {
    void _props;
    return null;
  }),
}));

vi.mock("@/features/servico/hooks/useDeleteServico", () => ({
  useExcluirServico: useExcluirServicoMock,
}));

vi.mock("@/utils/ExcluirEntidadeModal", () => ({
  ExcluirEntidadeModal: excluirEntidadeModalMock,
}));

vi.mock("@/components/shared/AlertaErro/AlertaErro", () => ({
  AlertaErro: alertaErroMock,
}));

import { ExcluirServicoModal } from "@/features/servico/components/Servico/ExcluirServicoModal";

const UUID = "servico-123";

const ERRO_VINCULO = {
  success: false,
  status: 400,
  title: "Não é possível excluir o serviço",
  message:
    "Este serviço não pode ser excluído, pois possui vínculo com uma ordem de serviço.",
};

function obterPropsModal(): PropsExcluirEntidadeModal {
  return excluirEntidadeModalMock.mock.calls.at(-1)?.[0] as PropsExcluirEntidadeModal;
}

function obterPropsAlerta(): PropsAlertaErro {
  return alertaErroMock.mock.calls.at(-1)?.[0] as PropsAlertaErro;
}

describe("ExcluirServicoModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    useExcluirServicoMock.mockReturnValue({
      mutateAsync: mutateAsyncMock,
      isPending: false,
    });
  });

  it("deve buscar o hook de exclusão com o UUID do serviço", () => {
    render(<ExcluirServicoModal uuid={UUID} />);

    expect(useExcluirServicoMock).toHaveBeenCalledWith(UUID);
  });

  it("deve configurar o modal de exclusão do serviço", () => {
    render(<ExcluirServicoModal uuid={UUID} />);

    expect(obterPropsModal()).toEqual({
      titulo: "Excluir serviço?",
      textoBotao: "Excluir serviço",
      mensagemSucesso: "O serviço foi excluído.",
      mensagemErro: "Não conseguimos excluir o serviço. Por favor, tente novamente.",
      rotaRetorno: "/servicos",
      loading: false,
      onExcluir: mutateAsyncMock,
      onErro: expect.any(Function),
    });
  });

  it("deve informar ao modal quando a exclusão estiver pendente", () => {
    useExcluirServicoMock.mockReturnValue({
      mutateAsync: mutateAsyncMock,
      isPending: true,
    });

    render(<ExcluirServicoModal uuid={UUID} />);

    expect(obterPropsModal().loading).toBe(true);
  });

  it("deve iniciar o alerta de vínculo fechado", () => {
    render(<ExcluirServicoModal uuid={UUID} />);

    expect(obterPropsAlerta()).toEqual({
      aberto: false,
      titulo: "Não é possível excluir o serviço",
      mensagem: "",
      width: 536,
      onOpenChange: expect.any(Function),
    });
  });

  it("deve abrir o alerta quando o serviço está vinculado a uma ordem de serviço", () => {
    render(<ExcluirServicoModal uuid={UUID} />);

    let tratado = false;

    act(() => {
      tratado = obterPropsModal().onErro(ERRO_VINCULO);
    });

    expect(tratado).toBe(true);
    expect(obterPropsAlerta()).toEqual({
      aberto: true,
      titulo: ERRO_VINCULO.title,
      mensagem: ERRO_VINCULO.message,
      width: 536,
      onOpenChange: expect.any(Function),
    });
  });

  it("deve usar o título padrão quando o erro não informa o título", () => {
    render(<ExcluirServicoModal uuid={UUID} />);

    act(() => {
      obterPropsModal().onErro({ status: 400, message: "Serviço vinculado." });
    });

    expect(obterPropsAlerta().titulo).toBe("Não é possível excluir o serviço");
    expect(obterPropsAlerta().mensagem).toBe("Serviço vinculado.");
  });

  it("não deve tratar erros diferentes de 400", () => {
    render(<ExcluirServicoModal uuid={UUID} />);

    let tratado = true;

    act(() => {
      tratado = obterPropsModal().onErro({ status: 500, message: "Erro" });
    });

    expect(tratado).toBe(false);
    expect(obterPropsAlerta().aberto).toBe(false);
  });

  it("deve manter o alerta aberto quando onOpenChange recebe true", () => {
    render(<ExcluirServicoModal uuid={UUID} />);

    act(() => {
      obterPropsModal().onErro(ERRO_VINCULO);
    });
    act(() => {
      obterPropsAlerta().onOpenChange(true);
    });

    expect(obterPropsAlerta().aberto).toBe(true);
    expect(obterPropsAlerta().mensagem).toBe(ERRO_VINCULO.message);
  });

  it("deve fechar e limpar o alerta", () => {
    render(<ExcluirServicoModal uuid={UUID} />);

    act(() => {
      obterPropsModal().onErro(ERRO_VINCULO);
    });
    act(() => {
      obterPropsAlerta().onOpenChange(false);
    });

    expect(obterPropsAlerta().aberto).toBe(false);
    expect(obterPropsAlerta().mensagem).toBe("");
  });
});
