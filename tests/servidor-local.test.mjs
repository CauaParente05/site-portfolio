import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import http from 'node:http';
import {
  carregarRegrasHeaders,
  interpretarRange,
  obterHeadersParaRota,
  resolverCaminhoSeguro,
  iniciarServidor,
} from '../scripts/servidor-local.mjs';

describe('resolverCaminhoSeguro — proteção contra exposição e path traversal', () => {
  const rotasBloqueadas = [
    '/.git/config',
    '/.env',
    '/.env.local',
    '/sub/.env',
    '/Certificados/x.pdf',
    '/Imagens/x.jpg',
    '/sub/Certificados/x.pdf',
    '/sub/Imagens/foto.png',
    '/node_modules/pkg',
    '/sub/node_modules/pkg/index.js',
    '/../etc/passwd',
    '/assets/../../segredo.txt',
    '/%2e%2e/package.json',
  ];

  for (const rota of rotasBloqueadas) {
    it(`bloqueia ${rota}`, () => {
      const resultado = resolverCaminhoSeguro(rota);
      assert.equal(resultado.bloqueado, true);
      assert.equal(resultado.caminho, null);
    });
  }

  it('permite rotas públicas legítimas e normaliza encoding de URL', () => {
    const raiz = resolverCaminhoSeguro('/');
    assert.equal(raiz.bloqueado, false);
    assert.equal(raiz.rotaNormalizada, '/index.html');

    const certificadosHtml = resolverCaminhoSeguro('/certificados.html');
    assert.equal(certificadosHtml.bloqueado, false);
    assert.equal(certificadosHtml.rotaNormalizada, '/certificados.html');

    const jogoCodificado = resolverCaminhoSeguro('/%6aogos/metroid/index.html');
    assert.equal(jogoCodificado.bloqueado, false);
    assert.equal(jogoCodificado.rotaNormalizada, '/jogos/metroid/index.html');
  });
});

describe('obterHeadersParaRota — regras de CSP do vercel.json', () => {
  const regras = carregarRegrasHeaders();

  it('aplica CSP padrão (sha256, sem wasm-unsafe-eval) na raiz', () => {
    const headers = obterHeadersParaRota('/', regras);
    assert.ok(headers['Content-Security-Policy']);
    assert.match(headers['Content-Security-Policy'], /'sha256-/);
    assert.doesNotMatch(headers['Content-Security-Policy'], /wasm-unsafe-eval/);
  });

  it('aplica CSP de jogos (wasm-unsafe-eval) para caminho normalizado de /%6aogos/metroid/index.html', () => {
    const { rotaNormalizada } = resolverCaminhoSeguro('/%6aogos/metroid/index.html');
    const headers = obterHeadersParaRota(rotaNormalizada, regras);
    assert.ok(headers['Content-Security-Policy']);
    assert.match(headers['Content-Security-Policy'], /wasm-unsafe-eval/);
  });
});

describe('criarServidorLocal — comportamento HTTP ponta a ponta', () => {
  let servidor;
  let porta;

  before(async () => {
    servidor = await iniciarServidor({ porta: 0, host: '127.0.0.1' });
    porta = servidor.address().port;
  });

  after(async () => {
    await new Promise((resolve) => servidor.close(resolve));
  });

  /**
   * Executa uma requisição HTTP bruta sem normalização automática do cliente.
   *
   * @param {string} caminhoBruto Path bruto enviado na linha de requisição HTTP.
   * @param {Record<string, string>} [headers] Headers opcionais da requisição.
   * @param {string} [metodo] Método HTTP (padrão `GET`).
   * @returns {Promise<{ status: number, headers: http.IncomingHttpHeaders, corpo: Buffer }>} Status e headers recebidos.
   */
  function requisitarBruto(caminhoBruto, headers = {}, metodo = 'GET') {
    return new Promise((resolve, reject) => {
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port: porta,
          path: caminhoBruto,
          method: metodo,
          headers: { Connection: 'close', ...headers },
        },
        (res) => {
          const partes = [];
          res.on('data', parte => partes.push(parte));
          res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, corpo: Buffer.concat(partes) }));
        },
      );
      req.on('error', reject);
      req.end();
    });
  }

  it('negocia gzip sem alterar o conteúdo, HEAD ou os intervalos de bytes', async () => {
    const aceita = { 'Accept-Encoding': 'br, gzip' };
    for (const rota of ['/portfolio.html', '/css/site.min.css', '/js/comum.js']) {
      const original = await requisitarBruto(rota, { 'Accept-Encoding': 'gzip;q=0' });
      const comprimido = await requisitarBruto(rota, aceita);
      assert.equal(original.headers['content-encoding'], undefined);
      assert.equal(original.headers.vary, 'Accept-Encoding');
      assert.equal(comprimido.headers['content-encoding'], 'gzip');
      assert.ok(comprimido.corpo.length < original.corpo.length);
      assert.deepEqual(gunzipSync(comprimido.corpo), original.corpo);
      const head = await requisitarBruto(rota, aceita, 'HEAD');
      assert.equal(head.headers['content-encoding'], 'gzip');
      assert.equal(head.corpo.length, 0);
      const parcial = await requisitarBruto(rota, { ...aceita, Range: 'bytes=0-15' });
      assert.equal(parcial.status, 206);
      assert.equal(parcial.headers['content-encoding'], undefined);
      assert.deepEqual(parcial.corpo, original.corpo.subarray(0, 16));
    }
    const foto = await requisitarBruto('/assets/foto.webp', aceita);
    assert.equal(foto.headers['content-encoding'], undefined);
  });

  it('retorna 200 com CSP padrão em / e ignora header Host malicioso', async () => {
    const res = await requisitarBruto('/', { Host: 'malicioso inválido::://' });
    assert.equal(res.status, 200);
    assert.match(res.headers['content-security-policy'] ?? '', /'sha256-/);
    assert.doesNotMatch(res.headers['content-security-policy'] ?? '', /wasm-unsafe-eval/);
  });

  it('retorna 200 com CSP de jogos (wasm-unsafe-eval) em /%6aogos/metroid/index.html', async () => {
    const res = await requisitarBruto('/%6aogos/metroid/index.html');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-security-policy'] ?? '', /wasm-unsafe-eval/);
  });

  it('retorna 404 para arquivos ocultos, diretórios bloqueados e path traversal', async () => {
    for (const rota of [
      '/.git/config',
      '/.env',
      '/Certificados/x.pdf',
      '/Imagens/x.jpg',
      '/sub/Certificados/x.pdf',
      '/node_modules/pkg',
      '/../package.json',
      '/%2e%2e/package.json',
    ]) {
      const res = await requisitarBruto(rota);
      assert.equal(res.status, 404, `Esperado 404 para ${rota}, recebido ${res.status}`);
    }
  });

  it('suporta HEAD (200), Range válido (206), Range inválido (416) e rejeita POST (405)', async () => {
    const resHead = await requisitarBruto('/index.html', {}, 'HEAD');
    assert.equal(resHead.status, 200);
    assert.ok(resHead.headers['content-security-policy']);

    const resPost = await requisitarBruto('/index.html', {}, 'POST');
    assert.equal(resPost.status, 405);
    assert.equal(resPost.headers.allow, 'GET, HEAD');

    const resParcial = await requisitarBruto('/index.html', { Range: 'bytes=0-15' });
    assert.equal(resParcial.status, 206);
    assert.match(resParcial.headers['content-range'] ?? '', /^bytes 0-15\/\d+$/);

    const resFora = await requisitarBruto('/index.html', { Range: 'bytes=99999999-' });
    assert.equal(resFora.status, 416);
  });

  it('entrega /assets/foto.jpg com Cache-Control (max-age=86400) preservando headers de segurança', async () => {
    const res = await requisitarBruto('/assets/foto.jpg');
    assert.equal(res.status, 200);
    assert.match(res.headers['cache-control'] ?? '', /\bpublic\b.*\bmax-age=86400\b/);
    assert.ok(res.headers['strict-transport-security']);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['cross-origin-resource-policy'], 'same-origin');
  });
});

describe('interpretarRange — entregas parciais de mídia', () => {
  it('calcula intervalos explícitos, abertos e de sufixo', () => {
    assert.deepEqual(interpretarRange('bytes=0-99', 1000), { inicio: 0, fim: 99 });
    assert.deepEqual(interpretarRange('bytes=500-', 1000), { inicio: 500, fim: 999 });
    assert.deepEqual(interpretarRange('bytes=-200', 1000), { inicio: 800, fim: 999 });
    assert.deepEqual(interpretarRange('bytes=0-5000', 1000), { inicio: 0, fim: 999 });
  });

  it('retorna null para headers Range malformados ou fora do limite', () => {
    assert.equal(interpretarRange('bytes=-', 1000), null);
    assert.equal(interpretarRange('bytes=-0', 1000), null);
    assert.equal(interpretarRange('bytes=1000-1005', 1000), null);
    assert.equal(interpretarRange('bytes=200-100', 1000), null);
    assert.equal(interpretarRange('items=0-10', 1000), null);
  });
});
