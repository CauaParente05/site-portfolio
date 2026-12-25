import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PERFIL } from '../dados/perfil.js';
import { PROJETOS } from '../dados/projetos.js';
import { calcularTodasMetricas } from '../js/metricas.js';
import {
  calcularHashCsp,
  extrairScriptsInlineExecutaveis,
  validarConfiguracaoVercel,
} from '../scripts/verificar-csp.mjs';
import {
  construirHtml,
  montarHtmlPaginas,
  normalizarLF,
  verificarSincroniaHtml,
} from '../scripts/build-html.mjs';

const DIRETORIO_RAIZ_PROJETO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROTAS_ESPERADAS = [
  'index.html',
  'portfolio.html',
  'certificados.html',
  'biografia.html',
  'curriculo.html',
  '404.html',
];
const ARTEFATOS_BUILD_ESPERADOS = [...ROTAS_ESPERADAS, 'robots.txt', 'sitemap.xml', 'css/site.min.css'];

function criarDiretorioTemporario(t, prefixo = 'build-html-') {
  const diretorio = fs.mkdtempSync(path.join(os.tmpdir(), prefixo));
  t.after(() => {
    fs.rmSync(diretorio, { recursive: true, force: true });
  });
  return diretorio;
}

function copiarTemplatesParaTemporario(diretorioDestino) {
  fs.cpSync(path.join(DIRETORIO_RAIZ_PROJETO, 'css'), path.join(diretorioDestino, 'css'), { recursive: true });
  fs.cpSync(path.join(DIRETORIO_RAIZ_PROJETO, 'src'), path.join(diretorioDestino, 'src'), {
    recursive: true,
  });
}

function extrairBlocoMenu(html) {
  const match = /<ul class="menu" id="menu">([\s\S]*?)<\/ul>/i.exec(html);
  assert.ok(match, 'Bloco <ul class="menu" id="menu"> deve existir no HTML gerado');
  return match[1];
}

describe('Normalização LF e montagem determinística de HTML (Task 1.3)', () => {
  it('antecipa a primeira capa do catálogo apenas em Projetos', () => {
    const primeiro = PROJETOS.toSorted((a, b) => b.data.localeCompare(a.data) || a.titulo.localeCompare(b.titulo, 'pt-BR'))[0];
    for (const [rota, html] of montarHtmlPaginas()) {
      const capas = [...html.matchAll(/<link rel="preload" as="image" href="([^"]+)"/g)].map(item => item[1]);
      assert.deepEqual(capas, rota === 'portfolio.html' ? [primeiro.demos[0].capa] : rota === 'index.html' ? ['assets/foto.webp'] : []);
      assert.equal(html.includes('rel="preload" href="assets/geist.woff2" as="font"'), rota !== 'portfolio.html');
    }
  });

  it('normaliza CRLF e CR para LF', () => {
    assert.equal(normalizarLF('a\r\nb\rc\n'), 'a\nb\nc\n');
  });

  it('gera as 6 páginas de forma determinística, apenas em LF e sem placeholders residuais', () => {
    const primeiraExecucao = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ_PROJETO });
    const segundaExecucao = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ_PROJETO });

    assert.deepEqual([...primeiraExecucao.keys()], ROTAS_ESPERADAS);

    for (const rota of ROTAS_ESPERADAS) {
      const html1 = primeiraExecucao.get(rota);
      const html2 = segundaExecucao.get(rota);

      assert.equal(html1, html2, `Geração de ${rota} deve ser determinística`);
      assert.ok(!html1.includes('\r'), `${rota} não pode conter CR/CRLF`);
      assert.ok(html1.endsWith('\n'), `${rota} deve terminar com quebra de linha LF`);
      assert.doesNotMatch(html1, /\{\{[^{}]+\}\}/, `${rota} não pode manter placeholders {{...}}`);
      assert.match(
        html1,
        /^<!DOCTYPE html>\n<!-- Gerado por scripts\/build-html\.mjs a partir de src\/ — edite os templates em src\/ e rode npm run build\. -->\n<html /,
        `${rota} deve trazer o comentário de aviso logo após <!DOCTYPE html>`
      );
    }
  });

  it('lança erro explícito quando resta algum placeholder não substituído no template', (t) => {
    const dirTemp = criarDiretorioTemporario(t);
    copiarTemplatesParaTemporario(dirTemp);
    const pagina404 = path.join(dirTemp, 'src', 'paginas', '404.html');
    fs.appendFileSync(pagina404, '\n<p>{{PLACEHOLDER_INEXISTENTE}}</p>\n', 'utf8');

    assert.throws(
      () => montarHtmlPaginas({ diretorioRaiz: dirTemp }),
      /PLACEHOLDER_INEXISTENTE/,
      'Deve acusar placeholder não resolvido'
    );
  });
});

describe('Injeção de métricas, ano do rodapé e navegação ativa (RN08, RN09)', () => {
  it('injeta os contadores exatos de calcularTodasMetricas() em index.html e certificados.html', () => {
    const { numeros } = calcularTodasMetricas();
    const paginas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ_PROJETO });
    const indexHtml = paginas.get('index.html');
    const certHtml = paginas.get('certificados.html');

    assert.equal(numeros.total, 21);
    assert.equal(numeros.equipe, 8);
    assert.equal(numeros.certificados, 18);
    assert.equal(numeros.horas, 132);
    assert.equal(numeros.emissores, 9);

    assert.ok(!indexHtml.includes('data-total-projetos'), 'A ação não deve repetir o total da lista');
    assert.ok(indexHtml.includes(`<strong data-numero="total" data-contar>${numeros.total}</strong>`));
    assert.ok(indexHtml.includes(`<strong data-numero="equipe" data-contar>${numeros.equipe}</strong>`));
    assert.ok(indexHtml.includes(`<strong data-numero="certificados" data-contar>${numeros.certificados}</strong>`));
    assert.ok(indexHtml.includes(`<span data-numero="horas" data-contar>${numeros.horas}</span>`));

    assert.ok(certHtml.includes(`<strong data-numero="certificados" data-contar>${numeros.certificados}</strong>`));
    assert.ok(certHtml.includes(`<span data-numero="horas" data-contar>${numeros.horas}</span>`));
    assert.ok(certHtml.includes(`<strong data-numero="emissores" data-contar>${numeros.emissores}</strong>`));

    for (const rota of ROTAS_ESPERADAS) {
      const html = paginas.get(rota);
      assert.ok(
        html.includes(`<span data-ano>${PERFIL.anoRodape}</span>`),
        `${rota} deve exibir PERFIL.anoRodape no rodapé`
      );
    }
  });

  for (const [lista, chaves] of [['destaques', ['total', 'equipe']], ['certificados-destaque', ['certificados', 'horas']]]) {
    it(`mantém os totais dinâmicos junto a #${lista}, inclusive sem JavaScript`, () => {
      const metricas = calcularTodasMetricas({
        projetos: [{ emEquipe: true }, {}],
        certificados: [{ horas: 7.5, cursos: [{}, {}] }],
      });
      const html = montarHtmlPaginas({ metricas }).get('index.html');
      const secao = html.split('</section>').find(trecho => trecho.includes(`id="${lista}"`));
      const totais = [...secao.matchAll(/data-numero="(\w+)" data-contar>(\d+)</g)];
      assert.deepEqual(totais.map(([, chave, valor]) => [chave, Number(valor)]),
        chaves.map(chave => [chave, metricas.numeros[chave]]));
      assert.equal(html.match(/data-contar/g).length, 4);
    });
  }

  it('marca aria-current="page" exclusivamente na rota ativa e em nenhuma na 404.html', () => {
    const paginas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ_PROJETO });
    const linksEsperados = {
      'index.html': 'href="index.html" aria-current="page"',
      'portfolio.html': 'href="portfolio.html" aria-current="page"',
      'certificados.html': 'href="certificados.html" aria-current="page"',
      'biografia.html': 'href="biografia.html" aria-current="page"',
      'curriculo.html': 'href="curriculo.html" aria-current="page"',
      '404.html': null,
    };

    for (const [rota, trechoEsperado] of Object.entries(linksEsperados)) {
      const menu = extrairBlocoMenu(paginas.get(rota));
      const ocorrencias = menu.match(/aria-current="page"/g) ?? [];
      if (trechoEsperado === null) {
        assert.equal(ocorrencias.length, 0, '404.html não deve ter link ativo no menu');
      } else {
        assert.equal(ocorrencias.length, 1, `${rota} deve ter exatamente 1 link ativo no menu`);
        assert.ok(menu.includes(trechoEsperado), `${rota} deve marcar ${trechoEsperado}`);
      }
    }
  });
});

describe('Estilos extras, selo de disponibilidade e página de currículo (F2, RN03, RN04, RN05)', () => {
  it('inclui css/curriculo.css após css/site.min.css apenas em curriculo.html', () => {
    const paginas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ_PROJETO });
    const linkCurriculo = '<link rel="stylesheet" href="css/curriculo.css">';
    const linkComum = '<link rel="stylesheet" href="css/site.min.css">';

    for (const [rota, html] of paginas.entries()) {
      assert.equal(html.match(/<link rel="stylesheet"/g)?.length, rota === 'curriculo.html' ? 2 : 1);
      assert.ok(html.includes(linkComum));
      if (rota === 'curriculo.html') {
        const posComum = html.indexOf(linkComum);
        const posCurriculo = html.indexOf(linkCurriculo);
        assert.ok(posComum !== -1, 'curriculo.html deve incluir css/site.min.css');
        assert.ok(posCurriculo !== -1, 'curriculo.html deve incluir css/curriculo.css');
        assert.ok(
          posCurriculo > posComum,
          'css/curriculo.css deve ser carregado após css/site.min.css',
        );
      } else {
        assert.ok(!html.includes(linkCurriculo), `${rota} não deve incluir css/curriculo.css`);
      }
    }
  });

  it('injeta selo de disponibilidade no Hero e em Contato e omite quando disponibilidade.ativa === false', () => {
    const paginasAtivas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ_PROJETO });
    const indexAtivo = paginasAtivas.get('index.html');
    const curriculoAtivo = paginasAtivas.get('curriculo.html');

    const matchHero = /<section class="hero"[\s\S]*?<\/section>/i.exec(indexAtivo);
    const matchContato = /<section class="contato" id="contato"[\s\S]*?<\/section>/i.exec(indexAtivo);
    assert.ok(matchHero, 'index.html deve conter seção Hero');
    assert.ok(matchContato, 'index.html deve conter seção Contato');

    assert.ok(matchHero[0].includes('data-disponibilidade'), 'Hero deve renderizar selo de disponibilidade');
    assert.ok(matchHero[0].includes(PERFIL.disponibilidade.texto), 'Hero deve exibir PERFIL.disponibilidade.texto');
    assert.ok(matchContato[0].includes('data-disponibilidade'), 'Contato deve renderizar selo de disponibilidade');
    assert.ok(
      matchContato[0].includes(PERFIL.disponibilidade.texto),
      'Contato deve exibir PERFIL.disponibilidade.texto',
    );
    assert.ok(curriculoAtivo.includes('data-disponibilidade'), 'curriculo.html deve exibir selo quando ativa');

    const perfilInativo = {
      ...PERFIL,
      disponibilidade: { ...PERFIL.disponibilidade, ativa: false },
    };
    const paginasInativas = montarHtmlPaginas({
      diretorioRaiz: DIRETORIO_RAIZ_PROJETO,
      perfil: perfilInativo,
    });
    const abertura = paginasInativas.get('index.html').split('</section>')[0].split('<main').at(-1);
    assert.doesNotMatch(abertura, /estágio/i);
    assert.match(abertura, /sistemas|shell|jogos/i);
    assert.ok(
      !paginasInativas.get('index.html').includes('data-disponibilidade'),
      'index.html não deve renderizar data-disponibilidade quando ativa === false',
    );
    assert.ok(
      !paginasInativas.get('curriculo.html').includes('data-disponibilidade'),
      'curriculo.html não deve renderizar data-disponibilidade quando ativa === false',
    );
  });

  it('renderiza curriculo.html com heading principal, 4 destaques, código privado (RN03) e nota de privacidade (RN05)', () => {
    const paginas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ_PROJETO });
    const curriculoHtml = paginas.get('curriculo.html');
    const destaques = PROJETOS.filter((projeto) => projeto.destaque === true);

    assert.equal(destaques.length, 4, 'Catálogo deve ter 4 projetos em destaque');
    assert.ok(curriculoHtml.includes('<h1 class="cv-nome" id="cv-nome">'), 'Deve conter heading principal #cv-nome');

    for (const projeto of destaques) {
      assert.ok(
        curriculoHtml.includes(projeto.titulo),
        `curriculo.html deve incluir o projeto em destaque "${projeto.titulo}"`,
      );
    }

    const blocosProjeto = [...curriculoHtml.matchAll(/<li class="cv-projeto">[\s\S]*?<\/li>/gi)].map((m) => m[0]);
    const blocoCesar = blocosProjeto.find((bloco) => bloco.includes('CESAR 30 anos'));
    assert.ok(blocoCesar, 'curriculo.html deve listar o bloco do projeto CESAR 30 anos');
    assert.ok(blocoCesar.includes('Código privado'), 'CESAR 30 anos deve exibir "Código privado" (RN03)');
    assert.ok(!blocoCesar.includes('<a href='), 'CESAR 30 anos não pode renderizar link de repositório (RN03)');

    assert.ok(
      curriculoHtml.includes(PERFIL.curriculo.notaPrivacidade),
      'curriculo.html deve conter a nota de privacidade (RN05)',
    );
  });
});

describe('Compatibilidade com hash SHA-256 da CSP (RN12)', () => {
  it('mantém o script inline gerado com hash idêntico ao configurado em vercel.json', () => {
    const configuracaoVercel = JSON.parse(
      fs.readFileSync(path.join(DIRETORIO_RAIZ_PROJETO, 'vercel.json'), 'utf8')
    );
    const { hashesEsperados } = validarConfiguracaoVercel(configuracaoVercel);
    assert.ok(hashesEsperados.length > 0, 'vercel.json deve declarar ao menos um hash SHA-256');

    const conjuntoEsperados = new Set(hashesEsperados);
    const paginas = montarHtmlPaginas({ diretorioRaiz: DIRETORIO_RAIZ_PROJETO });

    for (const [rota, html] of paginas.entries()) {
      const scriptsInline = extrairScriptsInlineExecutaveis(html);
      assert.equal(scriptsInline.length, 1, `${rota} deve possuir exatamente 1 script inline executável`);
      const hash = calcularHashCsp(scriptsInline[0]);
      assert.ok(
        conjuntoEsperados.has(hash),
        `Hash de ${rota} (${hash}) deve bater com vercel.json (${hashesEsperados.join(', ')})`
      );
    }
  });
});

describe('Escrita em disco e verificação de sincronia (construirHtml / verificarSincroniaHtml)', () => {
  it('passa quando todos os HTMLs, robots.txt e sitemap.xml estão sincronizados e tolera CRLF em disco', (t) => {
    const dirTemp = criarDiretorioTemporario(t);
    copiarTemplatesParaTemporario(dirTemp);

    const resultadoBuild = construirHtml({ diretorioRaiz: dirTemp, diretorioSaida: dirTemp });
    assert.deepEqual(resultadoBuild.arquivosGerados, ARTEFATOS_BUILD_ESPERADOS);

    const sincroniaLF = verificarSincroniaHtml({ diretorioRaiz: dirTemp, diretorioSaida: dirTemp });
    assert.equal(sincroniaLF.sincronizado, true);
    assert.deepEqual(sincroniaLF.erros, []);
    assert.equal(sincroniaLF.arquivosVerificados, ARTEFATOS_BUILD_ESPERADOS.length);

    // Simula checkout Windows convertendo um arquivo em disco para CRLF
    const caminhoIndex = path.join(dirTemp, 'index.html');
    const conteudoLF = fs.readFileSync(caminhoIndex, 'utf8');
    fs.writeFileSync(caminhoIndex, conteudoLF.replace(/\n/g, '\r\n'), 'utf8');

    const sincroniaCRLF = verificarSincroniaHtml({ diretorioRaiz: dirTemp, diretorioSaida: dirTemp });
    assert.equal(sincroniaCRLF.sincronizado, true, 'CRLF em disco não deve gerar falso positivo');
    assert.deepEqual(sincroniaCRLF.erros, []);
  });

  it('preserva os URLs relativos e detecta edições de CSS pendentes de build', (t) => {
    const raiz = criarDiretorioTemporario(t);
    copiarTemplatesParaTemporario(raiz);
    construirHtml({ diretorioRaiz: raiz });
    const css = fs.readFileSync(path.join(raiz, 'css/site.min.css'), 'utf8');
    assert.ok(css.includes("url('../assets/geist.woff2')"));
    assert.ok(css.includes('data:image/svg+xml'));
    fs.appendFileSync(path.join(raiz, 'css/base.css'), '.exemplo { color: red; }');
    const resultado = verificarSincroniaHtml({ diretorioRaiz: raiz });
    assert.equal(resultado.sincronizado, false);
    assert.match(resultado.erros[0], /site\.min\.css/);
  });

  it('falha com diagnóstico claro quando um HTML ou arquivo SEO em disco diverge ou está ausente', (t) => {
    const dirTemp = criarDiretorioTemporario(t);
    copiarTemplatesParaTemporario(dirTemp);
    construirHtml({ diretorioRaiz: dirTemp, diretorioSaida: dirTemp });

    const caminhoPortfolio = path.join(dirTemp, 'portfolio.html');
    fs.appendFileSync(caminhoPortfolio, '<!-- alteracao manual -->\n', 'utf8');
    fs.unlinkSync(path.join(dirTemp, '404.html'));
    fs.unlinkSync(path.join(dirTemp, 'sitemap.xml'));

    const resultado = verificarSincroniaHtml({ diretorioRaiz: dirTemp, diretorioSaida: dirTemp });

    assert.equal(resultado.sincronizado, false);
    assert.ok(
      resultado.erros.some((erro) => erro.includes('portfolio.html')),
      `Esperava erro citando portfolio.html, recebeu: ${resultado.erros.join('; ')}`
    );
    assert.ok(
      resultado.erros.some((erro) => erro.includes('404.html')),
      `Esperava erro citando 404.html ausente, recebeu: ${resultado.erros.join('; ')}`
    );
    assert.ok(
      resultado.erros.some((erro) => erro.includes('sitemap.xml')),
      `Esperava erro citando sitemap.xml ausente, recebeu: ${resultado.erros.join('; ')}`
    );
  });
});
