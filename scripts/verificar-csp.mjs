import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIRETORIO_RAIZ_PADRAO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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
const TIPOS_SCRIPT_EXECUTAVEIS = new Set([
  '', 'text/javascript', 'application/javascript', 'application/ecmascript', 'text/ecmascript', 'module',
]);
const DIRETORIOS_JS_PRODUCAO = ['js', 'dados', 'midia'];
const DIRETORIOS_IGNORADOS = new Set(['node_modules', 'tests', 'scripts', 'docs', 'certificados', 'imagens']);

const REGEX_HTML_SCRIPT_OU_COMENTARIO = /<!--[\s\S]*?-->|<script(\s[^>]*)?>([\s\S]*?)<\/script\s*>/gi;
const REGEX_TOKENS_JS =
  /("(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'|`(?:\\[\s\S]|[^`\\])*`)|((?:[=(:,!&|?{};[]|\breturn)\s*\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\r\n])*\]|[^/\\\r\n])+\/[a-z]*)|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g;
const REGEX_TOKENS_CSS = /("(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*')|\/\*[\s\S]*?\*\//g;
const REGEX_CAMINHO_PROIBIDO = /\b(certificados|imagens)(?:[/\\]|%2f|%5c)/gi;

/**
 * Normaliza quebras de linha CRLF (`\r\n`) e CR (`\r`) para LF (`\n`) (RN12).
 *
 * @param {string} texto Texto de entrada.
 * @returns {string} Texto com quebras de linha normalizadas em LF.
 */
export function normalizarLF(texto) {
  return String(texto).replace(/\r\n?/g, '\n');
}

/**
 * Calcula o hash CSP `sha256-<base64>` de um script inline com quebras normalizadas em LF (RN12).
 *
 * @param {string} conteudoScript Código-fonte interno da tag `<script>`.
 * @returns {string} Hash no formato `sha256-<base64>`.
 */
export function calcularHashCsp(conteudoScript) {
  const digest = crypto.createHash('sha256').update(normalizarLF(conteudoScript), 'utf8').digest('base64');
  return `sha256-${digest}`;
}

/**
 * Extrai o conteúdo dos `<script>` inline executáveis de um HTML em passada única (RN12).
 * Ignora comentários HTML sem corromper strings `"<!--"` dentro de scripts, além de ignorar
 * `<script src="...">` e blocos não executáveis como `application/ld+json`.
 *
 * @param {string} html Conteúdo HTML completo da página.
 * @returns {string[]} Conteúdo interno de cada script inline executável.
 */
export function extrairScriptsInlineExecutaveis(html) {
  const scripts = [];
  for (const match of String(html).matchAll(REGEX_HTML_SCRIPT_OU_COMENTARIO)) {
    if (match[0].startsWith('<!--')) continue;
    const atributos = match[1] ?? '';
    if (/(?:^|\s)src\s*=/i.test(atributos)) continue;
    const matchTipo = /(?:^|\s)type\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i.exec(atributos);
    if (matchTipo) {
      const tipo = (matchTipo[1] ?? matchTipo[2] ?? matchTipo[3] ?? '').split(';')[0].trim().toLowerCase();
      if (!TIPOS_SCRIPT_EXECUTAVEIS.has(tipo)) continue;
    }
    scripts.push(match[2] ?? '');
  }
  return scripts;
}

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
 * Valida diretivas CSP (incluindo duplicatas, `script-src-elem` e `script-src-attr`) e
 * headers obrigatórios de segurança no `vercel.json` (RN12, RNF03).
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

function removerComentariosPreservandoLinhas(conteudo, tipoArquivo) {
  const normalizado = normalizarLF(conteudo);
  if (tipoArquivo === 'html') {
    return normalizado.replace(/<!--[\s\S]*?-->/g, (bloco) => bloco.replace(/[^\n]/g, ' '));
  }
  if (tipoArquivo === 'css') {
    return normalizado.replace(REGEX_TOKENS_CSS, (match, literal) =>
      literal ? match : match.replace(/[^\n]/g, ' ')
    );
  }
  return normalizado.replace(REGEX_TOKENS_JS, (match, literal, regex) =>
    literal || regex ? match : match.replace(/[^\n]/g, ' ')
  );
}

/**
 * Detecta referências proibidas a `Certificados/` ou `Imagens/` (incluindo `%2F` e `%5C`)
 * em arquivos HTML, CSS ou JS (RN05, RNF04).
 *
 * Regra anti-falso-positivo: comentários explicativos (`<!-- ... -->` em HTML; `/* ... *\/` em CSS;
 * `/* ... *\/` e `// ...` em JS, preservando strings e regexes) são removidos antes da busca.
 *
 * @param {string} conteudo Conteúdo textual do arquivo.
 * @param {'html' | 'js' | 'css'} tipoArquivo Tipo do arquivo analisado.
 * @returns {Array<{ linha: number, trecho: string }>} Ocorrências proibidas com linha (1-based) e trecho.
 */
export function detectarReferenciasProibidas(conteudo, tipoArquivo) {
  const linhas = removerComentariosPreservandoLinhas(conteudo, tipoArquivo).split('\n');
  const achados = [];
  for (let i = 0; i < linhas.length; i += 1) {
    for (const match of linhas[i].matchAll(REGEX_CAMINHO_PROIBIDO)) {
      achados.push({ linha: i + 1, trecho: match[0] });
    }
  }
  return achados;
}

function coletarRecursivo(diretorioAtual, regexExtensao, lista) {
  for (const entrada of fs.readdirSync(diretorioAtual, { withFileTypes: true })) {
    const caminho = path.join(diretorioAtual, entrada.name);
    if (entrada.isDirectory()) {
      if (!DIRETORIOS_IGNORADOS.has(entrada.name.toLowerCase())) coletarRecursivo(caminho, regexExtensao, lista);
    } else if (entrada.isFile() && regexExtensao.test(entrada.name)) {
      lista.push(caminho);
    }
  }
}

function coletarArquivosJogos(diretorioRaiz, arquivosJs, arquivosHtmlJogos) {
  const pastaJogos = path.join(diretorioRaiz, 'jogos');
  if (!fs.existsSync(pastaJogos) || !fs.statSync(pastaJogos).isDirectory()) return;

  const carregarJs = path.join(pastaJogos, 'carregar.js');
  if (fs.existsSync(carregarJs) && fs.statSync(carregarJs).isFile()) arquivosJs.push(carregarJs);

  for (const entrada of fs.readdirSync(pastaJogos, { withFileTypes: true })) {
    if (!entrada.isDirectory() || DIRETORIOS_IGNORADOS.has(entrada.name.toLowerCase())) continue;
    const subpasta = path.join(pastaJogos, entrada.name);
    for (const item of fs.readdirSync(subpasta, { withFileTypes: true })) {
      if (item.isFile() && /\.html$/i.test(item.name)) arquivosHtmlJogos.push(path.join(subpasta, item.name));
    }
  }
}

function coletarArquivosAlvo(diretorioRaiz) {
  const arquivosHtml = [];
  const arquivosHtmlJogos = [];
  const arquivosCss = [];
  const arquivosJs = [];

  for (const entrada of fs.readdirSync(diretorioRaiz, { withFileTypes: true })) {
    if (!entrada.isFile()) continue;
    const caminho = path.join(diretorioRaiz, entrada.name);
    if (/\.html$/i.test(entrada.name)) arquivosHtml.push(caminho);
    else if (/\.js$/i.test(entrada.name)) arquivosJs.push(caminho);
    else if (/\.css$/i.test(entrada.name)) arquivosCss.push(caminho);
  }
  for (const subpasta of DIRETORIOS_JS_PRODUCAO) {
    const caminhoSubpasta = path.join(diretorioRaiz, subpasta);
    if (fs.existsSync(caminhoSubpasta) && fs.statSync(caminhoSubpasta).isDirectory()) {
      coletarRecursivo(caminhoSubpasta, /\.(m?js)$/i, arquivosJs);
    }
  }
  const pastaCss = path.join(diretorioRaiz, 'css');
  if (fs.existsSync(pastaCss) && fs.statSync(pastaCss).isDirectory()) {
    coletarRecursivo(pastaCss, /\.css$/i, arquivosCss);
  }
  coletarArquivosJogos(diretorioRaiz, arquivosJs, arquivosHtmlJogos);

  return {
    arquivosHtml: arquivosHtml.sort(),
    arquivosHtmlJogos: arquivosHtmlJogos.sort(),
    arquivosCss: arquivosCss.sort(),
    arquivosJs: arquivosJs.sort(),
  };
}

function registrarReferenciasProibidas(raiz, caminhos, tipoArquivo, erros) {
  for (const caminho of caminhos) {
    const relativo = path.relative(raiz, caminho).replace(/\\/g, '/');
    const conteudo = fs.readFileSync(caminho, 'utf8');
    for (const achado of detectarReferenciasProibidas(conteudo, tipoArquivo)) {
      erros.push(`RN05 — ${relativo}:${achado.linha}: referência proibida a "${achado.trecho}".`);
    }
  }
}

/**
 * Executa a validação completa de CSP (hashes SHA-256 em LF + diretivas/headers) e privacidade
 * (`Certificados/` e `Imagens/`) em HTML, CSS e JS de produção (RN05, RN12, RNF03, RNF04).
 *
 * @param {string} [diretorioRaiz] Caminho raiz do repositório a validar.
 * @returns {{ valido: boolean, erros: string[], arquivosHtmlVerificados: number, arquivosCssVerificados: number, arquivosJsVerificados: number, hashesValidados: string[] }} Resumo da auditoria.
 */
export function validarRepositorio(diretorioRaiz = DIRETORIO_RAIZ_PADRAO) {
  const raiz = path.resolve(diretorioRaiz);
  let configuracaoVercel;
  try {
    configuracaoVercel = JSON.parse(fs.readFileSync(path.join(raiz, 'vercel.json'), 'utf8'));
  } catch (erro) {
    return { valido: false, erros: [`Falha ao ler/interpretar vercel.json: ${erro.message}`], arquivosHtmlVerificados: 0, arquivosCssVerificados: 0, arquivosJsVerificados: 0, hashesValidados: [] };
  }

  const resultadoVercel = validarConfiguracaoVercel(configuracaoVercel);
  const erros = [...resultadoVercel.erros];
  const conjuntoEsperados = new Set(resultadoVercel.hashesEsperados);
  const hashesEncontrados = new Set();
  const { arquivosHtml, arquivosHtmlJogos, arquivosCss, arquivosJs } = coletarArquivosAlvo(raiz);

  for (const caminhoHtml of arquivosHtml) {
    const relativo = path.relative(raiz, caminhoHtml).replace(/\\/g, '/');
    const conteudo = fs.readFileSync(caminhoHtml, 'utf8');
    for (const script of extrairScriptsInlineExecutaveis(conteudo)) {
      const hashCalculado = calcularHashCsp(script);
      hashesEncontrados.add(hashCalculado);
      if (!conjuntoEsperados.has(hashCalculado)) {
        const esperados = resultadoVercel.hashesEsperados.join(', ') || '(nenhum)';
        erros.push(`RN12 — ${relativo}: hash divergente. Calculado: ${hashCalculado} | Esperado(s): ${esperados}`);
      }
    }
    for (const achado of detectarReferenciasProibidas(conteudo, 'html')) {
      erros.push(`RN05 — ${relativo}:${achado.linha}: referência proibida a "${achado.trecho}".`);
    }
  }

  for (const caminhoJogoHtml of arquivosHtmlJogos) {
    const relativo = path.relative(raiz, caminhoJogoHtml).replace(/\\/g, '/');
    const conteudo = fs.readFileSync(caminhoJogoHtml, 'utf8');
    const scriptsInline = extrairScriptsInlineExecutaveis(conteudo);
    if (scriptsInline.length > 0) {
      erros.push(`RN12 — ${relativo}: HTML de jogo não pode conter script inline executável (${scriptsInline.length}).`);
    }
    for (const achado of detectarReferenciasProibidas(conteudo, 'html')) {
      erros.push(`RN05 — ${relativo}:${achado.linha}: referência proibida a "${achado.trecho}".`);
    }
  }

  for (const hashEsperado of resultadoVercel.hashesEsperados) {
    if (!hashesEncontrados.has(hashEsperado)) {
      const encontrados = [...hashesEncontrados].join(', ') || '(nenhum)';
      erros.push(`RN12 — vercel.json: hash órfão "${hashEsperado}" sem script correspondente (encontrados: ${encontrados}).`);
    }
  }

  registrarReferenciasProibidas(raiz, arquivosCss, 'css', erros);
  registrarReferenciasProibidas(raiz, arquivosJs, 'js', erros);

  return {
    valido: erros.length === 0,
    erros,
    arquivosHtmlVerificados: arquivosHtml.length + arquivosHtmlJogos.length,
    arquivosCssVerificados: arquivosCss.length,
    arquivosJsVerificados: arquivosJs.length,
    hashesValidados: [...hashesEncontrados],
  };
}

const ehExecucaoDireta =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (ehExecucaoDireta) {
  const resultado = validarRepositorio();
  if (resultado.valido) {
    console.log(
      `CSP e privacidade validadas: ${resultado.arquivosHtmlVerificados} HTML(s), ` +
        `${resultado.arquivosCssVerificados} CSS(s), ${resultado.arquivosJsVerificados} JS(s) ` +
        `e ${resultado.hashesValidados.length} hash(es) SHA-256 conferido(s).`
    );
  } else {
    console.error(`Falha na validação de CSP e privacidade (${resultado.erros.length} erro(s)):`);
    for (const erro of resultado.erros) console.error(`- ${erro}`);
    process.exit(1);
  }
}
