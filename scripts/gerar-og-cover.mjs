import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

import { PERFIL } from '../dados/perfil.js';
import { escapar } from '../js/utils.js';

const DIRETORIO_RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const LARGURA_OG = 1200;
export const ALTURA_OG = 630;
export const TAMANHO_MAXIMO_BYTES = 300 * 1024;
export const CAMINHO_OG_PADRAO = path.join(DIRETORIO_RAIZ, 'assets', 'og-cover.png');

const DOMINIO_PADRAO = new URL(PERFIL.contato.portfolio).host;
const EYEBROW_PADRAO = 'PORTFÓLIO · CIÊNCIA DA COMPUTAÇÃO · CESAR SCHOOL';
const SUBTITULO_PADRAO = 'Back-end, dados, sistemas em C, web e jogos.';

/**
 * Monta o documento HTML autocontido e offline para renderização da imagem Open Graph (F4, RNF05).
 * Usa exclusivamente fontes de sistema (Georgia itálico, Consolas e Segoe UI) sem requisições externas.
 *
 * @param {object} [opcoes] Configurações textuais opcionais do banner.
 * @param {string} [opcoes.eyebrow] Linha superior em caixa alta.
 * @param {string} [opcoes.subtitulo] Frase de posicionamento abaixo do nome.
 * @param {string} [opcoes.dominio] Domínio público exibido no rodapé.
 * @returns {string} HTML completo pronto para `page.setContent()`.
 */
export function gerarHtmlOgCover(opcoes = {}) {
  const eyebrow = escapar(opcoes.eyebrow ?? EYEBROW_PADRAO);
  const subtitulo = escapar(opcoes.subtitulo ?? SUBTITULO_PADRAO);
  const dominio = escapar(opcoes.dominio ?? DOMINIO_PADRAO);

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${LARGURA_OG}px;
      height: ${ALTURA_OG}px;
      overflow: hidden;
      background-color: #09080c;
      color: #eceaf2;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    }
    .canvas-og {
      position: relative;
      width: 100%;
      height: 100%;
      padding: 68px 72px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background:
        radial-gradient(ellipse 72% 68% at 86% 14%, rgba(157, 120, 255, 0.24) 0%, rgba(74, 47, 140, 0.08) 45%, transparent 72%),
        radial-gradient(ellipse 58% 60% at 12% 96%, rgba(74, 47, 140, 0.28) 0%, transparent 68%),
        #09080c;
    }
    .moldura {
      position: absolute;
      inset: 28px;
      border: 1px solid rgba(236, 233, 245, 0.11);
      border-radius: 20px;
      pointer-events: none;
    }
    .moldura::before {
      content: '';
      position: absolute;
      top: -1px;
      left: 72px;
      width: 180px;
      height: 1px;
      background: linear-gradient(90deg, rgba(157, 120, 255, 0.8), transparent);
    }
    .topo {
      position: relative;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .ponto {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #9d78ff;
      flex-shrink: 0;
    }
    .eyebrow {
      font-family: Consolas, 'Courier New', monospace;
      font-size: 16px;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      color: #b7b1c8;
    }
    .centro {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .nome {
      font-family: Georgia, 'Times New Roman', serif;
      font-style: italic;
      font-weight: 400;
      font-size: 112px;
      line-height: 1.02;
      letter-spacing: -0.02em;
      color: #eceaf2;
    }
    .nome-acento {
      color: #9d78ff;
    }
    .subtitulo {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      font-size: 30px;
      font-weight: 400;
      line-height: 1.35;
      color: #c8c3d6;
      max-width: 860px;
    }
    .rodape {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 24px;
      border-top: 1px solid rgba(236, 233, 245, 0.1);
    }
    .dominio {
      font-family: Consolas, 'Courier New', monospace;
      font-size: 18px;
      letter-spacing: 0.02em;
      color: #eceaf2;
    }
    .monograma {
      width: 44px;
      height: 44px;
      border-radius: 11px;
      background: #09080c;
      border: 1px solid rgba(157, 120, 255, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: Georgia, 'Times New Roman', serif;
      font-style: italic;
      font-size: 30px;
      line-height: 1;
      padding-bottom: 4px;
      color: #9d78ff;
    }
  </style>
</head>
<body>
  <div class="canvas-og">
    <div class="moldura" aria-hidden="true"></div>
    <header class="topo">
      <span class="ponto" aria-hidden="true"></span>
      <p class="eyebrow">${eyebrow}</p>
    </header>
    <main class="centro">
      <h1 class="nome">Cauã <span class="nome-acento">Parente</span></h1>
      <p class="subtitulo">${subtitulo}</p>
    </main>
    <footer class="rodape">
      <span class="dominio">${dominio}</span>
      <span class="monograma" aria-hidden="true">c</span>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Gera de forma determinística e offline a imagem Open Graph PNG (`1200x630`, <= 300 KB) via Chromium/Playwright (F4, RNF05).
 *
 * @param {object} [opcoes] Opções de saída e texto do banner.
 * @param {string} [opcoes.caminhoSaida] Caminho absoluto ou relativo do arquivo PNG gerado.
 * @param {string} [opcoes.eyebrow] Texto superior em caixa alta.
 * @param {string} [opcoes.subtitulo] Subtítulo descritivo.
 * @param {string} [opcoes.dominio] Domínio exibido no rodapé.
 * @returns {Promise<{ caminho: string, largura: number, altura: number, bytes: number }>} Metadados do arquivo gerado.
 * @throws {Error} Quando o PNG ultrapassar o limite de 300 KB.
 */
export async function gerarImagemOgCover(opcoes = {}) {
  const caminhoSaida = path.resolve(opcoes.caminhoSaida ?? CAMINHO_OG_PADRAO);
  fs.mkdirSync(path.dirname(caminhoSaida), { recursive: true });

  const html = gerarHtmlOgCover(opcoes);
  const navegador = await chromium.launch({ headless: true });

  try {
    const contexto = await navegador.newContext({
      viewport: { width: LARGURA_OG, height: ALTURA_OG },
      deviceScaleFactor: 1,
    });
    const pagina = await contexto.newPage();
    await pagina.setContent(html, { waitUntil: 'load' });
    await pagina.screenshot({ path: caminhoSaida, type: 'png' });
  } finally {
    await navegador.close();
  }

  const estatisticas = fs.statSync(caminhoSaida);
  if (estatisticas.size > TAMANHO_MAXIMO_BYTES) {
    throw new Error(
      `Banner OG excedeu o limite de ${TAMANHO_MAXIMO_BYTES} bytes (gerado: ${estatisticas.size} bytes).`
    );
  }

  return {
    caminho: caminhoSaida,
    largura: LARGURA_OG,
    altura: ALTURA_OG,
    bytes: estatisticas.size,
  };
}

const ehExecucaoDireta =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (ehExecucaoDireta) {
  const resultado = await gerarImagemOgCover();
  const kb = (resultado.bytes / 1024).toFixed(1);
  console.log(
    `Banner OG gerado em ${path.relative(DIRETORIO_RAIZ, resultado.caminho)} ` +
      `(${resultado.largura}x${resultado.altura}, ${kb} KB / ${resultado.bytes} bytes).`
  );
}
