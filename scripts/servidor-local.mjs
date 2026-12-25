import { pipeline } from 'node:stream';
import { createGzip } from 'node:zlib';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIRETORIO_RAIZ_PADRAO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST_PADRAO = '127.0.0.1';
const PORTA_PADRAO = 4173;
const DIRETORIOS_BLOQUEADOS = new Set(['certificados', 'imagens', 'node_modules']);

const TIPOS_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

/**
 * Lê e compila as regras de headers definidas no arquivo `vercel.json`.
 *
 * @param {string} [caminhoVercelJson] Caminho absoluto do `vercel.json`.
 * @returns {Array<{ padrao: RegExp, headers: Array<{ key: string, value: string }> }>} Regras compiladas.
 */
export function carregarRegrasHeaders(caminhoVercelJson = path.join(DIRETORIO_RAIZ_PADRAO, 'vercel.json')) {
  const configuracao = JSON.parse(fs.readFileSync(caminhoVercelJson, 'utf8'));
  const lista = Array.isArray(configuracao.headers) ? configuracao.headers : [];
  return lista.map((regra) => ({
    padrao: new RegExp(`^${regra.source}$`),
    headers: Array.isArray(regra.headers) ? regra.headers : [],
  }));
}

/**
 * Calcula os headers HTTP aplicáveis a um pathname com base nas regras do `vercel.json`.
 *
 * @param {string} pathname Caminho da requisição iniciado por `/`.
 * @param {Array<{ padrao: RegExp, headers: Array<{ key: string, value: string }> }>} regras Regras compiladas.
 * @returns {Record<string, string>} Mapa chave-valor com os headers finais.
 */
export function obterHeadersParaRota(pathname, regras) {
  const mapa = new Map();
  for (const regra of regras) {
    if (!regra.padrao.test(pathname)) continue;
    for (const { key, value } of regra.headers) {
      mapa.set(key.toLowerCase(), { key, value });
    }
  }
  return Object.fromEntries([...mapa.values()].map(({ key, value }) => [key, value]));
}

/**
 * Resolve o pathname para um caminho seguro na raiz, bloqueando path traversal,
 * segmentos ocultos iniciados por `.` e diretórios bloqueados em qualquer nível (RN05).
 *
 * @param {string} pathname Caminho bruto da URL.
 * @param {string} [diretorioRaiz] Diretório raiz permitido para leitura.
 * @returns {{ caminho: string | null, rotaNormalizada: string | null, bloqueado: boolean }} Resultado da resolução.
 */
export function resolverCaminhoSeguro(pathname, diretorioRaiz = DIRETORIO_RAIZ_PADRAO) {
  let decodificado;
  try {
    decodificado = decodeURIComponent(pathname);
  } catch {
    return { caminho: null, rotaNormalizada: null, bloqueado: true };
  }
  if (decodificado.includes('\0')) return { caminho: null, rotaNormalizada: null, bloqueado: true };

  const normalizado = decodificado === '/' ? '/index.html' : decodificado;
  const raizResolvida = path.resolve(diretorioRaiz);
  const caminhoResolvido = path.resolve(raizResolvida, normalizado.replace(/^\/+/, ''));
  const relativo = path.relative(raizResolvida, caminhoResolvido);
  const segmentos = relativo.split(path.sep).filter(Boolean);
  const segmentoProibido = segmentos.some(
    (segmento) => segmento.startsWith('.') || DIRETORIOS_BLOQUEADOS.has(segmento.toLowerCase()),
  );

  if (relativo.startsWith('..') || path.isAbsolute(relativo) || segmentoProibido) {
    return { caminho: null, rotaNormalizada: null, bloqueado: true };
  }
  const rotaNormalizada = `/${relativo.replace(/\\/g, '/')}`;
  return { caminho: caminhoResolvido, rotaNormalizada, bloqueado: false };
}

/**
 * Interpreta o cabeçalho HTTP `Range` para entregas parciais (ex.: vídeo `.mp4`).
 *
 * @param {string} cabecalhoRange Valor do header `Range`.
 * @param {number} tamanhoTotal Tamanho total do arquivo em bytes.
 * @returns {{ inicio: number, fim: number } | null} Intervalo inclusivo válido ou `null`.
 */
export function interpretarRange(cabecalhoRange, tamanhoTotal) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(cabecalhoRange.trim());
  if (!match || (match[1] === '' && match[2] === '')) return null;

  const inicio = match[1] === '' ? Math.max(tamanhoTotal - Number(match[2]), 0) : Number(match[1]);
  const fim = match[1] === '' || match[2] === '' ? tamanhoTotal - 1 : Number(match[2]);
  if (match[1] === '' && (!Number.isFinite(Number(match[2])) || Number(match[2]) <= 0)) return null;

  if (!Number.isInteger(inicio) || !Number.isInteger(fim) || inicio < 0 || inicio >= tamanhoTotal || fim < inicio) {
    return null;
  }
  return { inicio, fim: Math.min(fim, tamanhoTotal - 1) };
}

function responder404(res, metodo, headersSeguranca, diretorioRaiz) {
  const caminho404 = path.join(diretorioRaiz, '404.html');
  const existe404 = fs.existsSync(caminho404);
  const corpo = existe404 ? fs.readFileSync(caminho404) : Buffer.from('404 Not Found', 'utf8');
  res.writeHead(404, {
    ...headersSeguranca,
    'Content-Type': existe404 ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8',
    'Content-Length': corpo.length,
  });
  res.end(metodo === 'HEAD' ? undefined : corpo);
}

function transmitirArquivo(res, metodo, caminhoArquivo, opcoesStream) {
  if (metodo === 'HEAD') return res.end();
  const etapas = [fs.createReadStream(caminhoArquivo, opcoesStream)];
  if (res.getHeader('Content-Encoding') === 'gzip') etapas.push(createGzip());
  pipeline([...etapas, res], (erro) => {
    if (erro) res.destroy(erro);
  });
}

/**
 * Cria a instância do servidor HTTP estático aplicando os headers do `vercel.json`.
 *
 * @param {{ diretorioRaiz?: string, caminhoVercelJson?: string }} [opcoes] Configurações opcionais.
 * @returns {import('node:http').Server} Servidor HTTP configurado.
 */
export function criarServidorLocal(opcoes = {}) {
  const diretorioRaiz = path.resolve(opcoes.diretorioRaiz ?? DIRETORIO_RAIZ_PADRAO);
  const regrasHeaders = carregarRegrasHeaders(opcoes.caminhoVercelJson ?? path.join(diretorioRaiz, 'vercel.json'));

  return http.createServer((req, res) => {
    const metodo = req.method ?? 'GET';
    const urlBruta = req.url ?? '/';
    let pathname = '/';
    try {
      const urlValidada = new URL(urlBruta, `http://${HOST_PADRAO}`);
      pathname = urlBruta.startsWith('/') ? urlBruta.split(/[?#]/)[0] : urlValidada.pathname;
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('400 Bad Request');
    }

    const { caminho, rotaNormalizada, bloqueado } = resolverCaminhoSeguro(pathname, diretorioRaiz);
    let headersSeguranca = obterHeadersParaRota(rotaNormalizada ?? '/', regrasHeaders);

    if (metodo !== 'GET' && metodo !== 'HEAD') {
      res.writeHead(405, { ...headersSeguranca, Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('405 Method Not Allowed');
    }
    if (bloqueado || !caminho) return responder404(res, metodo, headersSeguranca, diretorioRaiz);

    let arquivoFinal = caminho;
    let estatisticas;
    try {
      estatisticas = fs.statSync(arquivoFinal);
      if (estatisticas.isDirectory()) {
        arquivoFinal = path.join(arquivoFinal, 'index.html');
        estatisticas = fs.statSync(arquivoFinal);
        const rotaArquivo = `/${path.relative(diretorioRaiz, arquivoFinal).replace(/\\/g, '/')}`;
        headersSeguranca = obterHeadersParaRota(rotaArquivo, regrasHeaders);
      }
    } catch {
      return responder404(res, metodo, headersSeguranca, diretorioRaiz);
    }
    if (!estatisticas.isFile()) return responder404(res, metodo, headersSeguranca, diretorioRaiz);

    const tipoMime = TIPOS_MIME[path.extname(arquivoFinal).toLowerCase()] ?? 'application/octet-stream';
    if (typeof req.headers.range === 'string') {
      const intervalo = interpretarRange(req.headers.range, estatisticas.size);
      if (!intervalo) {
        res.writeHead(416, { ...headersSeguranca, 'Content-Range': `bytes */${estatisticas.size}` });
        return res.end();
      }
      res.writeHead(206, {
        ...headersSeguranca,
        'Content-Type': tipoMime,
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${intervalo.inicio}-${intervalo.fim}/${estatisticas.size}`,
        'Content-Length': intervalo.fim - intervalo.inicio + 1,
      });
      return transmitirArquivo(res, metodo, arquivoFinal, { start: intervalo.inicio, end: intervalo.fim });
    }

    // Negocie apenas documentos de texto completos. Range sempre usa os bytes originais.
    const comprimir = tipoMime.startsWith('text/') && estatisticas.size >= 1024;
    if (comprimir) res.setHeader('Vary', 'Accept-Encoding');
    const aceitaGzip = (req.headers['accept-encoding'] ?? '').split(',').some((item) => {
      const [nome, peso = '1'] = item.trim().split(/\s*;\s*q=/i);
      return nome.toLowerCase() === 'gzip' && Number(peso) > 0;
    });
    if (comprimir && aceitaGzip) res.setHeader('Content-Encoding', 'gzip');
    else res.setHeader('Content-Length', estatisticas.size);
    res.writeHead(200, {
      ...headersSeguranca,
      'Content-Type': tipoMime,
      'Accept-Ranges': 'bytes',
    });
    return transmitirArquivo(res, metodo, arquivoFinal);
  });
}

/**
 * Inicia o servidor HTTP estático local na porta configurada.
 *
 * @param {{ porta?: number, host?: string, diretorioRaiz?: string, caminhoVercelJson?: string }} [opcoes] Parâmetros.
 * @returns {Promise<import('node:http').Server>} Servidor escutando conexões.
 */
export function iniciarServidor(opcoes = {}) {
  const porta = opcoes.porta ?? (process.env.PORT !== undefined ? Number(process.env.PORT) : PORTA_PADRAO);
  const host = opcoes.host ?? HOST_PADRAO;
  const servidor = criarServidorLocal(opcoes);

  return new Promise((resolve, reject) => {
    servidor.once('error', reject);
    servidor.listen(porta, host, () => {
      servidor.off('error', reject);
      const endereco = servidor.address();
      const portaAtiva = typeof endereco === 'object' && endereco ? endereco.port : porta;
      console.log(`Servidor local ativo em http://${host}:${portaAtiva}`);
      resolve(servidor);
    });
  });
}

const ehExecucaoDireta =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (ehExecucaoDireta) {
  iniciarServidor().catch((erro) => {
    console.error('Falha ao iniciar servidor local:', erro.message);
    process.exit(1);
  });
}
