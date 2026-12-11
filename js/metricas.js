/**
 * Funções puras de cálculo de métricas para projetos e certificados (RN08, RN09).
 * Sem acesso ao DOM e sem mutação das entradas; reutilizado pelo runtime e pelo build HTML.
 */

import { PROJETOS } from '../dados/projetos.js';
import { CERTIFICADOS } from '../dados/certificados.js';
import { normalizar } from './utils.js';

const LINGUAGENS_CONTADAS = new Set(['Python', 'Java', 'C', 'C++', 'JavaScript', 'TypeScript', 'SQL']);

/**
 * Indica se um projeto foi desenvolvido em equipe, considerando o campo explícito
 * `emEquipe` ou `papel === 'colaborador'` (RN08).
 *
 * @param {{ emEquipe?: boolean, papel?: string } | null | undefined} projeto Objeto do projeto.
 * @returns {boolean} `true` quando o projeto foi realizado em equipe.
 */
export function ehProjetoEmEquipe(projeto) {
  return Boolean(projeto && (projeto.emEquipe === true || projeto.papel === 'colaborador'));
}

/**
 * Extrai a lista de instituições emissoras de um certificado a partir de `emissores`
 * ou, como fallback, dividindo o texto `emissor` pelo separador `·` (RN09).
 *
 * @param {{ emissores?: string[], emissor?: string } | null | undefined} certificado Registro do certificado.
 * @returns {string[]} Lista ordenada de instituições não vazias.
 */
export function obterEmissoresCertificado(certificado) {
  if (!certificado || typeof certificado !== 'object') {
    return [];
  }

  if (Array.isArray(certificado.emissores)) {
    const listaExplicita = certificado.emissores
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
    if (listaExplicita.length > 0) {
      return listaExplicita;
    }
  }

  if (typeof certificado.emissor === 'string') {
    return certificado.emissor
      .split('·')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

/**
 * Retorna a lista de instituições emissoras distintas, preservando a primeira grafia
 * original e eliminando duplicatas por caixa, acentos ou espaços extras (RN09).
 *
 * @param {Array<{ emissores?: string[], emissor?: string }>} [certificados=CERTIFICADOS] Lista de certificados.
 * @returns {string[]} Instituições únicas na ordem da primeira ocorrência.
 */
export function obterEmissoresUnicos(certificados = CERTIFICADOS) {
  if (!Array.isArray(certificados)) {
    return [];
  }

  const mapaUnicos = new Map();
  for (const certificado of certificados) {
    for (const instituicao of obterEmissoresCertificado(certificado)) {
      const chave = normalizar(instituicao).replace(/\s+/g, ' ').trim();
      if (chave && !mapaUnicos.has(chave)) {
        mapaUnicos.set(chave, instituicao);
      }
    }
  }

  return [...mapaUnicos.values()];
}

/**
 * Calcula os indicadores agregados dos projetos publicados (RN08).
 *
 * @param {Array<{ categoria?: string, papel?: string, emEquipe?: boolean, tags?: string[], demos?: unknown[] }>} [projetos=PROJETOS] Catálogo de projetos.
 * @returns {{ total: number, equipe: number, linguagens: number, sistemas: number, comDemo: number }} Métricas de projetos.
 */
export function calcularMetricasProjetos(projetos = PROJETOS) {
  const lista = Array.isArray(projetos) ? projetos : [];
  const linguagensUsadas = new Set();
  let equipe = 0;
  let sistemas = 0;
  let comDemo = 0;

  for (const projeto of lista) {
    if (ehProjetoEmEquipe(projeto)) {
      equipe += 1;
    }
    if (projeto?.categoria === 'sistemas') {
      sistemas += 1;
    }
    if (Array.isArray(projeto?.demos) && projeto.demos.length > 0) {
      comDemo += 1;
    }
    if (Array.isArray(projeto?.tags)) {
      for (const tag of projeto.tags) {
        if (LINGUAGENS_CONTADAS.has(tag)) {
          linguagensUsadas.add(tag);
        }
      }
    }
  }

  return {
    total: lista.length,
    equipe,
    linguagens: linguagensUsadas.size,
    sistemas,
    comDemo,
  };
}

/**
 * Calcula os indicadores agregados de certificados, somando cursos de trilhas sem
 * duplicar carga horária e contando cada instituição co-realizadora uma única vez (RN09).
 *
 * @param {Array<{ emissor?: string, emissores?: string[], horas?: number, cursos?: unknown[] }>} [certificados=CERTIFICADOS] Lista de certificados.
 * @returns {{ registros: number, certificados: number, horas: number, horasInteiras: number, emissores: number }} Métricas de certificados.
 */
export function calcularMetricasCertificados(certificados = CERTIFICADOS) {
  const lista = Array.isArray(certificados) ? certificados : [];
  let totalCertificados = 0;
  let horas = 0;

  for (const certificado of lista) {
    const cursosNaTrilha = Array.isArray(certificado?.cursos) ? certificado.cursos.length : 0;
    totalCertificados += 1 + cursosNaTrilha;

    if (typeof certificado?.horas === 'number' && Number.isFinite(certificado.horas) && certificado.horas > 0) {
      horas += certificado.horas;
    }
  }

  return {
    registros: lista.length,
    certificados: totalCertificados,
    horas,
    horasInteiras: Math.floor(horas),
    emissores: obterEmissoresUnicos(lista).length,
  };
}

/**
 * Calcula o resumo unificado de todas as métricas do portfólio para uso em runtime
 * e na injeção estática de contadores em tempo de build (RN08, RN09).
 *
 * @param {{ projetos?: typeof PROJETOS, certificados?: typeof CERTIFICADOS }} [opcoes={}] Coleções opcionais para sobrescrever os catálogos padrão.
 * @returns {{ projetos: ReturnType<typeof calcularMetricasProjetos>, certificados: ReturnType<typeof calcularMetricasCertificados>, numeros: { total: number, equipe: number, linguagens: number, sistemas: number, comDemo: number, registros: number, certificados: number, horas: number, horasExatas: number, emissores: number } }} Métricas completas e mapa plano de contadores.
 */
export function calcularTodasMetricas({ projetos = PROJETOS, certificados = CERTIFICADOS } = {}) {
  const metricasProjetos = calcularMetricasProjetos(projetos);
  const metricasCertificados = calcularMetricasCertificados(certificados);

  return {
    projetos: metricasProjetos,
    certificados: metricasCertificados,
    numeros: {
      total: metricasProjetos.total,
      equipe: metricasProjetos.equipe,
      linguagens: metricasProjetos.linguagens,
      sistemas: metricasProjetos.sistemas,
      comDemo: metricasProjetos.comDemo,
      registros: metricasCertificados.registros,
      certificados: metricasCertificados.certificados,
      horas: metricasCertificados.horasInteiras,
      horasExatas: metricasCertificados.horas,
      emissores: metricasCertificados.emissores,
    },
  };
}
