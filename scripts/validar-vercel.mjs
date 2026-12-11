const REGRA_GLOBAL = '/(.*)';
const REGRA_CSP_PRINCIPAL = '/((?!jogos/).*)';
const REGRA_CSP_JOGOS = '/jogos/(.*)';
const REGRAS_CACHE_OBRIGATORIAS = ['/assets/(.*)', '/midia/(.*)', REGRA_CSP_JOGOS];
const MAX_AGE_MINIMO_SEGUNDOS = 86400;

const HEADERS_SEGURANCA_OBRIGATORIOS = [
  'Strict-Transport-Security', 'X-Content-Type-Options',
  'Cross-Origin-Opener-Policy', 'Cross-Origin-Resource-Policy', 'Permissions-Policy',
];
const HEADERS_SEGURANCA_NAO_REDEFINIVEIS = new Set(
  [...HEADERS_SEGURANCA_OBRIGATORIOS, 'X-Frame-Options', 'Referrer-Policy'].map((nome) => nome.toLowerCase()),
);
const DIRETIVAS_SCRIPT_CSP = ['script-src', 'script-src-elem', 'script-src-attr'];

function analisarCsp(cabecalhoCsp) {
  const diretivas = new Map();
  const duplicadas = new Set();
  for (const parte of String(cabecalhoCsp).split(';')) {
    const limpa = parte.trim();
    if (!limpa) continue;
    const [nomeBruto, ...valores] = limpa.split(/\s+/);
    const nome = nomeBruto.toLowerCase();
    if (diretivas.has(nome)) duplicadas.add(nome);
    else diretivas.set(nome, valores);
  }
  return { diretivas, duplicadas: [...duplicadas] };
}

/**
 * Interpreta um header `Content-Security-Policy` em mapa de diretivas (RNF03).
 *
 * @param {string} cabecalhoCsp Valor textual da política CSP.
 * @returns {Map<string, string[]>} Mapa `diretiva -> tokens`.
 */
export function interpretarDiretivasCsp(cabecalhoCsp) {
  return analisarCsp(cabecalhoCsp).diretivas;
}

function buscarHeader(regra, nomeHeader) {
  const alvo = nomeHeader.toLowerCase();
  const lista = Array.isArray(regra?.headers) ? regra.headers : [];
  return lista.find((item) => typeof item?.key === 'string' && item.key.toLowerCase() === alvo);
}

function validarPoliticaCspDaRegra(regras, source, tokensProibidos, erros) {
  const regra = regras.find((item) => item?.source === source);
  const csp = buscarHeader(regra, 'Content-Security-Policy');
  if (!csp?.value) {
    erros.push(`vercel.json: Content-Security-Policy ausente na regra "${source}" (RNF03).`);
    return null;
  }
  const { diretivas, duplicadas } = analisarCsp(csp.value);
  for (const nome of duplicadas) {
    erros.push(`vercel.json: diretiva CSP duplicada "${nome}" na regra "${source}" (RNF03).`);
  }
  if (!diretivas.has('script-src')) {
    erros.push(`vercel.json: diretiva script-src ausente na regra "${source}" (RNF03).`);
  }
  for (const diretiva of DIRETIVAS_SCRIPT_CSP) {
    const tokens = diretivas.get(diretiva);
    if (!tokens) continue;
    const minusculos = tokens.map((token) => token.toLowerCase());
    for (const proibido of tokensProibidos) {
      if (minusculos.includes(proibido)) {
        erros.push(`vercel.json: ${diretiva} de "${source}" não pode conter ${proibido} (RNF03).`);
      }
    }
  }
  return diretivas;
}

function validarCacheEHeadersDeRegras(regras, erros) {
  for (const source of REGRAS_CACHE_OBRIGATORIAS) {
    const cache = buscarHeader(regras.find((item) => item?.source === source), 'Cache-Control');
    if (typeof cache?.value !== 'string' || !cache.value.trim()) {
      erros.push(`vercel.json: Cache-Control ausente na regra "${source}" (RNF01).`);
      continue;
    }
    const diretivas = cache.value.split(',').map((parte) => parte.trim().toLowerCase());
    if (!diretivas.includes('public')) erros.push(`vercel.json: Cache-Control de "${source}" deve incluir public (RNF01).`);
    if (diretivas.includes('no-store')) erros.push(`vercel.json: Cache-Control de "${source}" não pode conter no-store (RNF01).`);
    const matchMaxAge = diretivas.find((parte) => /^max-age=(\d+)$/.test(parte));
    if (!matchMaxAge || Number(matchMaxAge.split('=')[1]) < MAX_AGE_MINIMO_SEGUNDOS) {
      erros.push(`vercel.json: Cache-Control de "${source}" exige max-age >= ${MAX_AGE_MINIMO_SEGUNDOS} (RNF01).`);
    }
  }
  for (const regra of regras) {
    const source = regra?.source ?? '(desconhecida)';
    if ((source === REGRA_GLOBAL || source === REGRA_CSP_PRINCIPAL) && buscarHeader(regra, 'Cache-Control')) {
      erros.push(`vercel.json: Cache-Control não permitido na regra "${source}" (RNF01).`);
    }
    if (source !== REGRA_CSP_PRINCIPAL && source !== REGRA_CSP_JOGOS && buscarHeader(regra, 'Content-Security-Policy')) {
      erros.push(`vercel.json: Content-Security-Policy não permitida na regra "${source}" (RNF03).`);
    }
    if (source === REGRA_GLOBAL) continue;
    for (const item of Array.isArray(regra?.headers) ? regra.headers : []) {
      if (typeof item?.key === 'string' && HEADERS_SEGURANCA_NAO_REDEFINIVEIS.has(item.key.toLowerCase())) {
        erros.push(`vercel.json: regra não global "${source}" não pode redefinir "${item.key}" (RNF03).`);
      }
    }
  }
}

/**
 * Valida diretivas CSP (incluindo duplicatas, `script-src-elem` e `script-src-attr`),
 * regras de `Cache-Control` e headers obrigatórios de segurança no `vercel.json` (RN12, RNF01, RNF03).
 *
 * @param {{ headers?: Array<{ source?: string, headers?: Array<{ key?: string, value?: string }> }> }} configuracao JSON do `vercel.json`.
 * @returns {{ valido: boolean, erros: string[], hashesEsperados: string[] }} Resultado da validação e hashes esperados.
 */
export function validarConfiguracaoVercel(configuracao) {
  const erros = [];
  const hashesEsperados = [];
  const regras = Array.isArray(configuracao?.headers) ? configuracao.headers : [];

  const regraGlobal = regras.find((regra) => regra?.source === REGRA_GLOBAL);
  if (!regraGlobal) {
    erros.push(`vercel.json: regra global "${REGRA_GLOBAL}" ausente (RNF03).`);
  } else {
    for (const nome of HEADERS_SEGURANCA_OBRIGATORIOS) {
      const header = buscarHeader(regraGlobal, nome);
      if (!header || typeof header.value !== 'string' || !header.value.trim()) {
        erros.push(`vercel.json: header obrigatório "${nome}" ausente na regra "${REGRA_GLOBAL}" (RNF03).`);
      }
    }
  }

  const diretivasPrincipal = validarPoliticaCspDaRegra(regras, REGRA_CSP_PRINCIPAL, ["'unsafe-inline'", "'unsafe-eval'"], erros);
  const tokensHash = diretivasPrincipal?.get('script-src') ?? [];
  for (const token of tokensHash) {
    const matchHash = /^'(sha256-[A-Za-z0-9+/]+=*)'$/.exec(token);
    if (matchHash) hashesEsperados.push(matchHash[1]);
  }

  validarPoliticaCspDaRegra(regras, REGRA_CSP_JOGOS, ["'unsafe-inline'", "'unsafe-eval'"], erros);
  validarCacheEHeadersDeRegras(regras, erros);
  return { valido: erros.length === 0, erros, hashesEsperados };
}
