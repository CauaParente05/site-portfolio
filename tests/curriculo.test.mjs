import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { PERFIL } from '../dados/perfil.js';
import { PROJETOS } from '../dados/projetos.js';
import { CERTIFICADOS } from '../dados/certificados.js';
import {
  encurtarUrlExibicao,
  montarDadosCurriculo,
  renderizarCabecalhoCurriculoHtml,
  renderizarCorpoCurriculoHtml,
  renderizarSeloDisponibilidadeHtml,
  validarPerfil,
} from '../js/curriculo-logica.js';

function criarPerfilValido(sobrescritas = {}) {
  return {
    nome: 'Cauã Parente',
    nomeCompleto: 'Cauã Henrique Cardozo Carneiro Parente',
    titulo: 'Estudante de Ciência da Computação · CESAR School',
    local: 'Olinda, PE · Brasil',
    anoRodape: 2026,
    disponibilidade: {
      ativa: true,
      texto: 'Disponível para estágio · Back-end e Dados',
      foco: 'Back-end, Dados e Sistemas',
      local: 'Recife, PE · Remoto',
    },
    contato: {
      email: 'cauahenriqueccpar@gmail.com',
      linkedin: 'https://www.linkedin.com/in/cauaparente/',
      github: 'https://github.com/CauaParente05',
      portfolio: 'https://site-portfolio-pied-iota.vercel.app',
    },
    resumo: 'Resumo técnico focado em back-end e bancos de dados.',
    formacao: [{ curso: 'Bacharelado em Ciência da Computação', instituicao: 'CESAR School', local: 'Recife, PE', status: 'Em andamento' }],
    stack: {
      linguagens: ['Python', 'Java', 'C'],
      frameworks: ['FastAPI', 'Django'],
      dadosFerramentas: ['MySQL', 'PostgreSQL', 'Docker'],
    },
    idiomas: [
      { nome: 'Português', nivel: 'Nativo' },
      { nome: 'Inglês', nivel: 'B2 · Cambridge' },
    ],
    curriculo: {
      notaPrivacidade:
        'Sem dados pessoais sensíveis (CPF, RG, telefone ou endereço residencial). Verificações oficiais disponíveis no portfólio.',
    },
    ...sobrescritas,
  };
}

describe('validarPerfil (RN04, RN05, RN11)', () => {
  it('valida o PERFIL oficial e um perfil válido mínimo sem erros', () => {
    const resultadoReal = validarPerfil(PERFIL);
    assert.equal(resultadoReal.valido, true, resultadoReal.erros.join('; '));
    assert.deepEqual(resultadoReal.erros, []);
    assert.equal(validarPerfil(criarPerfilValido()).valido, true);
  });

  it('rejeita não-objetos, campos obrigatórios ausentes e anoRodape inválido', () => {
    assert.equal(validarPerfil(null).valido, false);
    assert.equal(validarPerfil([]).valido, false);

    const resultado = validarPerfil(
      criarPerfilValido({ nome: '   ', nomeCompleto: '', titulo: null, local: '', anoRodape: '2026' }),
    );
    assert.equal(resultado.valido, false);
    for (const campo of ['nome', 'nomeCompleto', 'titulo', 'local', 'anoRodape']) {
      assert.ok(resultado.erros.some((erro) => erro.includes(campo)), `deve reportar ${campo}`);
    }
  });

  it('rejeita disponibilidade inválida, URLs não-https em contato e e-mail malformado (RN11)', () => {
    const resultado = validarPerfil(
      criarPerfilValido({
        disponibilidade: { ativa: 'sim', texto: '', foco: '', local: '' },
        contato: {
          email: 'nao-eh-email',
          linkedin: 'javascript:alert(1)',
          github: 'http://github.com/inseguro',
          portfolio: '/relativo',
        },
        curriculo: { notaPrivacidade: '' },
      }),
    );
    assert.equal(resultado.valido, false);
    for (const chave of ['disponibilidade.ativa', 'contato.email', 'contato.linkedin', 'contato.github', 'contato.portfolio', 'curriculo.notaPrivacidade']) {
      assert.ok(resultado.erros.some((erro) => erro.includes(chave)), `deve reportar ${chave}`);
    }
  });

  it('rejeita formacao, stack ou idiomas vazios ou malformados', () => {
    const resultado = validarPerfil(
      criarPerfilValido({
        formacao: [],
        stack: { linguagens: [], frameworks: [''], dadosFerramentas: null },
        idiomas: [{ nome: 'Português', nivel: '' }],
      }),
    );
    assert.equal(resultado.valido, false);
    for (const chave of ['formacao', 'stack.linguagens', 'stack.frameworks', 'stack.dadosFerramentas', 'idiomas']) {
      assert.ok(resultado.erros.some((erro) => erro.includes(chave)), `deve reportar ${chave}`);
    }
  });
});

describe('encurtarUrlExibicao', () => {
  it('remove protocolo http/https, prefixo www. e barras finais', () => {
    assert.equal(encurtarUrlExibicao('https://www.linkedin.com/in/cauaparente/'), 'linkedin.com/in/cauaparente');
    assert.equal(encurtarUrlExibicao('https://github.com/CauaParente05'), 'github.com/CauaParente05');
    assert.equal(encurtarUrlExibicao('https://site-portfolio-pied-iota.vercel.app///'), 'site-portfolio-pied-iota.vercel.app');
    assert.equal(encurtarUrlExibicao('  HTTP://WWW.Exemplo.com/caminho/  '), 'Exemplo.com/caminho');
  });

  it('retorna string vazia para entradas nulas, vazias ou não-string', () => {
    assert.equal(encurtarUrlExibicao(null), '');
    assert.equal(encurtarUrlExibicao(undefined), '');
    assert.equal(encurtarUrlExibicao(42), '');
    assert.equal(encurtarUrlExibicao('   '), '');
  });
});

describe('montarDadosCurriculo (RN03, RN04, RN08, RN09, RN11)', () => {
  it('monta os dados padrão com 4 destaques, 4 certificados principais, contatos e métricas', () => {
    const dados = montarDadosCurriculo();

    assert.equal(dados.nome, PERFIL.nome);
    assert.equal(dados.nomeCompleto, PERFIL.nomeCompleto);
    assert.equal(dados.titulo, PERFIL.titulo);
    assert.equal(dados.foco, PERFIL.disponibilidade.foco);
    assert.equal(dados.notaPrivacidade, PERFIL.curriculo.notaPrivacidade);

    assert.deepEqual(dados.contatos.map((item) => item.rotulo), ['E-mail', 'LinkedIn', 'GitHub', 'Portfólio', 'Local']);
    assert.equal(dados.contatos[0].href, `mailto:${PERFIL.contato.email}`);
    assert.equal(dados.contatos[0].externo, false);
    assert.equal(dados.contatos[1].texto, 'linkedin.com/in/cauaparente');
    assert.equal(dados.contatos[1].externo, true);
    assert.equal(dados.contatos[4].href, null);

    assert.equal(dados.projetos.length, 4);
    assert.deepEqual(dados.projetos.map((p) => p.slug), ['health-sec', 'sense-sebrae-pe', 'revitaliza-recife', 'cesar-30-anos']);
    assert.equal(dados.projetos[0].papelRotulo, 'Autor · em equipe');
    assert.equal(dados.projetos[0].dataFormatada, 'nov. 2026');
    assert.ok(dados.projetos[0].meuPapel.length > 0);
    assert.equal(dados.projetos[0].repoUrl, 'https://github.com/CauaParente05/HEALTH-SEC');
    assert.equal(dados.projetos[0].repoRotulo, 'github.com/CauaParente05/HEALTH-SEC');
    assert.notEqual(dados.projetos[0].tags, PROJETOS[0].tags);

    assert.equal(dados.projetos[1].papelRotulo, 'Colaborador · em equipe');
    assert.equal(dados.projetos[3].privado, true);
    assert.equal(dados.projetos[3].repoUrl, null);
    assert.equal(dados.projetos[3].repoRotulo, '');

    assert.equal(dados.certificados.length, 4);
    assert.equal(dados.certificados[0].titulo, CERTIFICADOS[0].titulo);
    assert.equal(dados.certificados[0].horasFormatadas, '');
    assert.equal(dados.certificados[0].verificarUrl, null);
    assert.equal(dados.certificados[1].horasFormatadas, '24 h');
    assert.ok(dados.certificados[1].verificarUrl.startsWith('https://cursos.alura.com.br/'));
    assert.equal(dados.resumoTotalCertificados, 'Total no portfólio: 18 certificados · 132 h · 9 instituições.');
    assert.deepEqual(dados.stack.map((g) => g.rotulo), ['Linguagens', 'Frameworks e bibliotecas', 'Dados e ferramentas']);
  });

  it('bloqueia URLs javascript:/http: (RN11), respeita privado: true (RN03) e distingue papel solo', () => {
    const dados = montarDadosCurriculo({
      perfil: criarPerfilValido({
        contato: {
          email: 'teste@exemplo.com',
          linkedin: 'javascript:alert(1)',
          github: 'https://github.com/valido',
          portfolio: 'http://inseguro.local',
        },
      }),
      projetos: [
        {
          titulo: 'Projeto Solo',
          descricao: 'Projeto individual.',
          contexto: 'Estudo pessoal',
          papel: 'autor',
          emEquipe: false,
          destaque: true,
          data: '2026-05',
          tags: ['Python'],
          repo: 'javascript:alert(1)',
        },
        {
          titulo: 'Projeto Privado Com Repo Vazado',
          descricao: 'Confidencial.',
          contexto: 'Parceiro',
          papel: 'colaborador',
          emEquipe: true,
          privado: true,
          destaque: true,
          data: '2026-04',
          tags: ['C#'],
          repo: 'https://github.com/org/privado',
        },
        {
          titulo: 'Fora do Destaque',
          descricao: 'Não entra.',
          contexto: 'Teste',
          papel: 'autor',
          emEquipe: false,
          destaque: false,
          data: '2026-01',
          tags: ['C'],
          repo: 'https://github.com/org/outro',
        },
      ],
      certificados: [
        {
          titulo: 'Certificado Inseguro',
          emissor: 'Escola',
          emissores: ['Escola'],
          data: '2026-05-01',
          horas: 1.5,
          detalhe: 'Detalhe de teste.',
          verificar: 'javascript:void(0)',
          destaque: true,
        },
      ],
    });

    assert.deepEqual(dados.contatos.map((item) => item.rotulo), ['E-mail', 'GitHub', 'Local']);
    assert.equal(dados.projetos.length, 2);
    assert.equal(dados.projetos[0].papelRotulo, 'Autor');
    assert.equal(dados.projetos[0].dataFormatada, 'maio 2026');
    assert.equal(dados.projetos[0].repoUrl, null);
    assert.equal(dados.projetos[1].privado, true);
    assert.equal(dados.projetos[1].repoUrl, null);
    assert.equal(dados.certificados[0].horasFormatadas, '1 h 30 min');
    assert.equal(dados.certificados[0].verificarUrl, null);
    assert.equal(dados.resumoTotalCertificados, 'Total no portfólio: 1 certificados · 1 h · 1 instituições.');
  });
});

describe('renderizarSeloDisponibilidadeHtml (RN04, RN11)', () => {
  it('renderiza o selo completo com local e suporta atrasoMs finito', () => {
    const html = renderizarSeloDisponibilidadeHtml(PERFIL.disponibilidade, { atrasoMs: 310 });
    assert.match(html, /^<p class="selo-disponibilidade" data-disponibilidade data-entrada style="--atraso:310ms">/);
    assert.ok(html.includes('<span class="selo-disponibilidade-ponto" aria-hidden="true"></span>'));
    assert.ok(html.includes('data-disponibilidade-texto>Disponível para estágio · Back-end e Dados</span>'));
    assert.ok(html.includes('data-disponibilidade-local>Recife, PE · Remoto</span>'));
  });

  it('omite local quando vazio, ignora atrasoMs inválido e retorna vazio quando inativo', () => {
    const semLocal = renderizarSeloDisponibilidadeHtml({ ativa: true, texto: 'Disponível', local: '  ' }, { atrasoMs: Number.NaN });
    assert.ok(semLocal.startsWith('<p class="selo-disponibilidade" data-disponibilidade>'));
    assert.equal(semLocal.includes('data-disponibilidade-local'), false);
    assert.equal(semLocal.includes('data-entrada'), false);

    assert.equal(renderizarSeloDisponibilidadeHtml({ ativa: false, texto: 'Disponível' }), '');
    assert.equal(renderizarSeloDisponibilidadeHtml({ ativa: true, texto: '   ' }), '');
    assert.equal(renderizarSeloDisponibilidadeHtml(null), '');
  });

  it('escapa texto e local contra injeção XSS (RN11)', () => {
    const html = renderizarSeloDisponibilidadeHtml({
      ativa: true,
      texto: '<script>alert(1)</script>',
      local: '" onclick="evil()',
    });
    assert.equal(html.includes('<script>'), false);
    assert.equal(html.includes('" onclick='), false);
    assert.ok(html.includes('&#60;script&#62;alert(1)&#60;/script&#62;'));
  });
});

describe('renderizarCabecalhoCurriculoHtml (RN04, RN11)', () => {
  it('gera nome, título, selo e contatos com target/rel corretos', () => {
    const html = renderizarCabecalhoCurriculoHtml(montarDadosCurriculo());
    assert.ok(html.includes(`<h1 class="cv-nome" id="cv-nome">${PERFIL.nomeCompleto}</h1>`));
    assert.ok(html.includes(`<p class="cv-titulo">${PERFIL.titulo}</p>`));
    assert.ok(html.includes('class="selo-disponibilidade"'));
    assert.ok(html.includes(`<li><span class="cv-contato-rotulo">E-mail</span><a href="mailto:${PERFIL.contato.email}">${PERFIL.contato.email}</a></li>`));
    assert.ok(html.includes('<a href="https://www.linkedin.com/in/cauaparente/" target="_blank" rel="noopener noreferrer">linkedin.com/in/cauaparente</a>'));
    assert.ok(html.includes(`<li><span class="cv-contato-rotulo">Local</span><span>${PERFIL.local}</span></li>`));
  });

  it('escapa XSS e bloqueia links javascript: mesmo quando chamado diretamente (RN11)', () => {
    const html = renderizarCabecalhoCurriculoHtml({
      nomeCompleto: '<img src=x onerror=alert(1)>',
      titulo: 'Dev <script>x</script>',
      disponibilidade: { ativa: false, texto: 'Oculto' },
      contatos: [
        { rotulo: 'Site', texto: 'Malicioso', href: 'javascript:alert(1)', externo: true },
        { rotulo: 'E-mail', texto: 'invalido', href: 'mailto:a" onclick="x', externo: false },
      ],
    });
    assert.equal(html.includes('<img'), false);
    assert.equal(html.includes('<script>'), false);
    assert.equal(html.includes('javascript:'), false);
    assert.equal(html.includes('<a '), false);
    assert.equal(html.includes('selo-disponibilidade'), false);
  });
});

describe('renderizarCorpoCurriculoHtml (RN03, RN04, RN05, RN11)', () => {
  it('renderiza todas as seções esperadas do currículo padrão e respeita privado: true (RN03)', () => {
    const html = renderizarCorpoCurriculoHtml(montarDadosCurriculo());

    for (const trecho of [
      'id="cv-resumo"',
      'aria-labelledby="titulo-cv-resumo"',
      '<p class="cv-foco"><strong>Foco:</strong> Back-end, Dados e Sistemas</p>',
      '<div class="cv-grade-dupla">',
      'id="cv-formacao"',
      'id="cv-idiomas"',
      '<ul class="cv-idiomas">',
      'id="cv-projetos"',
      '<ol class="cv-projetos">',
      '<li class="cv-projeto">',
      '<p class="cv-papel"><strong>Meu papel:</strong>',
      '<p class="cv-tags">Java · MySQL · JavaScript · SQL</p>',
      'id="cv-stack"',
      '<dl class="cv-stack">',
      '<div class="cv-stack-grupo"><dt>Linguagens</dt>',
      'id="cv-certificados"',
      '<ul class="cv-certs">',
      '<p class="cv-certs-resumo">Total no portfólio: 18 certificados · 132 h · 9 instituições.</p>',
      `<p class="cv-nota">${PERFIL.curriculo.notaPrivacidade}</p>`,
    ]) {
      assert.ok(html.includes(trecho), `esperava conter: ${trecho}`);
    }

    const blocoCesar = html.slice(html.indexOf('CESAR 30 anos'));
    const trechoCesar = blocoCesar.slice(0, blocoCesar.indexOf('</li>'));
    assert.ok(trechoCesar.includes('Código privado'));
    assert.equal(trechoCesar.includes('<a '), false);
  });

  it('omite seções vazias sem deixar headings órfãos', () => {
    const vazio = { resumo: '', foco: '', formacao: [], idiomas: [], projetos: [], stack: [], certificados: [], resumoTotalCertificados: '', notaPrivacidade: '' };
    assert.equal(renderizarCorpoCurriculoHtml(vazio), '');
  });

  it('escapa XSS e bloqueia URLs javascript: em projetos e certificados (RN03, RN11)', () => {
    const html = renderizarCorpoCurriculoHtml({
      resumo: '<script>alert("xss")</script>',
      foco: '',
      formacao: [],
      idiomas: [],
      projetos: [
        { titulo: '<b>Projeto XSS</b>', contexto: 'Contexto', dataFormatada: 'nov. 2026', papelRotulo: 'Autor', descricao: '<svg onload=alert(1)>', meuPapel: '', tags: ['<script>'], privado: false, repoUrl: 'javascript:alert(1)', repoRotulo: 'evil' },
        { titulo: 'Privado Blindado', contexto: 'Org', dataFormatada: 'dez. 2025', papelRotulo: 'Colaborador · em equipe', descricao: 'Confidencial.', meuPapel: '', tags: ['C#'], privado: true, repoUrl: 'https://github.com/vazado/nao-renderizar', repoRotulo: 'github.com/vazado/nao-renderizar' },
      ],
      stack: [],
      certificados: [
        { titulo: 'Cert <script>', emissor: 'Inst', dataFormatada: '1 maio 2026', horasFormatadas: '2 h', detalhe: 'Texto', verificarUrl: 'javascript:alert(2)' },
      ],
      resumoTotalCertificados: '',
      notaPrivacidade: '',
    });

    assert.equal(html.includes('<script>'), false);
    assert.equal(html.includes('<svg'), false);
    assert.equal(html.includes('javascript:'), false);
    assert.equal(html.includes('vazado/nao-renderizar'), false);
    assert.equal(html.includes('<a '), false);
    assert.equal(html.includes('cv-papel'), false);
    assert.equal(html.includes('cv-grade-dupla'), false);
    assert.equal(html.includes('id="cv-stack"'), false);
    assert.ok(html.includes('Código privado'));
  });

  it('rejeita URL malformada contendo entidade &#38; e evita duplo escape no rótulo (RN11)', () => {
    const html = renderizarCorpoCurriculoHtml({
      resumo: '', foco: '', formacao: [], idiomas: [], stack: [], certificados: [], resumoTotalCertificados: '', notaPrivacidade: '',
      projetos: [
        { titulo: 'URL Malformada', contexto: 'T', dataFormatada: 'nov. 2026', papelRotulo: 'Autor', descricao: 'D', meuPapel: '', tags: ['JS'], privado: false, repoUrl: 'https://invalid host &#38;x=1', repoRotulo: '' },
        { titulo: 'URL Com Query', contexto: 'T', dataFormatada: 'nov. 2026', papelRotulo: 'Autor', descricao: 'D', meuPapel: '', tags: ['JS'], privado: false, repoUrl: 'https://github.com/CauaParente05/repo?a=1&b=2', repoRotulo: '' },
      ],
    });
    assert.equal(html.includes('invalid host'), false);
    assert.equal(html.includes('&#38;#38;'), false);
    assert.ok(html.includes('<a href="https://github.com/CauaParente05/repo?a=1&#38;b=2" target="_blank" rel="noopener noreferrer">github.com/CauaParente05/repo?a=1&#38;b=2</a>'));
  });
});
