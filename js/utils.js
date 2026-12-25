/**
 * Utilitários puros compartilhados entre módulos de lógica e interface.
 * Não acessa `window`, `document` nem `location`, permitindo uso direto em Node (`node:test`).
 */

/**
 * Ordena o catálogo e a pré-carga pela mesma data, com desempate por título.
 *
 * @param {{data: string, titulo: string}} a Primeiro projeto.
 * @param {{data: string, titulo: string}} b Segundo projeto.
 * @returns {number} Negativo quando o primeiro projeto precede o segundo.
 */
export function compararProjetosRecentes(a, b) {
  return b.data.localeCompare(a.data) || a.titulo.localeCompare(b.titulo, 'pt-BR');
}

// Meses abreviados conforme ABNT NBR 6023: "maio" não recebe ponto.
const MESES_ABNT = [
  'jan.',
  'fev.',
  'mar.',
  'abr.',
  'maio',
  'jun.',
  'jul.',
  'ago.',
  'set.',
  'out.',
  'nov.',
  'dez.',
];

const BASE_URL_SINTETICA = 'https://origem.local/';
const ORIGEM_SINTETICA = 'https://origem.local';
const REGEX_ESQUEMA = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;
const REGEX_HTTPS_EXPLICITO = /^https:\/\//i;
const REGEX_PROTOCOL_RELATIVE = /^[\\/]{2}/;
const REGEX_DATA_AAAAMM = /^(\d{4})-(\d{2})$/;
const REGEX_DATA_AAAAMMDD = /^(\d{4})-(\d{2})-(\d{2})$/;
const REGEX_DIACRITICOS = /[\u0300-\u036f]/g;

/**
 * Define a próxima ação de movimento para o cabeçalho e a paleta (RF-03).
 *
 * @param {string} modo Preferência efetiva, completo ou reduzido.
 * @returns {{ titulo: string, icone: string }} Nome do comando e símbolo do sprite.
 */
export function acaoMovimento(modo) {
  return modo === 'reduzido'
    ? { titulo: 'Ativar todas as animações', icone: 'i-play' }
    : { titulo: 'Reduzir animações', icone: 'i-pausar' };
}

function contemCaractereControle(texto) {
  for (let indice = 0; indice < texto.length; indice += 1) {
    const codigo = texto.charCodeAt(indice);
    if (codigo <= 0x1f || codigo === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * Escapa caracteres especiais HTML (`&`, `<`, `>`, `"` e `'`) para entidades
 * numéricas `&#...;`, seguro tanto em texto quanto dentro de atributos (RN11).
 *
 * @param {unknown} texto Valor a escapar (`null` e `undefined` viram `''`).
 * @returns {string} Texto escapado pronto para inserção em markup HTML.
 */
export function escapar(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (caractere) => `&#${caractere.charCodeAt(0)};`);
}

/**
 * Valida e sanitiza uma URL para uso em `href` ou `src` usando base sintética
 * fixa (`https://origem.local/`), bloqueando protocolos perigosos e URLs
 * protocol-relative (RN11).
 *
 * @param {unknown} url Endereço a validar.
 * @param {{ apenasHttps?: boolean }} [opcoes={}] Opções de validação (`apenasHttps` restringe a `https://`).
 * @returns {string} URL limpa e escapada quando segura, ou `'#'` quando rejeitada.
 */
export function linkSeguro(url, opcoes = {}) {
  if (typeof url !== 'string') {
    return '#';
  }

  const urlLimpa = url.trim();
  if (!urlLimpa || contemCaractereControle(urlLimpa) || REGEX_PROTOCOL_RELATIVE.test(urlLimpa)) {
    return '#';
  }

  const { apenasHttps = false } = opcoes ?? {};
  const temEsquema = REGEX_ESQUEMA.test(urlLimpa);

  if (temEsquema) {
    if (!REGEX_HTTPS_EXPLICITO.test(urlLimpa)) {
      return '#';
    }
    try {
      const destino = new URL(urlLimpa);
      return destino.protocol === 'https:' ? escapar(urlLimpa) : '#';
    } catch {
      // URL malformada após o esquema https:// retorna fallback seguro.
      return '#';
    }
  }

  if (apenasHttps) {
    return '#';
  }

  try {
    const destino = new URL(urlLimpa, BASE_URL_SINTETICA);
    if (destino.origin === ORIGEM_SINTETICA && destino.protocol === 'https:') {
      return escapar(urlLimpa);
    }
  } catch {
    // Caminho relativo inválido para o parser WHATWG retorna fallback seguro.
    return '#';
  }

  return '#';
}

/**
 * Gera markup `<svg>` acessível referenciando um símbolo do sprite local,
 * com escape de atributos contra injeção HTML (RN11).
 *
 * @param {string} id Identificador do símbolo no sprite SVG (sem `#`).
 * @param {string} [classe='icone'] Classes CSS aplicadas ao elemento `<svg>`.
 * @returns {string} Markup HTML do ícone com `aria-hidden="true"`.
 */
export function icone(id, classe = 'icone') {
  return `<svg class="${escapar(classe)}" aria-hidden="true"><use href="#${escapar(id)}"></use></svg>`;
}

/**
 * Formata uma data no formato `'AAAA-MM'` usando meses abreviados da ABNT
 * NBR 6023 (`'maio'` sem ponto).
 *
 * @param {unknown} aaaamm Data no padrão `'AAAA-MM'`.
 * @returns {string} Data formatada (ex.: `'maio 2025'`) ou `''` se inválida.
 */
export function formatarData(aaaamm) {
  if (typeof aaaamm !== 'string') {
    return '';
  }

  const correspondencia = REGEX_DATA_AAAAMM.exec(aaaamm);
  if (!correspondencia) {
    return '';
  }

  const [, ano, mesTexto] = correspondencia;
  const mes = Number(mesTexto);
  if (mes < 1 || mes > 12) {
    return '';
  }

  return `${MESES_ABNT[mes - 1]} ${ano}`;
}

/**
 * Formata uma data completa `'AAAA-MM-DD'` no padrão editorial de certificados
 * (dia sem zero à esquerda, mês abreviado ABNT NBR 6023 e ano).
 *
 * @param {unknown} aaaammdd Data no padrão `'AAAA-MM-DD'`.
 * @returns {string} Data formatada (ex.: `'14 jun. 2025'`) ou `''` se inválida.
 */
export function dataCertificado(aaaammdd) {
  if (typeof aaaammdd !== 'string') {
    return '';
  }

  const correspondencia = REGEX_DATA_AAAAMMDD.exec(aaaammdd);
  if (!correspondencia) {
    return '';
  }

  const [, ano, mesTexto, diaTexto] = correspondencia;
  const mes = Number(mesTexto);
  const dia = Number(diaTexto);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return '';
  }

  return `${dia} ${MESES_ABNT[mes - 1]} ${ano}`;
}

/**
 * Formata uma carga horária em horas decimais no padrão do SI
 * (`'8 h'`, `'1 h 30 min'`, `'30 min'`), arredondando primeiro em minutos
 * totais para evitar valores como `'1 h 60 min'`.
 *
 * @param {unknown} horas Quantidade de horas positivas e finitas.
 * @returns {string} Carga horária formatada ou `''` se inválida ou `<= 0`.
 */
export function formatarHoras(horas) {
  if (typeof horas !== 'number' || !Number.isFinite(horas) || horas <= 0) {
    return '';
  }

  const totalMinutos = Math.round(horas * 60);
  if (totalMinutos <= 0) {
    return '';
  }

  const inteiras = Math.floor(totalMinutos / 60);
  const minutos = totalMinutos % 60;

  if (inteiras > 0 && minutos > 0) {
    return `${inteiras} h ${minutos} min`;
  }
  if (inteiras > 0) {
    return `${inteiras} h`;
  }
  return `${minutos} min`;
}

/**
 * Normaliza um texto removendo diacríticos (NFD) e convertendo para minúsculas.
 *
 * @param {unknown} texto Texto de entrada (`null` e `undefined` viram `''`).
 * @returns {string} Texto normalizado sem acentos e em minúsculas.
 */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(REGEX_DIACRITICOS, '')
    .toLowerCase();
}

/**
 * Gera um identificador URL-safe (slug) removendo diacríticos, convertendo
 * para minúsculas, trocando blocos não-alfanuméricos por `-` e removendo
 * hífens nas bordas.
 *
 * @param {unknown} texto Título ou texto base (`null` e `undefined` viram `''`).
 * @returns {string} Slug normalizado (ex.: `'sense-sebrae-pe'`).
 */
export function slug(texto) {
  return normalizar(texto)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Monta uma URL relativa segura para filtrar projetos por tecnologia ou termo
 * (`portfolio.html?q=<tag>`), rejeitando valores vazios, não-string ou com
 * caracteres de controle e validando o resultado com `linkSeguro` (RN07, RN11).
 *
 * @param {unknown} tag Nome da tecnologia ou termo de busca.
 * @returns {string | null} URL relativa sanitizada ou `null` quando inválida/rejeitada.
 */
export function montarUrlTag(tag) {
  if (typeof tag !== 'string' || contemCaractereControle(tag)) {
    return null;
  }

  const tagLimpa = tag.trim();
  if (!tagLimpa) {
    return null;
  }

  // Codifica apóstrofo como %27 para manter a URL limpa sem entidade HTML &#39; após linkSeguro.
  const consultaCodificada = encodeURIComponent(tagLimpa).replace(/'/g, '%27');
  const url = `portfolio.html?q=${consultaCodificada}`;
  const urlSegura = linkSeguro(url);
  return urlSegura === '#' ? null : urlSegura;
}
