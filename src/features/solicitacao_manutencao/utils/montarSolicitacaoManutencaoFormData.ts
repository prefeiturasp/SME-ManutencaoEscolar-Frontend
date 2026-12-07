import type {
  CriarSolicitacaoDreParams,
  CriarSolicitacaoManutencaoParams,
} from "../types/solicitacaoManutencao.types";

export function montarSolicitacaoManutencaoFormData(
  dados:
    Omit<CriarSolicitacaoManutencaoParams, "enviar"> | Omit<CriarSolicitacaoDreParams, "enviar">,
  permitirServidorResponsavel: boolean,
) {
  const payload = new FormData();
  if ("diretoria_regional" in dados) {
    payload.append("diretoria_regional", dados.diretoria_regional);
  } else {
    payload.append("unidade_educacional", dados.unidade_educacional);
  }
  payload.append("tipo_atendimento", dados.tipo_atendimento);
  payload.append("informacoes_adicionais", dados.informacoes_adicionais ?? "");
  if (permitirServidorResponsavel && !("diretoria_regional" in dados) && dados.servidor_responsavel_ue) {
    payload.append("servidor_responsavel_ue", dados.servidor_responsavel_ue);
  }
  dados.servicos.forEach((servico, indice) => {
    const prefixo = `servicos[${indice}]`;
    if (servico.servico === "outros") {
      payload.append(`${prefixo}servico_especifico`, servico.servico_especifico ?? "");
    } else {
      payload.append(`${prefixo}servico`, servico.servico);
    }
    payload.append(`${prefixo}local_reparo`, servico.local_reparo);
    payload.append(`${prefixo}descricao`, servico.descricao);
    servico.arquivos.forEach((arquivo, indiceArquivo) => {
      const anexo = arquivo.arquivo[0];
      payload.append(`${prefixo}arquivos[${indiceArquivo}]arquivo`, anexo, anexo.name);
    });
  });
  return payload;
}
