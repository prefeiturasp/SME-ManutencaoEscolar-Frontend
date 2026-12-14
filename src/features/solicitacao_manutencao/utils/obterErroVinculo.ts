export function obterErroVinculo(
  temUnidade: boolean,
  idDre: string | number | undefined,
  idDreUnidade: number | undefined,
) {
  if (!temUnidade) return undefined;
  if (
    idDre == null ||
    idDreUnidade == null ||
    String(idDre).trim() === "" ||
    String(idDreUnidade).trim() === ""
  ) {
    return "Não foi possível verificar o vínculo da unidade com a sua DRE.";
  }
  if (String(idDre) !== String(idDreUnidade)) {
    return "Esta unidade educacional não está vinculada à sua DRE.";
  }
  return undefined;
}
