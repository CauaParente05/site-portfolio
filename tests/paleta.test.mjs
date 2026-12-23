import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { PROJETOS } from '../dados/projetos.js';
import { CERTIFICADOS } from '../dados/certificados.js';
import { PERFIL } from '../dados/perfil.js';
import {
  CATEGORIAS_PALETA,
  agruparResultadosPaleta,
  buscarNaPaleta,
  calcularProximoIndice,
  criarIndicePaleta,
} from '../js/paleta-logica.js';

describe('CATEGORIAS_PALETA', () => {
  it('expõe os 4 rótulos canônicos e permanece imutável', () => {
    assert.deepEqual(CATEGORIAS_PALETA, {
      acoes: 'Ações rápidas',
      projetos: 'Projetos',
      tecnologias: 'Tecnologias',
      certificados: 'Certificados',
    });
    assert.equal(Object.isFrozen(CATEGORIAS_PALETA), true);
  });
});

describe('criarIndicePaleta (F3, RN03, RN05, RN06, RN07, RN11)', () => {
  it('gera índice unificado imutável, com IDs únicos e todas as ações rápidas obrigatórias', () => {
    const indice = criarIndicePaleta();
    const porId = new Map(indice.map((item) => [item.id, item]));

    assert.equal(Object.isFrozen(indice), true, 'array do índice deve ser imutável');
    assert.equal(porId.size, indice.length, 'todos os IDs do índice devem ser únicos');

    for (const item of indice) {
      assert.equal(Object.isFrozen(item), true);
      assert.equal(Object.isFrozen(item.acao), true);
      assert.ok(Object.hasOwn(CATEGORIAS_PALETA, item.categoria));
      assert.equal(typeof item.titulo, 'string');
      assert.equal(typeof item.subtitulo, 'string');
      assert.equal(typeof item.icone, 'string');
      assert.equal(typeof item.destaque, 'boolean');
      assert.equal(typeof item.palavrasChave, 'string');
      assert.equal(typeof item.tituloNormalizado, 'string');
    }

    const acoesEsperadas = [
      ['acao:tema', { tipo: 'comando', comando: 'alternarTema' }, 'T', true, 'i-sol'],
      ['acao:movimento', { tipo: 'comando', comando: 'alternarMovimento' }, 'A', true, 'i-pausar'],
      ['acao:email', { tipo: 'comando', comando: 'copiarEmail' }, null, true, 'i-copiar'],
      ['acao:curriculo', { tipo: 'navegar', url: 'curriculo.html' }, null, true, 'i-imprimir'],
      ['acao:portfolio', { tipo: 'navegar', url: 'portfolio.html' }, null, true, 'i-camadas'],
      ['acao:inicio', { tipo: 'navegar', url: 'index.html' }, null, false, 'i-seta'],
      ['acao:certificados', { tipo: 'navegar', url: 'certificados.html' }, null, false, 'i-selo'],
      ['acao:biografia', { tipo: 'navegar', url: 'biografia.html' }, null, false, 'i-usuario'],
      ['acao:atalhos', { tipo: 'comando', comando: 'abrirAtalhos' }, '?', false, 'i-teclado'],
    ];

    for (const [id, acao, atalho, destaque, icone] of acoesEsperadas) {
      const item = porId.get(id);
      assert.ok(item, `ação obrigatória ausente: ${id}`);
      assert.deepEqual(item.acao, acao);
      assert.equal(item.atalho, atalho);
      assert.equal(item.destaque, destaque);
      assert.equal(item.icone, icone);
    }
    assert.equal(porId.get('acao:email')?.subtitulo, PERFIL.contato.email);

    const acoesDemo = indice.filter(
      (item) => item.categoria === 'acoes' && item.acao.tipo === 'demo',
    );
    const slugsDemo = acoesDemo.map((item) => item.acao.slug);
    assert.ok(slugsDemo.includes('revitaliza-recife'));
    assert.ok(slugsDemo.includes('metroid-leveling'));
    assert.ok(acoesDemo.every((demo) => typeof demo.acao.url === 'string' && demo.acao.url !== '#'));
  });

  for (const [movimento, titulo, icone] of [
    ['completo', 'Reduzir animações', 'i-pausar'],
    ['reduzido', 'Ativar todas as animações', 'i-play'],
  ]) {
    it(`oferece a ação inversa ao modo ${movimento}, inclusive na busca sem acentos`, () => {
      const indice = criarIndicePaleta({ movimento });
      const acoes = buscarNaPaleta(indice, 'animacoes').filter((item) => item.id === 'acao:movimento');
      assert.deepEqual(acoes.map((item) => [item.titulo, item.icone]), [[titulo, icone]]);
    });
  }

  it('indexa todos os projetos preservando slug health-sec, deep-link e estudo de caso', () => {
    const indice = criarIndicePaleta();
    const projetos = indice.filter((item) => item.categoria === 'projetos');

    assert.equal(projetos.length, PROJETOS.length);

    const healthSec = projetos.find((item) => item.acao.slug === 'health-sec');
    assert.ok(healthSec, 'deve preservar slug explícito health-sec');
    assert.deepEqual(healthSec.acao, {
      tipo: 'projeto',
      slug: 'health-sec',
      temEstudoDeCaso: true,
      temDemo: true,
      url: 'portfolio.html?projeto=health-sec',
    });
    assert.equal(healthSec.destaque, true);

    const praticaFastApi = projetos.find((item) => item.acao.slug === 'pratica-fastapi');
    assert.deepEqual(praticaFastApi?.acao, {
      tipo: 'projeto',
      slug: 'pratica-fastapi',
      temEstudoDeCaso: false,
      temDemo: true,
      url: 'portfolio.html?q=Pr%C3%A1tica%20FastAPI',
    });
    assert.equal(praticaFastApi?.destaque, false);
  });

  it('nunca expõe repo de projetos privados (RN03) nem URLs inseguras de demo (RN11)', () => {
    const projetosMock = [
      {
        titulo: 'Projeto Confidencial',
        descricao: 'Sistema interno privado.',
        contexto: 'Parceiro',
        categoria: 'jogos',
        privado: true,
        repo: 'https://github.com/org-privada/repo-secreto',
        demos: [{ tipo: 'jogo', rotulo: 'Jogar', src: 'javascript:alert(1)' }],
        tags: ['Unity', 'C#'],
      },
    ];

    const indice = criarIndicePaleta({ projetos: projetosMock, certificados: [], perfil: PERFIL });
    const serializado = JSON.stringify(indice);

    assert.equal(serializado.includes('repo-secreto'), false);
    assert.equal(serializado.includes('org-privada'), false);
    assert.equal(serializado.includes('javascript:'), false);
    assert.equal(indice.filter((item) => item.acao.tipo === 'demo').length, 0);

    const indiceComQuery = criarIndicePaleta({
      projetos: [
        {
          titulo: 'Demo Query',
          descricao: 'Demo externa com parâmetros.',
          contexto: 'Teste',
          categoria: 'web',
          demos: [{ tipo: 'site', rotulo: 'Jogar', src: 'https://demo.exemplo/?a=1&b=2' }],
          tags: ['Web'],
        },
      ],
      certificados: [],
      perfil: PERFIL,
    });
    const acaoDemo = indiceComQuery.find((item) => item.acao.tipo === 'demo');
    assert.equal(acaoDemo?.acao.url, 'https://demo.exemplo/?a=1&b=2');
  });

  it('deduplica tecnologias por normalização, conta projetos corretamente e ignora tags inválidas', () => {
    const projetosMock = [
      { titulo: 'Projeto A', descricao: 'API A', contexto: 'Estudo', categoria: 'web', tags: ['MySQL', 'C#', 'MySQL', '', 'Tag\nInvalida'] },
      { titulo: 'Projeto B', descricao: 'API B', contexto: 'Estudo', categoria: 'web', tags: ['mysql', 'C++'] },
    ];

    const indice = criarIndicePaleta({ projetos: projetosMock, certificados: [], perfil: PERFIL });
    const tecnologias = indice.filter((item) => item.categoria === 'tecnologias');

    assert.equal(tecnologias.length, 3);

    const mysql = tecnologias.find((item) => item.titulo === 'MySQL');
    assert.equal(mysql?.subtitulo, '2 projetos');
    assert.deepEqual(mysql?.acao, { tipo: 'tecnologia', tag: 'MySQL', url: 'portfolio.html?q=MySQL' });

    const csharp = tecnologias.find((item) => item.titulo === 'C#');
    assert.equal(csharp?.subtitulo, '1 projeto');
    assert.equal(csharp?.acao.url, 'portfolio.html?q=C%23');

    const cpp = tecnologias.find((item) => item.titulo === 'C++');
    assert.equal(cpp?.acao.url, 'portfolio.html?q=C%2B%2B');
  });

  it('indexa certificados incluindo cursos internos sem expor caminhos locais privados (RN05)', () => {
    const caminhoLocalFalso = ['Certificados', 'privado.pdf'].join('/');
    const certificadosMock = [
      {
        titulo: 'Trilha Teste',
        emissor: 'Instituicao A · Instituicao B',
        emissores: ['Instituicao A', 'Instituicao B'],
        detalhe: 'Detalhes públicos do curso.',
        arquivo: caminhoLocalFalso,
        cursos: [{ titulo: 'Módulo Avançado de Estruturas' }],
      },
    ];

    const indice = criarIndicePaleta({ projetos: [], certificados: certificadosMock, perfil: PERFIL });
    const certs = indice.filter((item) => item.categoria === 'certificados');

    assert.equal(certs.length, 1);
    assert.deepEqual(certs[0].acao, { tipo: 'certificado', url: 'certificados.html' });
    assert.equal(JSON.stringify(certs[0]).includes(caminhoLocalFalso), false);
    assert.ok(certs[0].palavrasChave.includes('modulo avancado de estruturas'));
    assert.ok(certs[0].palavrasChave.includes('instituicao b'));

    const reais = criarIndicePaleta().filter((item) => item.categoria === 'certificados');
    assert.equal(reais.length, CERTIFICADOS.length);
  });

  it('não muta arrays de entrada e tolera argumentos nulos', () => {
    const projetosCopia = PROJETOS.slice();
    const certificadosCopia = CERTIFICADOS.slice();
    const indice = criarIndicePaleta({ projetos: projetosCopia, certificados: certificadosCopia, perfil: PERFIL });

    assert.equal(projetosCopia.length, PROJETOS.length);
    assert.equal(certificadosCopia.length, CERTIFICADOS.length);
    assert.equal(criarIndicePaleta(null).length, indice.length);
  });
});

describe('buscarNaPaleta (F3, RN06)', () => {
  const indice = criarIndicePaleta();

  it('retorna itens sugeridos em destaque (ações e projetos) quando a consulta é vazia ou nula', () => {
    for (const consultaVazia of ['', '   ', null, undefined]) {
      const sugeridos = buscarNaPaleta(indice, consultaVazia);
      assert.ok(sugeridos.length > 0);
      assert.ok(sugeridos.every((item) => item.destaque === true));
      assert.ok(sugeridos.every((item) => item.categoria === 'acoes' || item.categoria === 'projetos'));
      assert.ok(sugeridos.some((item) => item.id === 'acao:tema'));
      assert.ok(sugeridos.some((item) => item.acao.slug === 'health-sec'));
    }
  });

  it('encontra projetos e tecnologias por termo normalizado com/sem acento e múltiplos tokens', () => {
    const titulosFastApi = buscarNaPaleta(indice, 'FastAPI').map((item) => item.titulo);
    assert.ok(titulosFastApi.includes('Prática FastAPI'));
    assert.ok(titulosFastApi.includes('SENSE · SEBRAE-PE'));
    assert.ok(titulosFastApi.includes('FastAPI'));

    assert.ok(buscarNaPaleta(indice, 'sincronizacao').some((item) => item.titulo === 'Sincronização no Metrô'));
    assert.ok(buscarNaPaleta(indice, 'sebrae fastapi').some((item) => item.titulo === 'SENSE · SEBRAE-PE'));
  });

  it('encontra certificados por emissor, detalhe e títulos de cursos internos', () => {
    assert.ok(buscarNaPaleta(indice, 'cambridge').some((item) => item.titulo === 'B2 First (FCE)'));
    assert.ok(buscarNaPaleta(indice, 'porto digital').some((item) => item.titulo === 'Festival REC’n’Play 2025'));
    assert.ok(buscarNaPaleta(indice, 'conhecendo a linguagem').some((item) => item.titulo === 'Trilha Linguagem C'));
  });

  it('encontra ações rápidas incluindo demos jogáveis e retorna [] para termos inexistentes', () => {
    assert.ok(buscarNaPaleta(indice, 'curriculo').some((item) => item.id === 'acao:curriculo'));
    assert.ok(buscarNaPaleta(indice, 'tema').some((item) => item.id === 'acao:tema'));
    assert.ok(buscarNaPaleta(indice, 'jogar').some((item) => item.acao.tipo === 'demo'));
    assert.deepEqual(buscarNaPaleta(indice, 'COBOL'), []);
  });

  it('ranqueia exato > prefixo > substring > outros campos, desempatando por destaque', () => {
    const itemBase = (id, titulo, palavrasChave, destaque) => ({
      id,
      categoria: 'projetos',
      titulo,
      subtitulo: '',
      icone: 'i-camadas',
      atalho: null,
      destaque,
      palavrasChave,
      tituloNormalizado: titulo.toLowerCase(),
      acao: { tipo: 'projeto' },
    });

    const indiceSintetico = [
      itemBase('1', 'Outro projeto', 'outro projeto python', true),
      itemBase('2', 'Meu Python App', 'meu python app', false),
      itemBase('3', 'Python CLI', 'python cli', false),
      itemBase('4', 'Python Destaque', 'python destaque', true),
      itemBase('5', 'Python', 'python', false),
    ];

    const idsOrdenados = buscarNaPaleta(indiceSintetico, 'python').map((item) => item.id);
    assert.deepEqual(idsOrdenados, ['5', '4', '3', '2', '1']);
  });
});

describe('agruparResultadosPaleta (F3)', () => {
  const indice = criarIndicePaleta();

  it('ordena grupos como [acoes, projetos] quando consultaVazia é true e omite vazios', () => {
    const grupos = agruparResultadosPaleta(buscarNaPaleta(indice, ''), { consultaVazia: true });

    assert.deepEqual(grupos.map((g) => g.categoria), ['acoes', 'projetos']);
    assert.deepEqual(grupos.map((g) => g.rotulo), [CATEGORIAS_PALETA.acoes, CATEGORIAS_PALETA.projetos]);
    assert.ok(grupos.every((g) => g.itens.length > 0));
  });

  it('ordena grupos como [projetos, tecnologias, certificados, acoes] em busca ativa e omite vazios', () => {
    const grupos = agruparResultadosPaleta(buscarNaPaleta(indice, 'FastAPI'), { consultaVazia: false });

    assert.deepEqual(grupos.map((g) => g.categoria), ['projetos', 'tecnologias', 'certificados']);
    assert.deepEqual(agruparResultadosPaleta([], { consultaVazia: false }), []);
    assert.deepEqual(agruparResultadosPaleta(null), []);
  });
});

describe('calcularProximoIndice (F3)', () => {
  it('navega de forma determinística para baixo, cima, inicio e fim ciclando nas bordas', () => {
    assert.equal(calcularProximoIndice(0, 'baixo', 4), 1);
    assert.equal(calcularProximoIndice(3, 'baixo', 4), 0);
    assert.equal(calcularProximoIndice(2, 'cima', 4), 1);
    assert.equal(calcularProximoIndice(0, 'cima', 4), 3);
    assert.equal(calcularProximoIndice(2, 'inicio', 4), 0);
    assert.equal(calcularProximoIndice(0, 'fim', 4), 3);
  });

  it('trata índice atual fora da faixa, lista unitária e lista vazia', () => {
    assert.equal(calcularProximoIndice(-1, 'baixo', 3), 0);
    assert.equal(calcularProximoIndice(-1, 'cima', 3), 2);
    assert.equal(calcularProximoIndice(0, 'baixo', 1), 0);
    assert.equal(calcularProximoIndice(0, 'cima', 1), 0);
    assert.equal(calcularProximoIndice(0, 'baixo', 0), -1);
    assert.equal(calcularProximoIndice(0, 'cima', -2), -1);
    assert.equal(calcularProximoIndice(0, 'inicio', 0), -1);
  });
});
