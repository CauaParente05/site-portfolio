import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  CAMPOS_ESTUDO_OBRIGATORIOS,
  atualizarParametroProjeto,
  buscarEstudoDeCasoPorSlug,
  buscarProjetoPorSlug,
  mesclarFiltrosPreservandoProjeto,
  montarUrlCanonicaEstudoCaso,
  obterAcoesEstudoCaso,
  obterSlugProjeto,
  validarEstudoDeCaso,
  validarEstudosDeCasoObrigatorios,
} from '../js/estudo-caso-logica.js';

const ESTUDO_VALIDO = Object.freeze({
  problema: 'Unidades básicas precisavam controlar doses e lotes com rastreabilidade.',
  meuPapel: 'Modelagem relacional, triggers, views e endpoints de indicadores.',
  arquitetura: 'Back-end em Java com MySQL 8 usando procedures e consultas indexadas.',
  desafios: 'Garantir consistência de estoque em baixas simultâneas sem travar relatórios.',
});

const PROJETOS_FIXTURE = Object.freeze([
  Object.freeze({
    titulo: 'HEALTH-SEC · Sala de Vacina',
    slug: 'health-sec',
    destaque: true,
    privado: false,
    repo: 'https://github.com/CauaParente05/HEALTH-SEC',
    demos: [{ tipo: 'video', rotulo: 'Assistir', src: 'midia/health-sec.mp4' }],
    estudoDeCaso: { ...ESTUDO_VALIDO, resultados: 'Dashboard com 8 indicadores em tempo real.' },
  }),
  Object.freeze({
    titulo: 'CESAR 30 anos',
    destaque: true,
    privado: true,
    estudoDeCaso: { ...ESTUDO_VALIDO },
  }),
  Object.freeze({
    titulo: 'SushiEmCasa',
    destaque: false,
    privado: false,
    repo: 'https://github.com/jarthur-duarte/SushiEmCasa',
  }),
  Object.freeze({
    titulo: 'Projeto Incompleto',
    destaque: false,
    privado: false,
    repo: 'https://github.com/exemplo/incompleto',
    estudoDeCaso: { problema: 'Só problema' },
  }),
]);

describe('CAMPOS_ESTUDO_OBRIGATORIOS e obterSlugProjeto (RN01, RN02)', () => {
  it('expõe os 4 campos obrigatórios em lista congelada', () => {
    assert.ok(Object.isFrozen(CAMPOS_ESTUDO_OBRIGATORIOS));
    assert.deepEqual(CAMPOS_ESTUDO_OBRIGATORIOS, [
      'problema',
      'meuPapel',
      'arquitetura',
      'desafios',
    ]);
  });

  it('usa projeto.slug normalizado quando presente e faz fallback para slug(titulo)', () => {
    assert.equal(
      obterSlugProjeto({ titulo: 'HEALTH-SEC · Sala de Vacina', slug: 'health-sec' }),
      'health-sec',
    );
    assert.equal(
      obterSlugProjeto({ titulo: 'HEALTH-SEC · Sala de Vacina', slug: '  HEALTH SEC! ' }),
      'health-sec',
    );
    assert.equal(
      obterSlugProjeto({ titulo: 'SENSE · SEBRAE-PE' }),
      'sense-sebrae-pe',
    );
    assert.equal(
      obterSlugProjeto({ titulo: 'Revitaliza Recife', slug: '   ' }),
      'revitaliza-recife',
    );
    assert.equal(obterSlugProjeto(null), '');
    assert.equal(obterSlugProjeto(undefined), '');
    assert.equal(obterSlugProjeto({}), '');
  });
});

describe('buscarProjetoPorSlug e buscarEstudoDeCasoPorSlug (RN01, RN02)', () => {
  it('localiza projeto pelo slug explícito e também pelo slug completo do título', () => {
    const porSlugCurto = buscarProjetoPorSlug(PROJETOS_FIXTURE, 'health-sec');
    const porTituloNormalizado = buscarProjetoPorSlug(
      PROJETOS_FIXTURE,
      'HEALTH-SEC · Sala de Vacina',
    );
    const porSlugCompleto = buscarProjetoPorSlug(PROJETOS_FIXTURE, 'health-sec-sala-de-vacina');
    const porAcento = buscarProjetoPorSlug(
      [{ titulo: 'Sincronização no Metrô' }],
      'sincronizacao-no-metro',
    );

    assert.equal(porSlugCurto?.titulo, 'HEALTH-SEC · Sala de Vacina');
    assert.equal(porTituloNormalizado?.titulo, 'HEALTH-SEC · Sala de Vacina');
    assert.equal(porSlugCompleto?.titulo, 'HEALTH-SEC · Sala de Vacina');
    assert.equal(porAcento?.titulo, 'Sincronização no Metrô');
  });

  it('retorna null sem erro para slug inexistente, vazio ou lista inválida', () => {
    assert.equal(buscarProjetoPorSlug(PROJETOS_FIXTURE, 'inexistente'), null);
    assert.equal(buscarProjetoPorSlug(PROJETOS_FIXTURE, ''), null);
    assert.equal(buscarProjetoPorSlug(PROJETOS_FIXTURE, '   !!!  '), null);
    assert.equal(buscarProjetoPorSlug(PROJETOS_FIXTURE, null), null);
    assert.equal(buscarProjetoPorSlug(null, 'health-sec'), null);
    assert.equal(buscarProjetoPorSlug([], 'health-sec'), null);
    assert.equal(buscarProjetoPorSlug([null, undefined, { titulo: 'Ok' }], 'ok')?.titulo, 'Ok');
  });

  it('buscarEstudoDeCasoPorSlug retorna apenas projetos com estudoDeCaso válido', () => {
    const encontrado = buscarEstudoDeCasoPorSlug(PROJETOS_FIXTURE, 'health-sec');
    assert.equal(encontrado?.titulo, 'HEALTH-SEC · Sala de Vacina');

    assert.equal(buscarEstudoDeCasoPorSlug(PROJETOS_FIXTURE, 'sushiemcasa'), null);
    assert.equal(buscarEstudoDeCasoPorSlug(PROJETOS_FIXTURE, 'projeto-incompleto'), null);
    assert.equal(buscarEstudoDeCasoPorSlug(PROJETOS_FIXTURE, 'inexistente'), null);
    assert.equal(buscarEstudoDeCasoPorSlug(null, 'health-sec'), null);
  });
});

describe('validarEstudoDeCaso e validarEstudosDeCasoObrigatorios (RN01)', () => {
  it('valida estudo completo com ou sem campo opcional resultados', () => {
    assert.deepEqual(validarEstudoDeCaso(ESTUDO_VALIDO), { valido: true, erros: [] });
    assert.deepEqual(validarEstudoDeCaso({ ...ESTUDO_VALIDO, resultados: undefined }), {
      valido: true,
      erros: [],
    });
    assert.deepEqual(validarEstudoDeCaso({ ...ESTUDO_VALIDO, resultados: null }), {
      valido: true,
      erros: [],
    });
    assert.deepEqual(
      validarEstudoDeCaso({ ...ESTUDO_VALIDO, resultados: 'Aprovado na banca com nota máxima.' }),
      { valido: true, erros: [] },
    );
  });

  it('rejeita não-objetos, arrays, campos obrigatórios vazios e resultados inválido', () => {
    for (const invalido of [null, undefined, [], 'texto', 123]) {
      const resultado = validarEstudoDeCaso(invalido);
      assert.equal(resultado.valido, false);
      assert.ok(resultado.erros.length > 0);
    }

    const faltantes = validarEstudoDeCaso({
      problema: '   ',
      meuPapel: 42,
      arquitetura: 'Arquitetura válida',
    });
    assert.equal(faltantes.valido, false);
    assert.equal(faltantes.erros.length, 3);
    assert.ok(faltantes.erros.some((erro) => erro.includes('problema')));
    assert.ok(faltantes.erros.some((erro) => erro.includes('meuPapel')));
    assert.ok(faltantes.erros.some((erro) => erro.includes('desafios')));

    const resultadosVazio = validarEstudoDeCaso({ ...ESTUDO_VALIDO, resultados: '   ' });
    assert.equal(resultadosVazio.valido, false);
    assert.ok(resultadosVazio.erros.some((erro) => erro.includes('resultados')));

    const resultadosNaoString = validarEstudoDeCaso({ ...ESTUDO_VALIDO, resultados: ['ok'] });
    assert.equal(resultadosNaoString.valido, false);
    assert.ok(resultadosNaoString.erros.some((erro) => erro.includes('resultados')));
  });

  it('valida RN01 para destaques obrigatórios e estudos opcionais definidos', () => {
    const catalogoValido = PROJETOS_FIXTURE.slice(0, 3);
    assert.deepEqual(validarEstudosDeCasoObrigatorios(catalogoValido), { valido: true, erros: [] });

    const destaqueSemEstudo = validarEstudosDeCasoObrigatorios([
      { titulo: 'Revitaliza Recife', destaque: true },
    ]);
    assert.equal(destaqueSemEstudo.valido, false);
    assert.ok(destaqueSemEstudo.erros.some((erro) => erro.includes('Revitaliza Recife')));

    const destaqueIncompleto = validarEstudosDeCasoObrigatorios([
      {
        titulo: 'SENSE · SEBRAE-PE',
        destaque: true,
        estudoDeCaso: { problema: 'Ok', meuPapel: 'Ok', arquitetura: '', desafios: '   ' },
      },
    ]);
    assert.equal(destaqueIncompleto.valido, false);
    assert.ok(destaqueIncompleto.erros.some((erro) => erro.includes('SENSE · SEBRAE-PE')));
    assert.ok(destaqueIncompleto.erros.some((erro) => erro.includes('arquitetura')));
    assert.ok(destaqueIncompleto.erros.some((erro) => erro.includes('desafios')));

    const naoDestaqueIncompleto = validarEstudosDeCasoObrigatorios(PROJETOS_FIXTURE);
    assert.equal(naoDestaqueIncompleto.valido, false);
    assert.ok(naoDestaqueIncompleto.erros.some((erro) => erro.includes('Projeto Incompleto')));
    assert.ok(naoDestaqueIncompleto.erros.some((erro) => erro.includes('meuPapel')));

    const naoArray = validarEstudosDeCasoObrigatorios(null);
    assert.equal(naoArray.valido, false);
    assert.ok(naoArray.erros.length > 0);
  });
});

describe('atualizarParametroProjeto e mesclarFiltrosPreservandoProjeto (RN02)', () => {
  it('adiciona, atualiza e remove ?projeto preservando filtros coexistentes', () => {
    assert.equal(atualizarParametroProjeto('', 'health-sec'), '?projeto=health-sec');
    assert.equal(atualizarParametroProjeto(null, 'HEALTH-SEC'), '?projeto=health-sec');
    assert.equal(
      atualizarParametroProjeto('?categoria=web&q=MySQL&demo=1', 'HEALTH-SEC'),
      '?categoria=web&q=MySQL&demo=1&projeto=health-sec',
    );
    assert.equal(
      atualizarParametroProjeto('categoria=web&projeto=antigo&ordem=az', 'Revitaliza Recife'),
      '?categoria=web&projeto=revitaliza-recife&ordem=az',
    );
    assert.equal(
      atualizarParametroProjeto('?categoria=web&projeto=health-sec&papel=autor', ''),
      '?categoria=web&papel=autor',
    );
    assert.equal(atualizarParametroProjeto('?projeto=health-sec', null), '');
    assert.equal(atualizarParametroProjeto('?projeto=health-sec', '  ---  '), '');
  });

  it('mescla filtros ativos na URL preservando o parâmetro projeto existente', () => {
    assert.equal(
      mesclarFiltrosPreservandoProjeto(
        { q: 'FastAPI', categoria: 'web', papel: 'colaborador', ordem: 'az', demo: true },
        '?projeto=sense-sebrae-pe',
      ),
      '?q=FastAPI&categoria=web&papel=colaborador&ordem=az&demo=1&projeto=sense-sebrae-pe',
    );

    assert.equal(
      mesclarFiltrosPreservandoProjeto(
        { q: '', categoria: 'todas', papel: 'todos', ordem: 'recentes', demo: false },
        '?categoria=web&projeto=health-sec',
      ),
      '?projeto=health-sec',
    );

    assert.equal(
      mesclarFiltrosPreservandoProjeto(
        { q: '   ', categoria: 'todas', papel: 'todos', ordem: 'recentes', demo: false },
        '',
      ),
      '',
    );

    assert.equal(
      mesclarFiltrosPreservandoProjeto(null, '?projeto=HEALTH-SEC'),
      '?projeto=health-sec',
    );
    assert.equal(mesclarFiltrosPreservandoProjeto({}, '?projeto='), '');
  });
});

describe('montarUrlCanonicaEstudoCaso (RN02)', () => {
  it('monta URL canônica absoluta para portfolio.html?projeto=<slug> sem carregar outros parâmetros', () => {
    assert.equal(
      montarUrlCanonicaEstudoCaso('health-sec', 'https://site-portfolio-pied-iota.vercel.app/index.html'),
      'https://site-portfolio-pied-iota.vercel.app/portfolio.html?projeto=health-sec',
    );
    assert.equal(
      montarUrlCanonicaEstudoCaso(
        'SENSE · SEBRAE-PE',
        'https://site-portfolio-pied-iota.vercel.app/portfolio.html?categoria=web&q=React#topo',
      ),
      'https://site-portfolio-pied-iota.vercel.app/portfolio.html?projeto=sense-sebrae-pe',
    );
    assert.equal(
      montarUrlCanonicaEstudoCaso('revitaliza-recife', 'http://127.0.0.1:4173/biografia.html'),
      'http://127.0.0.1:4173/portfolio.html?projeto=revitaliza-recife',
    );
  });

  it('retorna null para slug vazio ou baseHref inválida/insegura', () => {
    assert.equal(
      montarUrlCanonicaEstudoCaso('', 'https://site-portfolio-pied-iota.vercel.app/'),
      null,
    );
    assert.equal(
      montarUrlCanonicaEstudoCaso('   ', 'https://site-portfolio-pied-iota.vercel.app/'),
      null,
    );
    assert.equal(montarUrlCanonicaEstudoCaso('health-sec', ''), null);
    assert.equal(montarUrlCanonicaEstudoCaso('health-sec', 'nao-e-url'), null);
    assert.equal(montarUrlCanonicaEstudoCaso('health-sec', 'javascript:alert(1)'), null);
  });
});

describe('obterAcoesEstudoCaso (RN03, RN11)', () => {
  it('retorna ações completas para projeto público com demo embutida, demo externa e repo', () => {
    const demoEmbutida = { tipo: 'video', rotulo: 'Ver o PR', src: 'midia/brasilino-pr.mp4' };
    const acoes = obterAcoesEstudoCaso({
      titulo: 'Brasilino',
      privado: false,
      demos: [demoEmbutida],
      demo: 'https://otacilion.github.io/Brasilino/',
      repo: 'https://github.com/OtacilioN/Brasilino/pull/112',
      repoTexto: 'Ver PR',
    });

    assert.deepEqual(acoes, {
      temDemo: true,
      demoPrincipal: demoEmbutida,
      demoExternaUrl: 'https://otacilion.github.io/Brasilino/',
      codigoUrl: 'https://github.com/OtacilioN/Brasilino/pull/112',
      codigoTexto: 'Ver PR',
      ehPrivado: false,
    });
  });

  it('suprime codigoUrl sempre que projeto.privado === true mesmo com repo preenchido (RN03)', () => {
    const acoes = obterAcoesEstudoCaso({
      titulo: 'CESAR 30 anos',
      privado: true,
      repo: 'https://github.com/forja/repo-privado-vazado',
    });

    assert.deepEqual(acoes, {
      temDemo: false,
      demoPrincipal: null,
      demoExternaUrl: null,
      codigoUrl: null,
      codigoTexto: 'Código privado',
      ehPrivado: true,
    });
  });

  it('sanitiza repo e demo externa com linkSeguro apenasHttps e trata entradas nulas (RN11)', () => {
    const malicioso = obterAcoesEstudoCaso({
      titulo: 'Teste XSS',
      privado: false,
      demo: 'javascript:alert(1)',
      repo: 'http://inseguro.example.com/repo',
    });

    assert.deepEqual(malicioso, {
      temDemo: false,
      demoPrincipal: null,
      demoExternaUrl: null,
      codigoUrl: null,
      codigoTexto: 'Código',
      ehPrivado: false,
    });

    const relativoRejeitado = obterAcoesEstudoCaso({
      titulo: 'Relativo',
      demo: '/local/demo',
      repo: 'data:text/html,xss',
    });
    assert.equal(relativoRejeitado.demoExternaUrl, null);
    assert.equal(relativoRejeitado.codigoUrl, null);
    assert.equal(relativoRejeitado.temDemo, false);

    assert.deepEqual(obterAcoesEstudoCaso(null), {
      temDemo: false,
      demoPrincipal: null,
      demoExternaUrl: null,
      codigoUrl: null,
      codigoTexto: 'Código',
      ehPrivado: false,
    });
  });
});
