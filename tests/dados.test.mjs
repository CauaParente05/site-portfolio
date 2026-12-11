import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { PERFIL } from '../dados/perfil.js';
import { ESTUDOS_CASO } from '../dados/estudos-caso.js';
import { CATEGORIAS, PROJETOS } from '../dados/projetos.js';
import { CERTIFICADOS, TIPOS_CERTIFICADO } from '../dados/certificados.js';
import {
  obterSlugProjeto,
  validarEstudosDeCasoObrigatorios,
} from '../js/estudo-caso-logica.js';
import {
  calcularMetricasCertificados,
  calcularMetricasProjetos,
  calcularTodasMetricas,
  ehProjetoEmEquipe,
  obterEmissoresCertificado,
  obterEmissoresUnicos,
} from '../js/metricas.js';
import { dataCertificado, formatarData, linkSeguro, slug } from '../js/utils.js';

const REGEX_CAMINHO_PRIVADO = /\b(certificados|imagens)(?:[/\\]|%2f|%5c)/i;
const REGEX_CPF = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/;
const REGEX_TELEFONE = /\(\d{2}\)\s?\d{4,5}-\d{4}/;
const REGEX_CEP = /\b\d{5}-\d{3}\b/;
const REGEX_RG_EXPLICITO = /\brg\s*[:#]?\s*\d/i;
const REGEX_ENDERECO_COMPLETO = /\b(rua|avenida|av\.|travessa|apartamento|apto\.?)\s+[a-záéíóúâêôãõç]/i;

function validarSemDadosSensiveis(objeto, nomeModulo) {
  const texto = JSON.stringify(objeto);
  assert.doesNotMatch(texto, REGEX_CAMINHO_PRIVADO, `${nomeModulo} não pode referenciar Certificados/ ou Imagens/`);
  assert.doesNotMatch(texto, REGEX_CPF, `${nomeModulo} não pode conter CPF`);
  assert.doesNotMatch(texto, REGEX_RG_EXPLICITO, `${nomeModulo} não pode conter RG`);
  assert.doesNotMatch(texto, REGEX_TELEFONE, `${nomeModulo} não pode conter telefone`);
  assert.doesNotMatch(texto, REGEX_CEP, `${nomeModulo} não pode conter CEP`);
  assert.doesNotMatch(texto, REGEX_ENDERECO_COMPLETO, `${nomeModulo} não pode conter endereço completo`);
}

describe('dados/perfil.js — PERFIL (RN04, RN05)', () => {
  it('possui todos os campos obrigatórios e URLs de contato seguras', () => {
    assert.equal(PERFIL.nome, 'Cauã Parente');
    assert.equal(typeof PERFIL.titulo, 'string');
    assert.ok(PERFIL.titulo.includes('CESAR School'));
    assert.equal(PERFIL.anoRodape, 2026);

    assert.equal(typeof PERFIL.disponibilidade?.ativa, 'boolean');
    assert.ok(PERFIL.disponibilidade.texto.trim().length > 0);
    assert.ok(PERFIL.disponibilidade.foco.trim().length > 0);
    assert.ok(PERFIL.disponibilidade.local.trim().length > 0);

    assert.equal(PERFIL.contato.email, 'cauahenriqueccpar@gmail.com');
    assert.equal(PERFIL.contato.linkedin, 'https://www.linkedin.com/in/cauaparente/');
    assert.equal(PERFIL.contato.github, 'https://github.com/CauaParente05');
    assert.notEqual(linkSeguro(PERFIL.contato.linkedin, { apenasHttps: true }), '#');
    assert.notEqual(linkSeguro(PERFIL.contato.github, { apenasHttps: true }), '#');

    assert.ok(Array.isArray(PERFIL.formacao) && PERFIL.formacao.length > 0);
    assert.ok(PERFIL.stack && Array.isArray(PERFIL.stack.linguagens) && PERFIL.stack.linguagens.length > 0);
    assert.ok(Array.isArray(PERFIL.idiomas) && PERFIL.idiomas.length >= 3);
  });

  it('não expõe CPF, RG, telefone, endereço completo nem caminhos privados (RN05)', () => {
    validarSemDadosSensiveis(PERFIL, 'PERFIL');
  });
});

describe('dados/projetos.js — CATEGORIAS e PROJETOS (RN03, RN05, RN08, F4)', () => {
  it('contém exatamente 4 categorias válidas e 21 projetos com schema íntegro', () => {
    assert.deepEqual(Object.keys(CATEGORIAS).sort(), ['jogos', 'python', 'sistemas', 'web']);
    assert.equal(PROJETOS.length, 21);

    for (const projeto of PROJETOS) {
      assert.equal(typeof projeto.titulo, 'string');
      assert.ok(projeto.titulo.trim().length > 0);
      assert.equal(typeof projeto.descricao, 'string');
      assert.ok(projeto.descricao.trim().length > 0);
      assert.equal(typeof projeto.contexto, 'string');
      assert.ok(projeto.contexto.trim().length > 0);
      assert.ok(projeto.categoria in CATEGORIAS, `categoria inválida em "${projeto.titulo}"`);
      assert.ok(['autor', 'colaborador'].includes(projeto.papel), `papel inválido em "${projeto.titulo}"`);
      assert.equal(typeof projeto.emEquipe, 'boolean', `emEquipe deve ser booleano em "${projeto.titulo}"`);
      assert.notEqual(formatarData(projeto.data), '', `data inválida em "${projeto.titulo}": ${projeto.data}`);
      assert.ok(Array.isArray(projeto.tags) && projeto.tags.length > 0, `tags vazias em "${projeto.titulo}"`);
      for (const tag of projeto.tags) {
        assert.equal(typeof tag, 'string');
        assert.ok(tag.trim().length > 0);
      }
    }
  });

  it('garante unicidade de slug canônico e de título e fixa slugs dos 4 destaques (RN02)', () => {
    const slugsTitulo = PROJETOS.map((projeto) => slug(projeto.titulo));
    const slugsCanonicos = PROJETOS.map((projeto) => obterSlugProjeto(projeto));
    for (const identificador of [...slugsTitulo, ...slugsCanonicos]) {
      assert.ok(identificador.length > 0);
    }
    assert.equal(new Set(slugsTitulo).size, PROJETOS.length);
    assert.equal(new Set(slugsCanonicos).size, PROJETOS.length);

    const slugsDestaques = PROJETOS.filter((p) => p.destaque).map((p) => obterSlugProjeto(p));
    assert.deepEqual(slugsDestaques, ['health-sec', 'sense-sebrae-pe', 'revitaliza-recife', 'cesar-30-anos']);
  });

  it('valida estudos de caso obrigatórios (RN01) e privacidade em ESTUDOS_CASO (RN05)', () => {
    assert.deepEqual(Object.keys(ESTUDOS_CASO).sort(), [
      'cesar-30-anos',
      'health-sec',
      'revitaliza-recife',
      'sense-sebrae-pe',
    ]);
    const validacao = validarEstudosDeCasoObrigatorios(PROJETOS);
    assert.equal(validacao.valido, true, validacao.erros.join('; '));
    assert.equal(validacao.erros.length, 0);
    validarSemDadosSensiveis(ESTUDOS_CASO, 'ESTUDOS_CASO');
  });

  it('marca emEquipe corretamente incluindo HEALTH-SEC e todos os colaboradores (RN08)', () => {
    const healthSec = PROJETOS.find((projeto) => projeto.titulo.startsWith('HEALTH-SEC'));
    assert.ok(healthSec, 'HEALTH-SEC precisa existir');
    assert.equal(healthSec.papel, 'autor');
    assert.equal(healthSec.emEquipe, true);

    for (const projeto of PROJETOS) {
      if (projeto.papel === 'colaborador') {
        assert.equal(projeto.emEquipe, true, `colaborador "${projeto.titulo}" deve ter emEquipe: true`);
      }
    }

    assert.equal(PROJETOS.filter((projeto) => projeto.emEquipe).length, 8);
  });

  it('valida URLs seguras, impede ?authuser=, respeita privado: true (RN03) e RN05', () => {
    for (const projeto of PROJETOS) {
      if (projeto.privado) {
        assert.equal(projeto.repo, undefined, `projeto privado "${projeto.titulo}" não pode ter repo`);
      } else {
        assert.notEqual(linkSeguro(projeto.repo, { apenasHttps: true }), '#', `repo inválido em "${projeto.titulo}"`);
      }

      if (projeto.demo) {
        assert.notEqual(linkSeguro(projeto.demo, { apenasHttps: true }), '#', `demo externa inválida em "${projeto.titulo}"`);
        assert.doesNotMatch(projeto.demo, /[?&]authuser=/i, `demo com ?authuser= em "${projeto.titulo}"`);
      }

      if (projeto.demos) {
        const tiposDemoValidos = new Set(['jogo', 'site', 'video', 'terminal', 'imagem']);
        assert.ok(Array.isArray(projeto.demos) && projeto.demos.length > 0);
        for (const demo of projeto.demos) {
          assert.ok(tiposDemoValidos.has(demo.tipo), `demos[].tipo inválido em "${projeto.titulo}": ${demo.tipo}`);
          assert.equal(typeof demo.rotulo, 'string', `demos[].rotulo ausente em "${projeto.titulo}"`);
          assert.ok(demo.rotulo.trim().length > 0, `demos[].rotulo vazio em "${projeto.titulo}"`);

          if (demo.tipo === 'terminal') {
            assert.equal(typeof demo.sessao, 'string', `demos[].sessao ausente em "${projeto.titulo}"`);
            assert.ok(demo.sessao.trim().length > 0);
          } else {
            assert.notEqual(linkSeguro(demo.src), '#', `demos[].src inválido em "${projeto.titulo}"`);
            assert.doesNotMatch(demo.src, /[?&]authuser=/i);
          }

          if (demo.tipo === 'jogo' || demo.tipo === 'site') {
            assert.equal(typeof demo.proporcao, 'string', `demos[].proporcao ausente em "${projeto.titulo}"`);
            assert.ok(demo.proporcao.trim().length > 0);
          }

          if (demo.capa) {
            assert.notEqual(linkSeguro(demo.capa), '#', `demos[].capa inválido em "${projeto.titulo}"`);
          }
        }
      }
    }

    const caca = PROJETOS.find((projeto) => projeto.titulo === 'Caça as Estrelas');
    assert.ok(caca);
    assert.equal(caca.demo, 'https://sites.google.com/cesar.school/g8-cacaestrelas/início');

    validarSemDadosSensiveis(PROJETOS, 'PROJETOS');
  });
});

describe('dados/certificados.js — TIPOS_CERTIFICADO e CERTIFICADOS (RN05, RN09)', () => {
  it('contém 3 tipos válidos e 15 registros com schema completo e emissores explícitos', () => {
    assert.deepEqual(Object.keys(TIPOS_CERTIFICADO).sort(), ['curso', 'evento', 'idioma']);
    assert.equal(CERTIFICADOS.length, 15);

    for (const certificado of CERTIFICADOS) {
      assert.equal(typeof certificado.titulo, 'string');
      assert.ok(certificado.titulo.trim().length > 0);
      assert.equal(typeof certificado.emissor, 'string');
      assert.ok(certificado.emissor.trim().length > 0);
      assert.ok(certificado.tipo in TIPOS_CERTIFICADO, `tipo inválido em "${certificado.titulo}"`);
      assert.notEqual(dataCertificado(certificado.data), '', `data inválida em "${certificado.titulo}"`);
      assert.equal(typeof certificado.detalhe, 'string');
      assert.ok(certificado.detalhe.trim().length > 0);

      assert.ok(
        Array.isArray(certificado.emissores) && certificado.emissores.length > 0,
        `emissores deve ser array não vazio em "${certificado.titulo}"`,
      );
      for (const instituicao of certificado.emissores) {
        assert.equal(typeof instituicao, 'string');
        assert.ok(instituicao.trim().length > 0);
        assert.equal(instituicao.includes('·'), false, `emissor não deve conter "·": "${instituicao}"`);
      }

      if (certificado.horas !== undefined) {
        assert.equal(typeof certificado.horas, 'number');
        assert.ok(Number.isFinite(certificado.horas) && certificado.horas > 0);
      }

      if (certificado.verificar !== undefined) {
        assert.notEqual(linkSeguro(certificado.verificar, { apenasHttps: true }), '#', `URL de verificação inválida em "${certificado.titulo}"`);
      }

      if (certificado.cursos) {
        assert.ok(Array.isArray(certificado.cursos) && certificado.cursos.length > 0);
        for (const curso of certificado.cursos) {
          assert.ok(typeof curso.titulo === 'string' && curso.titulo.trim().length > 0);
          assert.notEqual(dataCertificado(curso.data), '');
          assert.ok(typeof curso.horas === 'number' && curso.horas > 0);
          assert.notEqual(linkSeguro(curso.verificar, { apenasHttps: true }), '#');
        }
      }
    }

    validarSemDadosSensiveis(CERTIFICADOS, 'CERTIFICADOS');
  });
});

describe('js/metricas.js — funções puras de métricas (RN08, RN09)', () => {
  it('ehProjetoEmEquipe identifica projetos colaborativos e autorais em equipe (RN08)', () => {
    assert.equal(ehProjetoEmEquipe({ papel: 'autor', emEquipe: true }), true);
    assert.equal(ehProjetoEmEquipe({ papel: 'colaborador', emEquipe: true }), true);
    assert.equal(ehProjetoEmEquipe({ papel: 'colaborador' }), true);
    assert.equal(ehProjetoEmEquipe({ papel: 'autor', emEquipe: false }), false);
    assert.equal(ehProjetoEmEquipe({ papel: 'autor' }), false);
    assert.equal(ehProjetoEmEquipe(null), false);
    assert.equal(ehProjetoEmEquipe(undefined), false);
  });

  it('obterEmissoresCertificado prioriza emissores[] e faz fallback para split por "·" (RN09)', () => {
    assert.deepEqual(
      obterEmissoresCertificado({ emissor: 'A · B', emissores: ['Instituição 1', 'Instituição 2'] }),
      ['Instituição 1', 'Instituição 2'],
    );
    assert.deepEqual(obterEmissoresCertificado({ emissor: 'Porto Digital · Ampla · SEBRAE' }), [
      'Porto Digital',
      'Ampla',
      'SEBRAE',
    ]);
    assert.deepEqual(obterEmissoresCertificado({ emissor: '  CESAR School ·  · Visagio  ' }), [
      'CESAR School',
      'Visagio',
    ]);
    assert.deepEqual(obterEmissoresCertificado(null), []);
    assert.deepEqual(obterEmissoresCertificado({}), []);
  });

  it('obterEmissoresUnicos contabiliza as 9 instituições reais e deduplica por caixa/espaços', () => {
    const unicosReais = obterEmissoresUnicos();
    assert.equal(unicosReais.length, 9);
    assert.deepEqual(unicosReais, [
      'Cambridge English', 'Alura', 'FORJA Game Studio', 'Porto Digital', 'Ampla',
      'SEBRAE', 'CESAR School', 'Visagio', 'Tempest',
    ]);

    const customizados = [
      { emissor: 'Alura' },
      { emissor: '  alura  ' },
      { emissores: ['CESAR School', 'cesar   school', 'Visagio'] },
    ];
    assert.deepEqual(obterEmissoresUnicos(customizados), ['Alura', 'CESAR School', 'Visagio']);
    assert.deepEqual(obterEmissoresUnicos([]), []);
    assert.deepEqual(obterEmissoresUnicos(null), []);
  });

  it('calcularMetricasProjetos retorna os totais exatos do catálogo e trata bordas sem mutar entrada', () => {
    const reais = calcularMetricasProjetos();
    assert.deepEqual(reais, { total: 21, equipe: 8, linguagens: 7, sistemas: 5, comDemo: 17 });

    const entrada = Object.freeze([
      Object.freeze({ categoria: 'sistemas', papel: 'autor', emEquipe: true, tags: ['C', 'POSIX'], demos: [{ tipo: 'terminal' }] }),
      Object.freeze({ categoria: 'web', papel: 'autor', emEquipe: false, tags: ['Python', 'Docker'] }),
    ]);
    assert.deepEqual(calcularMetricasProjetos(entrada), { total: 2, equipe: 1, linguagens: 2, sistemas: 1, comDemo: 1 });
    assert.deepEqual(calcularMetricasProjetos([]), { total: 0, equipe: 0, linguagens: 0, sistemas: 0, comDemo: 0 });
  });

  it('calcularMetricasCertificados soma trilhas sem duplicar horas e trata bordas', () => {
    const reais = calcularMetricasCertificados();
    assert.deepEqual(reais, { registros: 15, certificados: 18, horas: 132.75, horasInteiras: 132, emissores: 9 });

    const customizados = [
      { emissor: 'Alura', horas: 10, cursos: [{ titulo: 'Curso 1', horas: 5 }, { titulo: 'Curso 2', horas: 5 }] },
      { emissor: 'CESAR School · Visagio', horas: 1.5 },
      { emissor: 'Cambridge', horas: -3 },
      { emissor: 'Extra', horas: Number.NaN },
    ];
    assert.deepEqual(calcularMetricasCertificados(customizados), { registros: 4, certificados: 6, horas: 11.5, horasInteiras: 11, emissores: 5 });
    assert.deepEqual(calcularMetricasCertificados([]), { registros: 0, certificados: 0, horas: 0, horasInteiras: 0, emissores: 0 });
  });

  it('calcularTodasMetricas retorna visão unificada para runtime e build', () => {
    const unificado = calcularTodasMetricas();
    assert.equal(unificado.projetos.total, 21);
    assert.equal(unificado.projetos.equipe, 8);
    assert.equal(unificado.certificados.certificados, 18);
    assert.equal(unificado.certificados.horas, 132.75);
    assert.equal(unificado.certificados.horasInteiras, 132);
    assert.equal(unificado.certificados.emissores, 9);
    assert.deepEqual(unificado.numeros, {
      total: 21,
      equipe: 8,
      linguagens: 7,
      sistemas: 5,
      comDemo: 17,
      registros: 15,
      certificados: 18,
      horas: 132,
      horasExatas: 132.75,
      emissores: 9,
    });

    const vazio = calcularTodasMetricas({ projetos: [], certificados: [] });
    assert.equal(vazio.projetos.total, 0);
    assert.equal(vazio.certificados.certificados, 0);
    assert.equal(vazio.numeros.emissores, 0);
  });
});
