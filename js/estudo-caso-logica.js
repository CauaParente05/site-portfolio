/**
 * Funções puras de estudo de caso e deep-link `?projeto=<slug>` (RN01, RN02, RN03, RN11).
 * Sem acesso a `window`, `document` nem `location`, permitindo execução direta em `node:test`.
 */

import { linkSeguro, slug } from './utils.js';

/**
 * Campos textuais obrigatórios em todo objeto `estudoDeCaso` (RN01).
 *
 * @type {readonly ['problema', 'meuPapel', 'arquitetura', 'desafios']}
 */
export const CAMPOS_ESTUDO_OBRIGATORIOS = Object.freeze([
  'problema',
  'meuPapel',
  'arquitetura',
  'desafios',
]);

function ehTextoPreenchido(valor) {
  return typeof valor === 'string' && valor.trim().length > 0;
}

function normalizarUrlHttps(url) {
  const urlSegura = linkSeguro(url, { apenasHttps: true });
  return urlSegura === '#' ? null : urlSegura;
}

/**
 * Obtém o slug canônico de um projeto priorizando `projeto.slug` e usando
 * `slug(projeto.titulo)` como fallback automático (RN02).
 *
 * @param {{ slug?: string, titulo?: string } | null | undefined} projeto Objeto do projeto.
 * @returns {string} Slug URL-safe normalizado ou `''` quando indisponível.
 */
export function obterSlugProjeto(projeto) {
  if (!projeto || typeof projeto !== 'object') {
    return '';
  }
  return slug(projeto.slug) || slug(projeto.titulo);
}

/**
 * Localiza o primeiro projeto cujo slug explícito ou slug do título corresponda
 * ao identificador buscado após normalização (RN02).
 *
 * @param {Array<{ slug?: string, titulo?: string }> | unknown} projetos Catálogo de projetos.
 * @param {unknown} slugBusca Slug ou título a procurar.
 * @returns {object | null} Projeto correspondente ou `null` se não encontrado.
 */
export function buscarProjetoPorSlug(projetos, slugBusca) {
  const alvo = slug(slugBusca);
  if (!alvo || !Array.isArray(projetos)) {
    return null;
  }

  for (const projeto of projetos) {
    if (!projeto || typeof projeto !== 'object') {
      continue;
    }
    if (obterSlugProjeto(projeto) === alvo || slug(projeto.titulo) === alvo) {
      return projeto;
    }
  }

  return null;
}

/**
 * Valida a estrutura e o preenchimento dos campos obrigatórios e opcionais
 * de um objeto `estudoDeCaso` (RN01).
 *
 * @param {unknown} estudo Objeto `estudoDeCaso` a validar.
 * @returns {{ valido: boolean, erros: string[] }} Resultado da validação com lista de erros.
 */
export function validarEstudoDeCaso(estudo) {
  if (!estudo || typeof estudo !== 'object' || Array.isArray(estudo)) {
    return { valido: false, erros: ['Estudo de caso deve ser um objeto válido.'] };
  }

  const erros = [];
  for (const campo of CAMPOS_ESTUDO_OBRIGATORIOS) {
    if (!ehTextoPreenchido(estudo[campo])) {
      erros.push(`Campo obrigatório "${campo}" deve ser uma string não vazia.`);
    }
  }

  if (
    estudo.resultados !== undefined &&
    estudo.resultados !== null &&
    !ehTextoPreenchido(estudo.resultados)
  ) {
    erros.push('Campo opcional "resultados" deve ser uma string não vazia quando definido.');
  }

  return { valido: erros.length === 0, erros };
}

/**
 * Busca um projeto pelo slug retornando-o apenas quando possuir `estudoDeCaso`
 * completo e válido; aplica fallback silencioso retornando `null` caso contrário (RN01, RN02).
 *
 * @param {Array<{ slug?: string, titulo?: string, estudoDeCaso?: unknown }> | unknown} projetos Catálogo de projetos.
 * @param {unknown} slugBusca Slug ou título recebido via deep-link ou interface.
 * @returns {object | null} Projeto com estudo de caso válido ou `null`.
 */
export function buscarEstudoDeCasoPorSlug(projetos, slugBusca) {
  const projeto = buscarProjetoPorSlug(projetos, slugBusca);
  if (!projeto) {
    return null;
  }
  return validarEstudoDeCaso(projeto.estudoDeCaso).valido ? projeto : null;
}

/**
 * Valida a integridade dos estudos de caso do catálogo conforme RN01: todo projeto
 * com `destaque: true` deve possuir `estudoDeCaso` completo, e qualquer outro projeto
 * com `estudoDeCaso` definido também precisa respeitar o schema.
 *
 * @param {Array<{ titulo?: string, destaque?: boolean, estudoDeCaso?: unknown }> | unknown} projetos Catálogo de projetos.
 * @returns {{ valido: boolean, erros: string[] }} Resultado consolidado com mensagens citando projeto e campos.
 */
export function validarEstudosDeCasoObrigatorios(projetos) {
  if (!Array.isArray(projetos)) {
    return { valido: false, erros: ['Lista de projetos deve ser um array.'] };
  }

  const erros = [];
  for (const projeto of projetos) {
    const titulo = ehTextoPreenchido(projeto?.titulo) ? projeto.titulo.trim() : '(sem título)';
    const ehDestaque = projeto?.destaque === true;
    const possuiEstudo = projeto?.estudoDeCaso !== undefined && projeto?.estudoDeCaso !== null;

    if (!ehDestaque && !possuiEstudo) {
      continue;
    }

    const validacao = validarEstudoDeCaso(projeto?.estudoDeCaso);
    if (!validacao.valido) {
      const prefixo = ehDestaque ? `Projeto em destaque "${titulo}"` : `Projeto "${titulo}"`;
      for (const detalhe of validacao.erros) {
        erros.push(`${prefixo}: ${detalhe}`);
      }
    }
  }

  return { valido: erros.length === 0, erros };
}

/**
 * Atualiza ou remove o parâmetro `projeto` na query string preservando todos os
 * demais filtros coexistentes (RN02).
 *
 * @param {unknown} searchAtual Query string atual (com ou sem `?` inicial).
 * @param {unknown} slugProjeto Slug do projeto a definir ou valor vazio para remover.
 * @returns {string} Query string resultante iniciando com `?` ou `''` quando vazia.
 */
export function atualizarParametroProjeto(searchAtual, slugProjeto) {
  const parametros = new URLSearchParams(typeof searchAtual === 'string' ? searchAtual : '');
  const slugNormalizado = slug(slugProjeto);

  if (slugNormalizado) {
    parametros.set('projeto', slugNormalizado);
  } else {
    parametros.delete('projeto');
  }

  const texto = parametros.toString();
  return texto ? `?${texto}` : '';
}

/**
 * Constrói a query string de filtros ativos do portfólio preservando o parâmetro
 * `projeto` presente na URL atual (RN02).
 *
 * @param {{ q?: string, categoria?: string, papel?: string, ordem?: string, demo?: boolean } | null | undefined} filtros Estado atual dos filtros.
 * @param {unknown} searchAtual Query string atual para preservação de `projeto`.
 * @returns {string} Query string resultante iniciando com `?` ou `''` quando vazia.
 */
export function mesclarFiltrosPreservandoProjeto(filtros, searchAtual) {
  const parametros = new URLSearchParams();
  const estado = filtros && typeof filtros === 'object' ? filtros : {};

  if (ehTextoPreenchido(estado.q)) {
    parametros.set('q', estado.q.trim());
  }
  if (ehTextoPreenchido(estado.categoria) && estado.categoria.trim() !== 'todas') {
    parametros.set('categoria', estado.categoria.trim());
  }
  if (ehTextoPreenchido(estado.papel) && estado.papel.trim() !== 'todos') {
    parametros.set('papel', estado.papel.trim());
  }
  if (estado.ordem === 'az') {
    parametros.set('ordem', 'az');
  }
  if (estado.demo === true) {
    parametros.set('demo', '1');
  }

  const parametrosAtuais = new URLSearchParams(typeof searchAtual === 'string' ? searchAtual : '');
  const projetoAtual = slug(parametrosAtuais.get('projeto'));
  if (projetoAtual) {
    parametros.set('projeto', projetoAtual);
  }

  const texto = parametros.toString();
  return texto ? `?${texto}` : '';
}

/**
 * Monta a URL canônica absoluta `portfolio.html?projeto=<slug>` a partir da URL
 * base informada, sem herdar filtros ou fragmentos da página atual (RN02).
 *
 * @param {unknown} slugProjeto Slug ou título do projeto.
 * @param {unknown} baseHref URL absoluta de referência (ex.: `window.location.href`).
 * @returns {string | null} URL canônica absoluta ou `null` quando o slug ou a base forem inválidos.
 */
export function montarUrlCanonicaEstudoCaso(slugProjeto, baseHref) {
  const slugNormalizado = slug(slugProjeto);
  if (!slugNormalizado || !ehTextoPreenchido(baseHref)) {
    return null;
  }

  try {
    const destino = new URL('portfolio.html', baseHref);
    if (destino.protocol !== 'https:' && destino.protocol !== 'http:') {
      return null;
    }
    destino.searchParams.set('projeto', slugNormalizado);
    return destino.href;
  } catch {
    // Base inválida para o parser WHATWG retorna null como fallback seguro.
    return null;
  }
}

/**
 * Resolve as ações disponíveis de demonstração e código-fonte para o estudo de caso,
 * omitindo sempre o link de repositório quando `privado: true` (RN03) e sanitizando
 * todas as URLs externas com protocolo `https:` obrigatório (RN11).
 *
 * @param {{ demos?: object[], demo?: string, repo?: string, repoTexto?: string, privado?: boolean } | null | undefined} projeto Objeto do projeto.
 * @returns {{ temDemo: boolean, demoPrincipal: object | null, demoExternaUrl: string | null, codigoUrl: string | null, codigoTexto: string, ehPrivado: boolean }} Ações sanitizadas prontas para renderização.
 */
export function obterAcoesEstudoCaso(projeto) {
  if (!projeto || typeof projeto !== 'object') {
    return {
      temDemo: false,
      demoPrincipal: null,
      demoExternaUrl: null,
      codigoUrl: null,
      codigoTexto: 'Código',
      ehPrivado: false,
    };
  }

  const primeiraDemo = Array.isArray(projeto.demos) ? projeto.demos[0] : null;
  const demoPrincipal =
    primeiraDemo && typeof primeiraDemo === 'object' ? primeiraDemo : null;
  const demoExternaUrl = normalizarUrlHttps(projeto.demo);
  const ehPrivado = projeto.privado === true;
  const codigoUrl = ehPrivado ? null : normalizarUrlHttps(projeto.repo);
  const codigoTexto = ehPrivado
    ? 'Código privado'
    : ehTextoPreenchido(projeto.repoTexto)
      ? projeto.repoTexto.trim()
      : 'Código';

  return {
    temDemo: Boolean(demoPrincipal || demoExternaUrl),
    demoPrincipal,
    demoExternaUrl,
    codigoUrl,
    codigoTexto,
    ehPrivado,
  };
}
