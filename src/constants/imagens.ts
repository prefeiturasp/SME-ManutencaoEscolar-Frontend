import { TAMANHO_MAXIMO_ARQUIVO, TAMANHO_MAXIMO_TOTAL_ARQUIVOS } from "./constants";

/**
 * Tamanho máximo permitido para cada imagem: 2 MB.
 */
export const TAMANHO_MAXIMO_IMAGEM = TAMANHO_MAXIMO_ARQUIVO;

/**
 * Tamanho máximo acumulado permitido para um conjunto de imagens: 10 MB.
 */
export const TAMANHO_MAXIMO_TOTAL_IMAGENS = TAMANHO_MAXIMO_TOTAL_ARQUIVOS;
/**
 * Extensões de imagens aceitas no upload.
 */
export const EXTENSOES_IMAGEM_PERMITIDAS = ["jpg", "jpeg", "png", "webp"];

/**
 * Tipos MIME aceitos no upload de imagens.
 */
export const TIPOS_MIME_IMAGEM_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

/**
 * Formatos de imagem que precisam passar pela otimização com Sharp.
 * Imagens WebP já estão no formato de saída e não precisam ser convertidas.
 */
export const TIPOS_MIME_IMAGEM_OTIMIZAVEIS = ["image/jpeg", "image/png"];

/**
 * Formatos identificados pelo Sharp nos metadados das imagens.
 */
export const FORMATOS_IMAGEM_OTIMIZAVEIS = ["jpeg", "png"];

/**
 * Extensões aceitas pela rota de otimização.
 */
export const EXTENSOES_IMAGEM_OTIMIZAVEIS = ["jpg", "jpeg", "png"];
