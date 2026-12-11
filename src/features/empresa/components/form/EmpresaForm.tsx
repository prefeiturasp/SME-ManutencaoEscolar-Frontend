"use client";

import { AlertaErro } from "@/components/shared/AlertaErro/AlertaErro";
import { ListaVazio } from "@/components/shared/ListaVazia/ListaVazia";
import { LoadingGlobal } from "@/components/shared/LoadingGlobal/LoadingGlobal";
import { Stepper } from "@/components/shared/Stepper/Stepper";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toastErro, toastSucesso } from "@/components/ui/toast-custom";
import {
  EMPRESA_ETAPAS,
  TIPOS_ENGENHEIRO_RESPONSAVEL_TECNICO,
} from "@/features/empresa/constants/empresa.constants";
import { useCreateEmpresa } from "@/features/empresa/hooks/useCreateEmpresa";
import { useEmpresa } from "@/features/empresa/hooks/useEmpresa";
import { useUpdateEmpresa } from "@/features/empresa/hooks/useUpdateEmpresa";
import {
  empresaSchema,
  type EmpresaSchema,
  type EmpresaSchemaOutput,
} from "@/features/empresa/schemas/empresa.schema";
import { excedeLimiteTotalAnexosResponsaveis } from "@/features/empresa/schemas/arquivoResponsavelTecnico.schema";
import { RESPONSAVEL_TECNICO_VAZIO } from "@/features/empresa/schemas/responsavelTecnico.schema";
import type { EmpresaFormValues } from "@/features/empresa/types/empresa.types";
import type { ResponsavelTecnicoFormValues } from "@/features/empresa/types/responsavelTecnico.types";
import { obterMensagemErro } from "@/utils/erro";
import { formatarDataHora, maskCnpj } from "@/utils/formatadores";
import { zodResolver } from "@hookform/resolvers/zod";
import { RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { EmpresaExclusao } from "./EmpresaExclusao";
import { InformacoesGeraisStep } from "./InformacoesGeraisStep";
import { ResponsavelTecnicoStep } from "./ResponsavelTecnicoStep";

const REQUIRED_FIELDS: (keyof EmpresaSchema)[] = [
  "nome",
  "cnpj",
  "razao_social",
  "status",
  "cep",
  "logradouro",
  "numero",
  "cidade",
  "estado",
];

const RESPONSAVEL_TECNICO_REQUIRED_FIELDS = ["tipo", "nome", "telefone", "email"] as const;

const STEP_FIELDS: (keyof EmpresaSchema)[][] = [
  ["link_rastreio", "complemento", "logo", ...REQUIRED_FIELDS],
  ["responsaveis_tecnicos"],
];

const DEFAULT_VALUES: EmpresaSchema = {
  ...Object.fromEntries(REQUIRED_FIELDS.map((campo) => [campo, ""])),
  status: undefined,
  link_rastreio: "",
  complemento: "",
  logo: null,
  responsaveis_tecnicos: [RESPONSAVEL_TECNICO_VAZIO],
} as EmpresaSchema;

export function EmpresaForm({ uuid }: { readonly uuid?: string }) {
  const router = useRouter();
  const [etapa, setEtapa] = useState(0);
  const ultimaEtapa = etapa === STEP_FIELDS.length - 1;
  const modoEdicao = Boolean(uuid);
  const uuidSeguro = uuid ?? "";

  const { data: empresa, isLoading: carregandoEmpresa, isError } = useEmpresa(uuidSeguro);
  const criarEmpresa = useCreateEmpresa();
  const atualizarEmpresa = useUpdateEmpresa(uuidSeguro);
  const [alertaErro, setAlertaErro] = useState<{
    titulo: string;
    mensagem: string;
  } | null>(null);

  const ultimoResponsavelAlterado = empresa?.responsaveis_tecnicos?.length
    ? empresa.responsaveis_tecnicos.reduce(
        (maisRecente, atual) =>
          new Date(atual.atualizado_em).getTime() > new Date(maisRecente.atualizado_em).getTime()
            ? atual
            : maisRecente,
        empresa.responsaveis_tecnicos[0],
      )
    : null;

  const form = useForm<EmpresaSchema, unknown, EmpresaSchemaOutput>({
    resolver: zodResolver(empresaSchema),
    defaultValues: DEFAULT_VALUES,
    mode: "onBlur",
  });

  useEffect(() => {
    if (!modoEdicao || !empresa) return;

    form.reset({
      nome: empresa.nome,
      cnpj: empresa.cnpj,
      razao_social: empresa.razao_social,
      status: empresa.status ? "true" : "false",
      link_rastreio: empresa.link_rastreio ?? "",
      cep: empresa.cep,
      logradouro: empresa.logradouro,
      numero: empresa.numero,
      complemento: empresa.complemento ?? "",
      cidade: empresa.cidade,
      estado: empresa.estado,
      logo: empresa.logo_url ?? null,
      responsaveis_tecnicos:
        empresa.responsaveis_tecnicos.length > 0
          ? empresa.responsaveis_tecnicos.map((responsavel) => ({
              uuid: responsavel.uuid,
              tipo: responsavel.tipo,
              nome: responsavel.nome,
              telefone: responsavel.telefone,
              email: responsavel.email,
              numero_crea: responsavel.numero_crea ?? "",
              numero_art: responsavel.numero_art ?? "",
              anexos:
                responsavel.arquivos?.map((anexo) => ({
                  uuid: anexo.uuid,
                  nome: anexo.nome,
                  arquivo_url: anexo.arquivo_url,
                  anexado_por: anexo.anexado_por,
                  anexado_em: anexo.anexado_em,
                  tamanho_bytes: anexo.tamanho_bytes,
                })) ?? [],
            }))
          : [RESPONSAVEL_TECNICO_VAZIO],
    });
  }, [empresa, modoEdicao, form]);

  const valoresEmpresa = useWatch({
    control: form.control,
    name: REQUIRED_FIELDS,
  });
  const faltouCampoEmpresa = valoresEmpresa.some((valor: unknown) => {
    if (typeof valor === "string") return valor.trim() === "";
    return valor == null;
  });

  const responsaveisTecnicos =
    useWatch({ control: form.control, name: "responsaveis_tecnicos" }) ?? [];
  const faltouCampoResponsavelTecnico =
    responsaveisTecnicos.length === 0 ||
    responsaveisTecnicos.some((responsavel) => {
      const ehEngenheiro = TIPOS_ENGENHEIRO_RESPONSAVEL_TECNICO.includes(
        responsavel?.tipo as (typeof TIPOS_ENGENHEIRO_RESPONSAVEL_TECNICO)[number],
      );

      const camposObrigatorios: readonly (keyof ResponsavelTecnicoFormValues)[] = ehEngenheiro
        ? [...RESPONSAVEL_TECNICO_REQUIRED_FIELDS, "numero_crea", "numero_art"]
        : RESPONSAVEL_TECNICO_REQUIRED_FIELDS;

      const faltouCampoObrigatorio = camposObrigatorios.some((campo) => {
        const valor = responsavel?.[campo];
        return typeof valor !== "string" || valor.trim() === "";
      });

      if (faltouCampoObrigatorio) return true;

      if (!ehEngenheiro) return false;

      return !responsavel.anexos?.length;
    });

  const excedeuLimiteTotalAnexos = excedeLimiteTotalAnexosResponsaveis(responsaveisTecnicos);
  const salvando = modoEdicao ? atualizarEmpresa.isPending : criarEmpresa.isPending;
  const exibirFormulario = !carregandoEmpresa && !isError && (!modoEdicao || Boolean(empresa));

  const botaoDesabilitado =
    carregandoEmpresa ||
    salvando ||
    faltouCampoEmpresa ||
    (ultimaEtapa && (faltouCampoResponsavelTecnico || excedeuLimiteTotalAnexos));

  async function salvar() {
    const valido = await form.trigger();
    if (!valido) return;

    const dados = empresaSchema.parse(form.getValues());
    const payload: EmpresaFormValues = dados;
    const mutation = modoEdicao ? atualizarEmpresa : criarEmpresa;

    const mensagemErroPadrao = modoEdicao
      ? "Não conseguimos salvar as alterações. Por favor, tente novamente."
      : "Não conseguimos cadastrar a empresa. Por favor, tente novamente.";
    mutation.mutate(payload, {
      onSuccess: (resultado) => {
        if (!resultado.success) {
          const erroFormatado = obterMensagemErro(resultado, mensagemErroPadrao);

          if (erroFormatado.status === 400) {
            setAlertaErro({
              titulo: erroFormatado.titulo,
              mensagem: erroFormatado.descricao,
            });
            return;
          }

          toastErro({
            titulo: erroFormatado.titulo,
            descricao: erroFormatado.descricao,
          });
          return;
        }

        toastSucesso({
          titulo: "Sucesso",
          descricao: modoEdicao
            ? `Alteração de empresa com CNPJ ${maskCnpj(dados.cnpj)} realizada com sucesso.`
            : `A empresa com CNPJ ${maskCnpj(dados.cnpj)} foi cadastrada.`,
        });
        router.replace("/empresas");
      },
      onError: (error_: unknown) => {
        const mensagemErro = obterMensagemErro(error_, mensagemErroPadrao);

        if (mensagemErro.status === 400) {
          setAlertaErro({
            titulo: mensagemErro.titulo,
            mensagem: mensagemErro.descricao,
          });
          return;
        }

        toastErro({
          titulo: mensagemErro.titulo,
          descricao: mensagemErro.descricao,
        });

        console.error(
          modoEdicao
            ? "Erro inesperado ao atualizar empresa:"
            : "Erro inesperado ao cadastrar empresa:",
          mensagemErro.descricao,
        );
      },
    });
  }

  async function handleNext() {
    if (ultimaEtapa) {
      await salvar();
      return;
    }

    const valido = await form.trigger(STEP_FIELDS[etapa]);
    if (!valido) return;
    setEtapa((atual) => atual + 1);
  }

  function handlePrevious() {
    if (etapa === 0) {
      router.push("/empresas");
      return;
    }
    setEtapa((atual) => atual - 1);
  }

  let textoBotaoPrincipal = "Próximo";
  if (ultimaEtapa) {
    textoBotaoPrincipal = modoEdicao ? "Salvar alterações" : "Cadastrar empresa";
  }

  return (
    <>
      {modoEdicao && (isError || !empresa) && !carregandoEmpresa && (
        <div className="flex min-h-[70vh] items-center justify-center">
          <ListaVazio
            titulo="Esta informação não está mais disponível!"
            descricao={
              "Este item não existe ou foi excluído por outro usuário e não pode mais ser editado.\nAtualize a página para exibir as informações mais recentes."
            }
            textoBotao="Atualizar página"
            href="/empresas"
            primary
            icone={RotateCw}
          />
        </div>
      )}
      {modoEdicao && carregandoEmpresa && <LoadingGlobal exibir />}
      {exibirFormulario && (
        <FormProvider {...form}>
          <div className="mx-auto w-full">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-semibold">
                {modoEdicao ? "Edição de empresa" : "Cadastro de empresa"}
              </h1>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => router.push("/empresas")}>
                  Cancelar
                </Button>
                {modoEdicao && <EmpresaExclusao uuid={uuidSeguro} cnpj={empresa?.cnpj ?? ""} />}
                <Button
                  variant={etapa === 0 ? "blocked" : "outline"}
                  onClick={handlePrevious}
                  disabled={etapa === 0}
                >
                  Anterior
                </Button>
                <Button
                  variant={botaoDesabilitado ? "blocked" : "default"}
                  onClick={handleNext}
                  disabled={botaoDesabilitado}
                >
                  {textoBotaoPrincipal}
                </Button>
              </div>
            </div>

            <Stepper
              steps={EMPRESA_ETAPAS}
              currentStep={etapa}
              camposPreenchidos={[!faltouCampoEmpresa, !faltouCampoResponsavelTecnico]}
              modoEdicao={modoEdicao}
            />

            {etapa === 0 && (
              <Card className="p-6">
                <CardContent className="p-0">
                  <InformacoesGeraisStep />

                  {modoEdicao && empresa && (
                    <div className="mt-8 flex flex-col items-start font-bold text-gray text-[12px]">
                      <p>
                        Inserido por {empresa.criado_por ?? "Não informado"} em{" "}
                        {formatarDataHora(empresa.criado_em)}
                      </p>
                      <p>
                        Alterado por {empresa.atualizado_por ?? "Não informado"} em{" "}
                        {formatarDataHora(empresa.atualizado_em)}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
            {etapa === 1 && (
              <ResponsavelTecnicoStep
                modoEdicao={modoEdicao}
                ultimoAlterado={ultimoResponsavelAlterado}
              />
            )}
          </div>
        </FormProvider>
      )}
      <AlertaErro
        aberto={alertaErro !== null}
        titulo={alertaErro?.titulo ?? ""}
        mensagem={alertaErro?.mensagem ?? ""}
        onOpenChange={(aberto) => {
          if (!aberto) {
            setAlertaErro(null);
          }
        }}
      />
    </>
  );
}
