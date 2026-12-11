import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  calcularHashCsp,
  detectarReferenciasProibidas,
  extrairScriptsInlineExecutaveis,
  interpretarDiretivasCsp,
  normalizarLF,
  validarConfiguracaoVercel,
  validarRepositorio,
} from '../scripts/verificar-csp.mjs';

const DIRETORIO_RAIZ_PROJETO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT_TEMA_EXEMPLO = "(function(d){d.dataset.tema='escuro';\nd.classList.add('js')})(document.documentElement)";

function criarVercelValido(hashes = []) {
  const tokensHash = hashes.map((hash) => `'${hash}'`).join(' ');
  const scriptSrc = tokensHash ? `'self' ${tokensHash}` : "'self'";
  return {
    headers: [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=()' },
        ],
      },
      {
        source: '/((?!jogos/).*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: `default-src 'self'; script-src ${scriptSrc}; object-src 'none'`,
          },
        ],
      },
      {
        source: '/jogos/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; object-src 'none'",
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, must-revalidate',
          },
        ],
      },
      {
        source: '/assets/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/midia/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ],
  };
}

function criarRepositorioTemporario(t, arquivos) {
  const diretorio = fs.mkdtempSync(path.join(os.tmpdir(), 'verificar-csp-'));
  t.after(() => {
    fs.rmSync(diretorio, { recursive: true, force: true });
  });

  for (const [caminhoRelativo, conteudo] of Object.entries(arquivos)) {
    const destino = path.join(diretorio, caminhoRelativo);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, conteudo, 'utf8');
  }
  return diretorio;
}

describe('Normalização LF e cálculo de hash SHA-256 (RN12)', () => {
  it('produz o mesmo hash SHA-256 para conteúdo com LF, CRLF e CR', () => {
    const comLF = "const a = 1;\nconst b = 2;\n";
    const comCRLF = "const a = 1;\r\nconst b = 2;\r\n";
    const comCR = "const a = 1;\rconst b = 2;\r";

    const hashLF = calcularHashCsp(comLF);
    const hashCRLF = calcularHashCsp(comCRLF);
    const hashCR = calcularHashCsp(comCR);

    assert.equal(normalizarLF(comCRLF), comLF);
    assert.equal(normalizarLF(comCR), comLF);
    assert.match(hashLF, /^sha256-[A-Za-z0-9+/]+=*$/);
    assert.equal(hashCRLF, hashLF);
    assert.equal(hashCR, hashLF);
  });

  it('valida página HTML com script inline idêntico em LF e CRLF contra o mesmo hash', (t) => {
    const hashEsperado = calcularHashCsp(SCRIPT_TEMA_EXEMPLO);
    const scriptCRLF = SCRIPT_TEMA_EXEMPLO.replace(/\n/g, '\r\n');
    const dir = criarRepositorioTemporario(t, {
      'vercel.json': JSON.stringify(criarVercelValido([hashEsperado])),
      'index.html': `<!DOCTYPE html><html><head><script>${SCRIPT_TEMA_EXEMPLO}</script></head></html>`,
      'sobre.html': `<!DOCTYPE html><html><head><script>${scriptCRLF}</script></head></html>`,
    });

    const resultado = validarRepositorio(dir);

    assert.equal(resultado.valido, true);
    assert.deepEqual(resultado.erros, []);
    assert.equal(resultado.arquivosHtmlVerificados, 2);
  });

  it('falha quando o hash do script inline diverge do vercel.json informando arquivo e hashes', (t) => {
    const hashEsperado = calcularHashCsp(SCRIPT_TEMA_EXEMPLO);
    const scriptAlterado = "document.documentElement.dataset.tema='claro'";
    const hashCalculado = calcularHashCsp(scriptAlterado);
    const dir = criarRepositorioTemporario(t, {
      'vercel.json': JSON.stringify(criarVercelValido([hashEsperado])),
      'index.html': `<!DOCTYPE html><html><head><script>${SCRIPT_TEMA_EXEMPLO}</script></head></html>`,
      'portfolio.html': `<!DOCTYPE html><html><head><script>${scriptAlterado}</script></head></html>`,
    });

    const resultado = validarRepositorio(dir);

    assert.equal(resultado.valido, false);
    const erroDivergencia = resultado.erros.find((msg) => msg.includes('portfolio.html'));
    assert.ok(erroDivergencia, `Esperava erro citando portfolio.html, recebeu: ${resultado.erros.join('; ')}`);
    assert.ok(erroDivergencia.includes(hashCalculado), 'Deve listar o hash calculado');
    assert.ok(erroDivergencia.includes(hashEsperado), 'Deve listar o hash esperado');
  });

  it('falha quando o vercel.json contém hash órfão sem script correspondente nos HTMLs', (t) => {
    const hashValido = calcularHashCsp(SCRIPT_TEMA_EXEMPLO);
    const hashOrfao = calcularHashCsp('console.log("orfao")');
    const dir = criarRepositorioTemporario(t, {
      'vercel.json': JSON.stringify(criarVercelValido([hashValido, hashOrfao])),
      'index.html': `<!DOCTYPE html><html><head><script>${SCRIPT_TEMA_EXEMPLO}</script></head></html>`,
    });

    const resultado = validarRepositorio(dir);

    assert.equal(resultado.valido, false);
    assert.ok(
      resultado.erros.some((msg) => msg.includes(hashOrfao)),
      `Esperava erro listando hash órfão ${hashOrfao}, recebeu: ${resultado.erros.join('; ')}`
    );
  });
});

describe('Extração de scripts inline executáveis (RN12)', () => {
  it('ignora <script src="...">, <script type="application/ld+json"> e comentários HTML', () => {
    const html = [
      '<!DOCTYPE html><html><head>',
      '<!-- <script>alert("comentado")</script> -->',
      `<script>${SCRIPT_TEMA_EXEMPLO}</script>`,
      '<script type="application/ld+json">{"@context":"https://schema.org","@type":"Person"}</script>',
      '<script type="text/javascript">const legado = 1;</script>',
      '<script type="module">export const x = 2;</script>',
      '<script data-src="ignorar.js" data-type="application/ld+json">const inline = 3;</script>',
      '<script src="script.js"></script>',
      '<script src="demos.js" defer></script>',
      '</head></html>',
    ].join('\n');

    const scripts = extrairScriptsInlineExecutaveis(html);

    assert.equal(scripts.length, 4);
    assert.equal(scripts[0], SCRIPT_TEMA_EXEMPLO);
    assert.equal(scripts[1], 'const legado = 1;');
    assert.equal(scripts[2], 'export const x = 2;');
    assert.equal(scripts[3], 'const inline = 3;');
  });

  it('preserva strings contendo "<!--" dentro de <script> e aceita fechamento </script   > com espaços', () => {
    const html = [
      '<!-- <script>ignorar()</script> -->',
      '<script>const marcador = "<!-- inicio -->"; const fim = "-->";</script   >',
    ].join('\n');

    const scripts = extrairScriptsInlineExecutaveis(html);

    assert.equal(scripts.length, 1);
    assert.equal(scripts[0], 'const marcador = "<!-- inicio -->"; const fim = "-->";');
  });

  it('aceita páginas com JSON-LD e scripts externos sem exigir hash para eles', (t) => {
    const hashEsperado = calcularHashCsp(SCRIPT_TEMA_EXEMPLO);
    const dir = criarRepositorioTemporario(t, {
      'vercel.json': JSON.stringify(criarVercelValido([hashEsperado])),
      'index.html': [
        '<!DOCTYPE html><html><head>',
        `<script>${SCRIPT_TEMA_EXEMPLO}</script>`,
        '<script type="application/ld+json">{"@type":"WebSite"}</script>',
        '</head><body><script src="script.js"></script></body></html>',
      ].join('\n'),
    });

    const resultado = validarRepositorio(dir);

    assert.equal(resultado.valido, true);
    assert.deepEqual(resultado.erros, []);
  });
});

describe('Integridade das diretivas CSP e headers de segurança (RNF03)', () => {
  it('interpreta corretamente as diretivas de uma política CSP', () => {
    const diretivas = interpretarDiretivasCsp(
      "default-src 'self'; script-src 'self' 'sha256-abc='; object-src 'none'"
    );

    assert.deepEqual(diretivas.get('default-src'), ["'self'"]);
    assert.deepEqual(diretivas.get('script-src'), ["'self'", "'sha256-abc='"]);
    assert.deepEqual(diretivas.get('object-src'), ["'none'"]);
  });

  it("falha quando a CSP principal contém 'unsafe-inline' em script-src", () => {
    const vercel = criarVercelValido();
    vercel.headers[1].headers[0].value = "default-src 'self'; script-src 'self' 'unsafe-inline'";

    const resultado = validarConfiguracaoVercel(vercel);

    assert.equal(resultado.valido, false);
    assert.ok(resultado.erros.some((msg) => msg.includes('unsafe-inline')));
  });

  it("falha quando a CSP principal contém 'unsafe-eval' em script-src", () => {
    const vercel = criarVercelValido();
    vercel.headers[1].headers[0].value = "default-src 'self'; script-src 'self' 'unsafe-eval'";

    const resultado = validarConfiguracaoVercel(vercel);

    assert.equal(resultado.valido, false);
    assert.ok(resultado.erros.some((msg) => msg.includes('unsafe-eval')));
  });

  it("falha quando a CSP de /jogos/(.*) contém 'unsafe-inline' em script-src", () => {
    const vercel = criarVercelValido();
    vercel.headers[2].headers[0].value = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'";

    const resultado = validarConfiguracaoVercel(vercel);

    assert.equal(resultado.valido, false);
    assert.ok(resultado.erros.some((msg) => msg.includes('/jogos/') && msg.includes('unsafe-inline')));
  });

  it('falha quando algum header de segurança obrigatório está ausente', () => {
    const vercel = criarVercelValido();
    vercel.headers[0].headers = vercel.headers[0].headers.filter(
      (header) => header.key !== 'Strict-Transport-Security' && header.key !== 'Permissions-Policy'
    );

    const resultado = validarConfiguracaoVercel(vercel);

    assert.equal(resultado.valido, false);
    assert.ok(resultado.erros.some((msg) => msg.includes('Strict-Transport-Security')));
    assert.ok(resultado.erros.some((msg) => msg.includes('Permissions-Policy')));
  });

  it('falha quando há diretiva CSP duplicada no mesmo cabeçalho', () => {
    const vercel = criarVercelValido();
    vercel.headers[1].headers[0].value =
      "default-src 'self'; script-src 'self'; script-src 'self'; object-src 'none'";
    vercel.headers[2].headers[0].value =
      "default-src 'self'; default-src 'none'; script-src 'self' 'wasm-unsafe-eval'";

    const resultado = validarConfiguracaoVercel(vercel);

    assert.equal(resultado.valido, false);
    assert.ok(resultado.erros.some((msg) => msg.includes('duplicada') && msg.includes('script-src')));
    assert.ok(resultado.erros.some((msg) => msg.includes('duplicada') && msg.includes('default-src')));
  });

  it("falha quando script-src-elem ou script-src-attr contêm 'unsafe-inline' ou 'unsafe-eval' indevido", () => {
    const vercelPrincipal = criarVercelValido();
    vercelPrincipal.headers[1].headers[0].value =
      "default-src 'self'; script-src 'self'; script-src-elem 'self' 'unsafe-eval'; script-src-attr 'unsafe-inline'";
    const resPrincipal = validarConfiguracaoVercel(vercelPrincipal);

    assert.equal(resPrincipal.valido, false);
    assert.ok(resPrincipal.erros.some((msg) => msg.includes('script-src-elem') && msg.includes('unsafe-eval')));
    assert.ok(resPrincipal.erros.some((msg) => msg.includes('script-src-attr') && msg.includes('unsafe-inline')));

    const vercelJogos = criarVercelValido();
    vercelJogos.headers[2].headers[0].value =
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; script-src-elem 'self' 'unsafe-inline'";
    const resJogos = validarConfiguracaoVercel(vercelJogos);

    assert.equal(resJogos.valido, false);
    assert.ok(resJogos.erros.some((msg) => msg.includes('/jogos/') && msg.includes('script-src-elem') && msg.includes('unsafe-inline')));
  });
});

describe('Cache-Control de mídia, assets e jogos (RNF01/RNF03)', () => {
  it('aceita fixture válida com Cache-Control em /jogos/(.*), /assets/(.*) e /midia/(.*)', () => {
    const resultado = validarConfiguracaoVercel(criarVercelValido());

    assert.equal(resultado.valido, true, `Erros inesperados: ${resultado.erros.join('; ')}`);
    assert.deepEqual(resultado.erros, []);
  });

  it('falha quando falta regra ou header Cache-Control em /assets/(.*), /midia/(.*) ou /jogos/(.*)', () => {
    const semRegraMidia = criarVercelValido();
    semRegraMidia.headers = semRegraMidia.headers.filter((regra) => regra.source !== '/midia/(.*)');
    const resSemMidia = validarConfiguracaoVercel(semRegraMidia);
    assert.equal(resSemMidia.valido, false);
    assert.ok(resSemMidia.erros.some((msg) => msg.includes('/midia/(.*)') && msg.includes('RNF01')));

    const semHeaderAssets = criarVercelValido();
    semHeaderAssets.headers[3].headers = [];
    const resSemAssets = validarConfiguracaoVercel(semHeaderAssets);
    assert.equal(resSemAssets.valido, false);
    assert.ok(resSemAssets.erros.some((msg) => msg.includes('/assets/(.*)') && msg.includes('Cache-Control')));

    const semHeaderJogos = criarVercelValido();
    semHeaderJogos.headers[2].headers = [semHeaderJogos.headers[2].headers[0]];
    const resSemJogos = validarConfiguracaoVercel(semHeaderJogos);
    assert.equal(resSemJogos.valido, false);
    assert.ok(resSemJogos.erros.some((msg) => msg.includes('/jogos/(.*)') && msg.includes('Cache-Control')));
  });

  it('falha quando Cache-Control tem max-age < 86400, omite public ou inclui no-store', () => {
    const maxAgeBaixo = criarVercelValido();
    maxAgeBaixo.headers[3].headers[0].value = 'public, max-age=3600';
    const resMaxAge = validarConfiguracaoVercel(maxAgeBaixo);
    assert.equal(resMaxAge.valido, false);
    assert.ok(resMaxAge.erros.some((msg) => msg.includes('max-age') && msg.includes('RNF01')));

    const semPublic = criarVercelValido();
    semPublic.headers[4].headers[0].value = 'max-age=86400, stale-while-revalidate=604800';
    const resSemPublic = validarConfiguracaoVercel(semPublic);
    assert.equal(resSemPublic.valido, false);
    assert.ok(resSemPublic.erros.some((msg) => msg.includes('public') && msg.includes('RNF01')));

    const comNoStore = criarVercelValido();
    comNoStore.headers[2].headers[1].value = 'public, max-age=86400, no-store';
    const resNoStore = validarConfiguracaoVercel(comNoStore);
    assert.equal(resNoStore.valido, false);
    assert.ok(resNoStore.erros.some((msg) => msg.includes('no-store') && msg.includes('RNF01')));
  });

  it('falha quando /(.*) ou /((?!jogos/).*) define Cache-Control', () => {
    const cacheGlobal = criarVercelValido();
    cacheGlobal.headers[0].headers.push({ key: 'Cache-Control', value: 'public, max-age=86400' });
    const resGlobal = validarConfiguracaoVercel(cacheGlobal);
    assert.equal(resGlobal.valido, false);
    assert.ok(resGlobal.erros.some((msg) => msg.includes('/(.*)') && msg.includes('Cache-Control')));

    const cacheHtml = criarVercelValido();
    cacheHtml.headers[1].headers.push({ key: 'Cache-Control', value: 'public, max-age=86400' });
    const resHtml = validarConfiguracaoVercel(cacheHtml);
    assert.equal(resHtml.valido, false);
    assert.ok(resHtml.erros.some((msg) => msg.includes('/((?!jogos/).*)') && msg.includes('Cache-Control')));
  });

  it('falha quando regra não global redefine qualquer header de segurança obrigatório', () => {
    const headersSeguranca = [
      'Strict-Transport-Security',
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Referrer-Policy',
      'Cross-Origin-Opener-Policy',
      'Cross-Origin-Resource-Policy',
      'Permissions-Policy',
    ];

    for (const nomeHeader of headersSeguranca) {
      const vercel = criarVercelValido();
      vercel.headers[3].headers.push({ key: nomeHeader, value: 'valor-sobrescrito' });

      const resultado = validarConfiguracaoVercel(vercel);

      assert.equal(resultado.valido, false, `Deveria rejeitar redefinição de ${nomeHeader}`);
      assert.ok(
        resultado.erros.some((msg) => msg.includes(nomeHeader) && msg.includes('RNF03')),
        `Esperava erro citando ${nomeHeader} e RNF03, recebeu: ${resultado.erros.join('; ')}`,
      );
    }
  });

  it('falha quando regra fora de /((?!jogos/).*) e /jogos/(.*) declara Content-Security-Policy', () => {
    const cspEmAssets = criarVercelValido();
    cspEmAssets.headers[3].headers.push({ key: 'Content-Security-Policy', value: "default-src 'self'" });
    const resAssets = validarConfiguracaoVercel(cspEmAssets);
    assert.equal(resAssets.valido, false);
    assert.ok(resAssets.erros.some((msg) => msg.includes('/assets/(.*)') && msg.includes('Content-Security-Policy')));

    const cspGlobal = criarVercelValido();
    cspGlobal.headers[0].headers.push({ key: 'Content-Security-Policy', value: "default-src 'self'" });
    const resGlobal = validarConfiguracaoVercel(cspGlobal);
    assert.equal(resGlobal.valido, false);
    assert.ok(resGlobal.erros.some((msg) => msg.includes('/(.*)') && msg.includes('Content-Security-Policy')));
  });
});

describe('Privacidade — bloqueio de referências a Certificados/ e Imagens/ (RN05 / RNF04)', () => {
  it('detecta referência proibida em HTML e ignora comentários HTML', () => {
    const htmlComErro = [
      '<!-- pasta Certificados/ fica fora do deploy -->',
      '<a href="Certificados/diploma.pdf">Ver PDF</a>',
      '<img src="./Imagens/foto-pessoal.jpg" alt="">',
    ].join('\n');

    const achados = detectarReferenciasProibidas(htmlComErro, 'html');

    assert.equal(achados.length, 2);
    assert.equal(achados[0].linha, 2);
    assert.equal(achados[1].linha, 3);
  });

  it('detecta referência proibida em JS e ignora comentários explicativos e regexes com aspas', () => {
    const jsComComentarioSeguro = [
      '/* Certificados ficam só no computador (pasta Certificados/, ignorada pelo git). */',
      '// Nunca referenciar Imagens/ em produção',
      'function escapar(t) { return String(t).replace(/[&<>"\']/g, ""); }',
      'const link = "https://cursos.alura.com.br/certificate/123";',
    ].join('\n');

    const jsComReferenciaProibida = [
      '/* comentário seguro sobre Certificados/ */',
      'const doc = "Certificados/cambridge.pdf";',
      'const img = `./Imagens/${nome}.png`;',
    ].join('\n');

    assert.deepEqual(detectarReferenciasProibidas(jsComComentarioSeguro, 'js'), []);
    const achados = detectarReferenciasProibidas(jsComReferenciaProibida, 'js');
    assert.equal(achados.length, 2);
    assert.equal(achados[0].linha, 2);
    assert.equal(achados[1].linha, 3);
  });

  it('falha no validarRepositorio quando HTML ou JS de produção (raiz, js/, dados/) referencia pastas proibidas e ignora diretórios excluídos', (t) => {
    const hashEsperado = calcularHashCsp(SCRIPT_TEMA_EXEMPLO);
    const dir = criarRepositorioTemporario(t, {
      'vercel.json': JSON.stringify(criarVercelValido([hashEsperado])),
      'index.html': `<!DOCTYPE html><html><head><script>${SCRIPT_TEMA_EXEMPLO}</script></head><body><img src="Imagens/segredo.png"></body></html>`,
      'dados/certificados.js': 'export const arq = "Certificados/privado.pdf";',
      'js/modulo.js': '/* pasta Certificados/ ignorada */ export const ok = true;',
      'tests/fixture.js': 'const permitidoEmTeste = "Certificados/exemplo.pdf";',
      'scripts/helper.js': 'const permitidoEmScript = "Imagens/exemplo.png";',
      'docs/nota.html': '<a href="Certificados/nota.pdf">doc</a>',
    });

    const resultado = validarRepositorio(dir);

    assert.equal(resultado.valido, false);
    assert.ok(resultado.erros.some((msg) => msg.includes('index.html') && msg.includes('Imagens/')));
    assert.ok(resultado.erros.some((msg) => msg.includes('dados/certificados.js') && msg.includes('Certificados/')));
    assert.ok(!resultado.erros.some((msg) => msg.includes('js/modulo.js')));
    assert.ok(!resultado.erros.some((msg) => msg.includes('tests/')));
    assert.ok(!resultado.erros.some((msg) => msg.includes('scripts/')));
    assert.ok(!resultado.erros.some((msg) => msg.includes('docs/')));
  });
  it('detecta caminhos proibidos com URL-encoding (%2F / %5C) e comentários em CSS', () => {
    const htmlCodificado = '<a href="Certificados%2Fdiploma.pdf">PDF</a><img src="Imagens%5cfoto.jpg">';
    const css = [
      '/* Referência apenas em comentário: Imagens/privada.png e Certificados/a.pdf */',
      '.hero { background: url("Imagens/fundo.jpg"); }',
      '.doc { background: url("Certificados%2Fdoc.png"); }',
    ].join('\n');

    const achadosHtml = detectarReferenciasProibidas(htmlCodificado, 'html');
    const achadosCss = detectarReferenciasProibidas(css, 'css');

    assert.equal(achadosHtml.length, 2);
    assert.equal(achadosCss.length, 2);
    assert.equal(achadosCss[0].linha, 2);
    assert.equal(achadosCss[1].linha, 3);
  });

  it('audita CSS, midia/, jogos/carregar.js e HTML de jogos (exigindo 0 scripts inline em jogos/*/*.html)', (t) => {
    const hashEsperado = calcularHashCsp(SCRIPT_TEMA_EXEMPLO);
    const dir = criarRepositorioTemporario(t, {
      'vercel.json': JSON.stringify(criarVercelValido([hashEsperado])),
      'index.html': `<!DOCTYPE html><html><head><script>${SCRIPT_TEMA_EXEMPLO}</script></head></html>`,
      'style.css': '/* Imagens/ok-em-comentario.png */\nbody { background: url("Imagens/bg.png"); }',
      'css/extra.css': '.card { background: url("Certificados%2Fdoc.png"); }',
      'midia/terminais.js': 'export const cmd = "cat Certificados/segredo.pdf";',
      'jogos/carregar.js': 'const capa = "Imagens/capa.png";',
      'jogos/demo/index.html': '<!DOCTYPE html><html><body><script>alert(1)</script><img src="Imagens/x.png"></body></html>',
      'jogos/demo/jogo.js': 'var emscripten = "Certificados/ignorado-por-ser-bundle-emscripten.pdf";',
    });

    const resultado = validarRepositorio(dir);

    assert.equal(resultado.valido, false);
    assert.ok(resultado.erros.some((msg) => msg.includes('style.css') && msg.includes('Imagens/')));
    assert.ok(resultado.erros.some((msg) => msg.includes('css/extra.css') && msg.includes('Certificados%2F')));
    assert.ok(resultado.erros.some((msg) => msg.includes('midia/terminais.js') && msg.includes('Certificados/')));
    assert.ok(resultado.erros.some((msg) => msg.includes('jogos/carregar.js') && msg.includes('Imagens/')));
    assert.ok(resultado.erros.some((msg) => msg.includes('jogos/demo/index.html') && msg.includes('script inline')));
    assert.ok(resultado.erros.some((msg) => msg.includes('jogos/demo/index.html') && msg.includes('Imagens/')));
    assert.ok(!resultado.erros.some((msg) => msg.includes('jogos/demo/jogo.js')));
  });
});

describe('Limites de manutenibilidade — arquivos modulares <= 400 linhas (RNF07)', () => {
  it('falha quando um arquivo em js/, css/, dados/ ou scripts/ ultrapassa 400 linhas e aceita exatamente 400 linhas', (t) => {
    const hashEsperado = calcularHashCsp(SCRIPT_TEMA_EXEMPLO);
    const exatamente400 = `${Array.from({ length: 400 }, (_, i) => `const l${i} = ${i};`).join('\n')}\n`;
    const acima401 = `${Array.from({ length: 401 }, (_, i) => `const l${i} = ${i};`).join('\n')}\n`;
    const dir = criarRepositorioTemporario(t, {
      'vercel.json': JSON.stringify(criarVercelValido([hashEsperado])),
      'index.html': `<!DOCTYPE html><html><head><script>${SCRIPT_TEMA_EXEMPLO}</script></head></html>`,
      'js/ok.js': exatamente400,
      'js/grande.js': acima401,
      'css/grande.css': `${Array.from({ length: 401 }, (_, i) => `.c${i} { color: #fff; }`).join('\n')}\n`,
    });

    const resultado = validarRepositorio(dir);

    assert.equal(resultado.valido, false);
    assert.ok(!resultado.erros.some((msg) => msg.includes('js/ok.js')));
    assert.ok(resultado.erros.some((msg) => msg.includes('RNF07') && msg.includes('js/grande.js') && msg.includes('401')));
    assert.ok(resultado.erros.some((msg) => msg.includes('RNF07') && msg.includes('css/grande.css') && msg.includes('401')));
  });
});

describe('Validação real do repositório atual', () => {
  it('passa com 0 erros no repositório do portfólio', () => {
    const resultado = validarRepositorio(DIRETORIO_RAIZ_PROJETO);

    assert.equal(resultado.valido, true, `Erros inesperados: ${resultado.erros.join('\n')}`);
    assert.deepEqual(resultado.erros, []);
    assert.ok(resultado.arquivosHtmlVerificados >= 7, 'Deve verificar os 5 HTMLs da raiz e os 2 HTMLs de jogos');
    assert.ok(resultado.arquivosCssVerificados >= 1, 'Deve verificar style.css / css/**');
    assert.ok(resultado.arquivosJsVerificados >= 7, 'Deve verificar scripts da raiz, midia/ e jogos/carregar.js');
  });
});
