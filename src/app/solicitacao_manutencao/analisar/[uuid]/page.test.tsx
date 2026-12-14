import { expect, it } from "vitest";
import Page from "./page";
import { AnalisarSolicitacaoPorPerfil } from "@/features/solicitacao_manutencao/components/form/compartilhados/AnalisarSolicitacaoPorPerfil";

it("encaminha o UUID da rota para a página de análise", async () => {
  const resultado = await Page({ params: Promise.resolve({ uuid: "sol-123" }) });
  expect(resultado.type).toBe(AnalisarSolicitacaoPorPerfil);
  expect(resultado.props).toEqual({ uuid: "sol-123" });
});
