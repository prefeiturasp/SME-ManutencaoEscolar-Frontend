import type {
  EditarSolicitacaoDreParams,
  EditarSolicitacaoManutencaoParams,
} from "../types/solicitacaoManutencao.types";
import { prepararServicosEdicao } from "./prepararServicosEdicao";

export function montarSolicitacaoEdicaoFormData(
  dados:
    | Omit<EditarSolicitacaoManutencaoParams, "uuid" | "enviar">
    | Omit<EditarSolicitacaoDreParams, "uuid" | "enviar">,
) {
  const payload = new FormData();
  if (dados.unidade_educacional) payload.append("unidade_educacional", dados.unidade_educacional);
  if ("diretoria_regional" in dados && dados.diretoria_regional)
    payload.append("diretoria_regional", dados.diretoria_regional);
  if (dados.servidor_responsavel_ue)
    payload.append("servidor_responsavel_ue", dados.servidor_responsavel_ue);
  payload.append("tipo_atendimento", dados.tipo_atendimento);
  payload.append("informacoes_adicionais", dados.informacoes_adicionais ?? "");
  if ("devolutiva" in dados && dados.devolutiva !== undefined)
    payload.append("devolutiva", dados.devolutiva);
  prepararServicosEdicao(dados.servicos).forEach((servico, indice) => {
    const prefixo = `servicos[${indice}]`;
    if (servico.uuid) payload.append(`${prefixo}uuid`, servico.uuid);
    payload.append(`${prefixo}servico`, servico.servico === "outros" ? "" : servico.servico);
    payload.append(`${prefixo}servico_especifico`, servico.servico_especifico ?? "");
    payload.append(`${prefixo}local_reparo`, servico.local_reparo);
    payload.append(`${prefixo}descricao`, servico.descricao);
    servico.arquivos.forEach((anexo, indiceArquivo) => {
      const prefixoArquivo = `${prefixo}arquivos[${indiceArquivo}]`;
      if ("uuid" in anexo) payload.append(`${prefixoArquivo}uuid`, anexo.uuid);
      else payload.append(`${prefixoArquivo}arquivo`, anexo.arquivo[0], anexo.arquivo[0].name);
    });
  });
  return payload;
}
