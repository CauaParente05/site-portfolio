import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  dataCertificado,
  escapar,
  formatarData,
  formatarHoras,
  icone,
  linkSeguro,
  montarUrlTag,
  normalizar,
  slug,
} from '../js/utils.js';

describe('escapar (RN11)', () => {
  it('escapa &, <, >, " e \' para entidades numéricas compatíveis com atributos HTML', () => {
    const entrada = `<a href="x?a=1&b=2" title='oi'>&</a>`;

    const resultado = escapar(entrada);

    assert.equal(
      resultado,
      '&#60;a href=&#34;x?a=1&#38;b=2&#34; title=&#39;oi&#39;&#62;&#38;&#60;/a&#62;',
    );
  });

  it('preserva texto comum com acentos e trata null/undefined como string vazia', () => {
    assert.equal(escapar('Portfólio de Cauã'), 'Portfólio de Cauã');
    assert.equal(escapar(null), '');
    assert.equal(escapar(undefined), '');
    assert.equal(escapar(''), '');
    assert.equal(escapar(42), '42');
    assert.equal(escapar(0), '0');
  });
});

describe('linkSeguro (RN11)', () => {
  it('aceita URLs https válidas, remove espaços nas bordas e escapa caracteres HTML', () => {
    assert.equal(
      linkSeguro('https://github.com/cauaparente/repo'),
      'https://github.com/cauaparente/repo',
    );
    assert.equal(
      linkSeguro('  https://cursos.alura.com.br/cert?id=1&ref="ok"  '),
      'https://cursos.alura.com.br/cert?id=1&#38;ref=&#34;ok&#34;',
    );
    assert.equal(
      linkSeguro('HTTPS://example.com/caminho'),
      'HTTPS://example.com/caminho',
    );
  });

  it('aceita caminhos relativos da mesma origem quando apenasHttps é false (padrão)', () => {
    assert.equal(linkSeguro('portfolio.html?q=MySQL'), 'portfolio.html?q=MySQL');
    assert.equal(linkSeguro('/curriculo.html'), '/curriculo.html');
    assert.equal(linkSeguro('./jogos/metroid/index.html'), './jogos/metroid/index.html');
    assert.equal(linkSeguro('#contato'), '#contato');
    assert.equal(linkSeguro('?categoria=web&papel=autor'), '?categoria=web&#38;papel=autor');
    assert.equal(linkSeguro('portfolio.html', null), 'portfolio.html');
  });

  it('rejeita caminhos relativos quando apenasHttps é true e aceita apenas https:', () => {
    assert.equal(
      linkSeguro('https://cursos.alura.com.br/verify/abc', { apenasHttps: true }),
      'https://cursos.alura.com.br/verify/abc',
    );
    assert.equal(linkSeguro('portfolio.html', { apenasHttps: true }), '#');
    assert.equal(linkSeguro('/curriculo.html', { apenasHttps: true }), '#');
    assert.equal(linkSeguro('#contato', { apenasHttps: true }), '#');
    assert.equal(linkSeguro('http://cursos.alura.com.br', { apenasHttps: true }), '#');
  });

  it('rejeita esquemas perigosos ou não permitidos (javascript:, data:, vbscript:, http:, mailto:)', () => {
    const urlsMaliciosas = [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      '  javascript:alert(1)  ',
      'java\tscript:alert(1)',
      'java\nscript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'http://evil.com/phishing',
      'http://origem.local/falso',
      'mailto:alguem@example.com',
      'ftp://files.example.com/a',
      'https:evil.com',
    ];

    for (const url of urlsMaliciosas) {
      assert.equal(linkSeguro(url), '#', `esperava rejeitar ${JSON.stringify(url)}`);
      assert.equal(
        linkSeguro(url, { apenasHttps: true }),
        '#',
        `esperava rejeitar com apenasHttps: ${JSON.stringify(url)}`,
      );
    }
  });

  it('rejeita URLs protocol-relative e variantes com contrabarra', () => {
    const protocolRelative = [
      '//evil.com',
      '//evil.com/caminho',
      '  //evil.com/caminho  ',
      '/\\evil.com',
      '\\/evil.com',
      '\\\\evil.com',
      '/\t/evil.com',
    ];

    for (const url of protocolRelative) {
      assert.equal(linkSeguro(url), '#', `esperava rejeitar ${JSON.stringify(url)}`);
      assert.equal(
        linkSeguro(url, { apenasHttps: true }),
        '#',
        `esperava rejeitar com apenasHttps: ${JSON.stringify(url)}`,
      );
    }
  });

  it('rejeita null, undefined, não-string, vazio e somente espaços', () => {
    for (const entrada of [null, undefined, '', '   ', '\t\n', 123, {}, []]) {
      assert.equal(linkSeguro(entrada), '#');
      assert.equal(linkSeguro(entrada, { apenasHttps: true }), '#');
    }
  });
});

describe('icone (RN11)', () => {
  it('renderiza markup SVG com classe padrão e aria-hidden="true"', () => {
    assert.equal(
      icone('i-github'),
      '<svg class="icone" aria-hidden="true"><use href="#i-github"></use></svg>',
    );
  });

  it('permite classe customizada e escapa id e classe contra injeção HTML', () => {
    assert.equal(
      icone('i-externo', 'icone externo'),
      '<svg class="icone externo" aria-hidden="true"><use href="#i-externo"></use></svg>',
    );
    assert.equal(
      icone('x"><script>', 'a" onclick="x'),
      '<svg class="a&#34; onclick=&#34;x" aria-hidden="true"><use href="#x&#34;&#62;&#60;script&#62;"></use></svg>',
    );
  });
});

describe('formatarData (ABNT NBR 6023)', () => {
  it('formata todos os 12 meses conforme ABNT com "maio" sem ponto', () => {
    const esperados = [
      ['2025-01', 'jan. 2025'],
      ['2025-02', 'fev. 2025'],
      ['2025-03', 'mar. 2025'],
      ['2025-04', 'abr. 2025'],
      ['2025-05', 'maio 2025'],
      ['2025-06', 'jun. 2025'],
      ['2025-07', 'jul. 2025'],
      ['2025-08', 'ago. 2025'],
      ['2025-09', 'set. 2025'],
      ['2025-10', 'out. 2025'],
      ['2025-11', 'nov. 2025'],
      ['2025-12', 'dez. 2025'],
    ];

    for (const [entrada, esperado] of esperados) {
      assert.equal(formatarData(entrada), esperado);
    }
  });

  it('retorna string vazia para formatos inválidos ou meses fora de 1..12', () => {
    const invalidos = [
      '2025-00',
      '2025-13',
      '2025-5',
      '25-05',
      '2025-05-14',
      'abcd-05',
      '',
      null,
      undefined,
      202505,
    ];

    for (const entrada of invalidos) {
      assert.equal(formatarData(entrada), '', `esperava "" para ${JSON.stringify(entrada)}`);
    }
  });
});

describe('dataCertificado (ABNT NBR 6023)', () => {
  it('formata AAAA-MM-DD sem zero à esquerda no dia e com mês ABNT', () => {
    assert.equal(dataCertificado('2025-06-14'), '14 jun. 2025');
    assert.equal(dataCertificado('2025-05-03'), '3 maio 2025');
    assert.equal(dataCertificado('2026-01-01'), '1 jan. 2026');
    assert.equal(dataCertificado('2024-12-31'), '31 dez. 2024');
  });

  it('retorna string vazia para formato inválido, mês fora de 1..12 ou dia fora de 1..31', () => {
    const invalidos = [
      '2025-00-14',
      '2025-13-14',
      '2025-06-00',
      '2025-06-32',
      '2025-6-14',
      '2025-06-4',
      '2025-06',
      '25-06-14',
      'invalido',
      '',
      null,
      undefined,
    ];

    for (const entrada of invalidos) {
      assert.equal(dataCertificado(entrada), '', `esperava "" para ${JSON.stringify(entrada)}`);
    }
  });
});

describe('formatarHoras (padrão SI)', () => {
  it('formata horas inteiras, horas com minutos e apenas minutos', () => {
    assert.equal(formatarHoras(8), '8 h');
    assert.equal(formatarHoras(1), '1 h');
    assert.equal(formatarHoras(1.5), '1 h 30 min');
    assert.equal(formatarHoras(1.25), '1 h 15 min');
    assert.equal(formatarHoras(0.5), '30 min');
    assert.equal(formatarHoras(0.25), '15 min');
  });

  it('arredonda para total de minutos evitando "1 h 60 min"', () => {
    assert.equal(formatarHoras(1.999), '2 h');
    assert.equal(formatarHoras(0.999), '1 h');
  });

  it('retorna string vazia para valores <= 0, não-finitos, arredondados a 0 ou não numéricos', () => {
    const invalidos = [0, -1, -0.5, 0.001, Number.NaN, Infinity, -Infinity, null, undefined, '8'];

    for (const entrada of invalidos) {
      assert.equal(formatarHoras(entrada), '', `esperava "" para ${JSON.stringify(entrada)}`);
    }
  });
});

describe('slug', () => {
  it('normaliza acentos, converte para minúsculas, substitui separadores por hífen e limpa bordas', () => {
    assert.equal(slug('HEALTH-SEC'), 'health-sec');
    assert.equal(slug('SENSE · SEBRAE-PE'), 'sense-sebrae-pe');
    assert.equal(slug('Caça às Estrelas'), 'caca-as-estrelas');
    assert.equal(slug('CESAR 30 anos'), 'cesar-30-anos');
    assert.equal(slug('  ---Ação & Reação!---  '), 'acao-reacao');
  });

  it('trata null, undefined, vazio e entradas sem caracteres alfanuméricos como string vazia', () => {
    assert.equal(slug(null), '');
    assert.equal(slug(undefined), '');
    assert.equal(slug(''), '');
    assert.equal(slug('!!! --- ???'), '');
  });
});

describe('normalizar', () => {
  it('remove diacríticos e converte para minúsculas preservando espaços e pontuação', () => {
    assert.equal(normalizar('Sincronização Automática'), 'sincronizacao automatica');
    assert.equal(normalizar('FastAPI & MySQL'), 'fastapi & mysql');
    assert.equal(normalizar('ÁÉÍÓÚÇÃÕÜ'), 'aeioucaou');
  });

  it('trata null, undefined e vazio como string vazia', () => {
    assert.equal(normalizar(null), '');
    assert.equal(normalizar(undefined), '');
    assert.equal(normalizar(''), '');
  });
});

describe('montarUrlTag (RN07, RN11)', () => {
  it('monta URL relativa segura codificando tags comuns, espaços nas bordas e caracteres especiais', () => {
    assert.equal(montarUrlTag('MySQL'), 'portfolio.html?q=MySQL');
    assert.equal(montarUrlTag('C#'), 'portfolio.html?q=C%23');
    assert.equal(montarUrlTag('C++'), 'portfolio.html?q=C%2B%2B');
    assert.equal(montarUrlTag('  MySQL  '), 'portfolio.html?q=MySQL');
    assert.equal(montarUrlTag('Estruturas de dados'), 'portfolio.html?q=Estruturas%20de%20dados');
  });

  it('codifica payloads de XSS e esquemas perigosos como query string segura', () => {
    assert.equal(montarUrlTag('<script>'), 'portfolio.html?q=%3Cscript%3E');
    assert.equal(
      montarUrlTag('javascript:alert(1)'),
      'portfolio.html?q=javascript%3Aalert(1)',
    );
    assert.equal(montarUrlTag("O'Reilly"), 'portfolio.html?q=O%27Reilly');
  });

  it('retorna null para vazio, somente espaços, tipos inválidos e caracteres de controle', () => {
    const invalidas = [
      '',
      '   ',
      null,
      undefined,
      123,
      {},
      [],
      '\n',
      'MySQL\n',
      '\nMySQL',
      'My\nSQL',
      '\0',
      'My\0SQL',
      'My\tSQL',
      'My\x7fSQL',
    ];

    for (const entrada of invalidas) {
      assert.equal(
        montarUrlTag(entrada),
        null,
        `esperava null para ${JSON.stringify(entrada)}`,
      );
    }
  });
});
