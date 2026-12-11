import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { interpretarDiretivasCsp, validarConfiguracaoVercel } from './validar-vercel.mjs';

export { interpretarDiretivasCsp, validarConfiguracaoVercel };

const DIRETORIO_RAIZ_PADRAO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIMITE_LINHAS_MODULO = 400;
const DIRETORIOS_MODULARES_LIMITE = [
  { pasta: 'js', regex: /\.m?js$/i },
  { pasta: 'css', regex: /\.css$/i },
  { pasta: 'dados', regex: /\.m?js$/i },
  { pasta: 'scripts', regex: /\.m?js$/i },
];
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

function contarLinhasArquivo(conteudo) {
  const normalizado = normalizarLF(conteudo);
  if (!normalizado) return 0;
  return normalizado.endsWith('\n')
    ? normalizado.slice(0, -1).split('\n').length
    : normalizado.split('\n').length;
}

function registrarLimitesDeLinhas(raiz, erros) {
  for (const { pasta, regex } of DIRETORIOS_MODULARES_LIMITE) {
    const caminhoPasta = path.join(raiz, pasta);
    if (!fs.existsSync(caminhoPasta) || !fs.statSync(caminhoPasta).isDirectory()) continue;
    const lista = [];
    coletarRecursivo(caminhoPasta, regex, lista);
    for (const caminho of lista.sort()) {
      const relativo = path.relative(raiz, caminho).replace(/\\/g, '/');
      const linhas = contarLinhasArquivo(fs.readFileSync(caminho, 'utf8'));
      if (linhas > LIMITE_LINHAS_MODULO) {
        erros.push(`RNF07 — ${relativo}: ${linhas} linhas excedem o limite máximo de ${LIMITE_LINHAS_MODULO} linhas.`);
      }
    }
  }
}

/**
 * Executa a validação completa de CSP (hashes SHA-256 em LF + diretivas/headers), privacidade
 * (`Certificados/` e `Imagens/`) e limites de tamanho de módulos (`<= 400` linhas) em HTML,
 * CSS e JS do repositório (RN05, RN12, RNF03, RNF04, RNF07).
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
  registrarLimitesDeLinhas(raiz, erros);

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
      `CSP, privacidade e limites (<= ${LIMITE_LINHAS_MODULO} linhas) validados: ${resultado.arquivosHtmlVerificados} HTML(s), ` +
        `${resultado.arquivosCssVerificados} CSS(s), ${resultado.arquivosJsVerificados} JS(s) ` +
        `e ${resultado.hashesValidados.length} hash(es) SHA-256 conferido(s).`
    );
  } else {
    console.error(`Falha na validação de CSP e privacidade (${resultado.erros.length} erro(s)):`);
    for (const erro of resultado.erros) console.error(`- ${erro}`);
    process.exit(1);
  }
}
