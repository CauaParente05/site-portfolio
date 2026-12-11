/**
 * Funções puras de validação do perfil, montagem de dados do currículo e
 * renderização segura de selo de disponibilidade e seções do CV (F2, RN03, RN04, RN05, RN11).
 * Sem acesso a `window`, `document` nem `location`, permitindo execução direta em `node:test`.
 */

import { CERTIFICADOS } from '../dados/certificados.js';
import { PERFIL } from '../dados/perfil.js';
import { PROJETOS } from '../dados/projetos.js';
import { obterSlugProjeto } from './estudo-caso-logica.js';
import { calcularTodasMetricas, ehProjetoEmEquipe } from './metricas.js';
import { dataCertificado, escapar, formatarData, formatarHoras, linkSeguro } from './utils.js';

const REGEX_EMAIL = /^[^\s@<>'"`]+@[^\s@<>'"`]+\.[^\s@<>'"`]+$/;
const REGEX_CARACTERES_HTML = /[<>"']/;

const GRUPOS_STACK = Object.freeze([
  Object.freeze({ chave: 'linguagens', rotulo: 'Linguagens' }),
  Object.freeze({ chave: 'frameworks', rotulo: 'Frameworks e bibliotecas' }),
  Object.freeze({ chave: 'dadosFerramentas', rotulo: 'Dados e ferramentas' }),
]);

const ehTextoPreenchido = (valor) => typeof valor === 'string' && valor.trim().length > 0;
const ehObjetoPlano = (valor) => Boolean(valor) && typeof valor === 'object' && !Array.isArray(valor);
const limparTexto = (valor) => String(valor ?? '').trim();
const limparListaTextos = (lista) => (Array.isArray(lista) ? lista.filter(ehTextoPreenchido).map((item) => item.trim()) : []);
const juntarPartes = (partes) => partes.filter(ehTextoPreenchido).map((trecho) => trecho.trim()).join(' · ');
const linkExternoHtml = (href, texto) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${escapar(texto)}</a>`;
const secaoCurriculo = (id, titulo, conteudo) =>
  `<section class="cv-secao" id="${id}" aria-labelledby="titulo-${id}"><h2 class="cv-secao-titulo" id="titulo-${id}">${escapar(titulo)}</h2>${conteudo}</section>`;
const contemCaractereControle = (texto) => [...texto].some((c) => c.charCodeAt(0) <= 0x1f || c.charCodeAt(0) === 0x7f);

const ehEmailValido = (email) =>
  ehTextoPreenchido(email) && !contemCaractereControle(email.trim()) && REGEX_EMAIL.test(email.trim());

const normalizarUrlHttps = (url) => {
  if (!ehTextoPreenchido(url)) return null;
  const limpa = url.trim();
  return linkSeguro(limpa, { apenasHttps: true }) === '#' ? null : limpa;
};

function sanitizarHrefHttpsRender(url) {
  if (!ehTextoPreenchido(url)) return null;
  const limpa = url.trim();
  if (contemCaractereControle(limpa) || REGEX_CARACTERES_HTML.test(limpa)) return null;
  // Decodifica apenas & já escapado por linkSeguro antes de revalidar com new URL() (RN11).
  const candidata = limpa.replace(/&#38;/g, '&');
  const segura = linkSeguro(candidata, { apenasHttps: true });
  return segura === '#' ? null : segura;
}

function sanitizarHrefMailtoRender(href) {
  if (!ehTextoPreenchido(href) || !href.trim().toLowerCase().startsWith('mailto:')) return null;
  const email = href.trim().slice('mailto:'.length).trim();
  return ehEmailValido(email) ? `mailto:${escapar(email)}` : null;
}

function obterPapelRotulo(projeto) {
  const emEquipe = ehProjetoEmEquipe(projeto);
  if (projeto?.papel === 'colaborador') return 'Colaborador · em equipe';
  if (projeto?.papel === 'autor') return emEquipe ? 'Autor · em equipe' : 'Autor';
  return emEquipe ? 'Em equipe' : '';
}

function validarCamposTexto(alvo, campos, erros, prefixo = '') {
  for (const campo of campos) {
    if (!ehTextoPreenchido(alvo[campo])) {
      erros.push(`Campo obrigatório "${prefixo ? `${prefixo}.${campo}` : campo}" deve ser uma string não vazia.`);
    }
  }
}

function validarListaTextos(lista, nomeCampo, erros) {
  if (!Array.isArray(lista) || lista.length === 0) erros.push(`Campo "${nomeCampo}" deve ser um array não vazio.`);
  else if (lista.some((item) => !ehTextoPreenchido(item))) erros.push(`Campo "${nomeCampo}" deve conter apenas strings não vazias.`);
}

function validarColecaoObjetos(lista, nomeCampo, camposObrigatorios, erros) {
  if (!Array.isArray(lista) || lista.length === 0) {
    erros.push(`Campo obrigatório "${nomeCampo}" deve ser um array não vazio.`);
    return;
  }
  if (lista.some((item) => !ehObjetoPlano(item) || camposObrigatorios.some((c) => !ehTextoPreenchido(item[c])))) {
    erros.push(`Cada item de "${nomeCampo}" deve possuir ${camposObrigatorios.join(' e ')} preenchidos.`);
  }
}

/**
 * Valida o schema completo do objeto `PERFIL`, conferindo campos textuais,
 * disponibilidade, URLs `https:` de contato, formação, stack, idiomas e nota de
 * privacidade do currículo (RN04, RN05, RN11).
 *
 * @param {unknown} perfil Objeto de perfil a validar.
 * @returns {{ valido: boolean, erros: string[] }} Resultado consolidado com lista de erros encontrados.
 */
export function validarPerfil(perfil) {
  if (!ehObjetoPlano(perfil)) return { valido: false, erros: ['Perfil deve ser um objeto válido.'] };

  const erros = [];
  validarCamposTexto(perfil, ['nome', 'nomeCompleto', 'titulo', 'local'], erros);
  if (typeof perfil.anoRodape !== 'number' || !Number.isInteger(perfil.anoRodape) || perfil.anoRodape < 2000) {
    erros.push('Campo obrigatório "anoRodape" deve ser um ano inteiro válido.');
  }

  if (!ehObjetoPlano(perfil.disponibilidade)) {
    erros.push('Campo obrigatório "disponibilidade" deve ser um objeto.');
  } else {
    if (typeof perfil.disponibilidade.ativa !== 'boolean') erros.push('Campo "disponibilidade.ativa" deve ser booleano.');
    validarCamposTexto(perfil.disponibilidade, ['texto', 'foco', 'local'], erros, 'disponibilidade');
  }

  if (!ehObjetoPlano(perfil.contato)) erros.push('Campo obrigatório "contato" deve ser um objeto.');
  else {
    if (!ehEmailValido(perfil.contato.email)) erros.push('Campo "contato.email" deve ser um e-mail válido.');
    for (const campo of ['linkedin', 'github', 'portfolio']) {
      if (linkSeguro(perfil.contato[campo], { apenasHttps: true }) === '#') erros.push(`Campo "contato.${campo}" deve ser uma URL https: válida.`);
    }
  }

  validarColecaoObjetos(perfil.formacao, 'formacao', ['curso', 'instituicao'], erros);
  if (!ehObjetoPlano(perfil.stack)) erros.push('Campo obrigatório "stack" deve ser um objeto.');
  else for (const { chave } of GRUPOS_STACK) validarListaTextos(perfil.stack[chave], `stack.${chave}`, erros);

  validarColecaoObjetos(perfil.idiomas, 'idiomas', ['nome', 'nivel'], erros);
  if (!ehObjetoPlano(perfil.curriculo) || !ehTextoPreenchido(perfil.curriculo.notaPrivacidade)) {
    erros.push('Campo obrigatório "curriculo.notaPrivacidade" deve ser uma string não vazia.');
  }

  return { valido: erros.length === 0, erros };
}

/**
 * Remove protocolo (`https://`/`http://`), prefixo `www.` inicial e barras finais
 * de uma URL para exibição limpa no currículo.
 *
 * @param {unknown} url Endereço a encurtar.
 * @returns {string} URL resumida para leitura humana ou `''` quando inválida/vazia.
 */
export function encurtarUrlExibicao(url) {
  if (!ehTextoPreenchido(url)) return '';
  return url.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
}

function montarContatosSeguros(perfil) {
  const contatos = [];
  const contato = ehObjetoPlano(perfil?.contato) ? perfil.contato : {};
  if (ehEmailValido(contato.email)) {
    const email = contato.email.trim();
    contatos.push({ rotulo: 'E-mail', texto: email, href: `mailto:${email}`, externo: false });
  }
  for (const [chave, rotulo] of [['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['portfolio', 'Portfólio']]) {
    const href = normalizarUrlHttps(contato[chave]);
    if (href) contatos.push({ rotulo, texto: encurtarUrlExibicao(contato[chave]), href, externo: true });
  }
  if (ehTextoPreenchido(perfil?.local)) {
    contatos.push({ rotulo: 'Local', texto: perfil.local.trim(), href: null, externo: false });
  }
  return contatos;
}

function montarProjetoCurriculo(projeto) {
  const privado = Boolean(projeto?.privado);
  const repoUrl = privado ? null : normalizarUrlHttps(projeto?.repo);
  return {
    titulo: limparTexto(projeto?.titulo),
    slug: obterSlugProjeto(projeto),
    contexto: limparTexto(projeto?.contexto),
    dataFormatada: formatarData(projeto?.data),
    papelRotulo: obterPapelRotulo(projeto),
    descricao: limparTexto(projeto?.descricao),
    meuPapel: ehTextoPreenchido(projeto?.estudoDeCaso?.meuPapel) ? projeto.estudoDeCaso.meuPapel.trim() : '',
    tags: limparListaTextos(projeto?.tags),
    privado,
    repoUrl,
    repoRotulo: repoUrl ? encurtarUrlExibicao(projeto?.repo) : '',
  };
}

function montarCertificadoCurriculo(certificado) {
  return {
    titulo: limparTexto(certificado?.titulo),
    emissor: limparTexto(certificado?.emissor),
    dataFormatada: dataCertificado(certificado?.data),
    horasFormatadas: certificado?.horas ? formatarHoras(certificado.horas) : '',
    detalhe: limparTexto(certificado?.detalhe),
    verificarUrl: certificado?.verificar ? normalizarUrlHttps(certificado.verificar) : null,
  };
}

/**
 * Monta a estrutura normalizada de entrada para renderização do currículo a partir
 * do perfil, projetos em destaque, certificados principais e métricas agregadas
 * (F2, RN03, RN04, RN08, RN09, RN11).
 *
 * @param {{ perfil?: typeof PERFIL, projetos?: typeof PROJETOS, certificados?: typeof CERTIFICADOS, metricas?: ReturnType<typeof calcularTodasMetricas> }} [opcoes={}] Fontes opcionais para sobrescrever os catálogos padrão.
 * @returns {{ nome: string, nomeCompleto: string, titulo: string, local: string, disponibilidade: { ativa: boolean, texto: string, foco: string, local: string } | null, contatos: Array<{ rotulo: string, texto: string, href: string | null, externo: boolean }>, resumo: string, foco: string, formacao: Array<{ curso: string, instituicao: string, local: string, status: string }>, projetos: Array<object>, stack: Array<{ rotulo: string, itens: string[] }>, certificados: Array<object>, resumoTotalCertificados: string, idiomas: Array<{ nome: string, nivel: string }>, notaPrivacidade: string }} Dados consolidados do currículo.
 */
export function montarDadosCurriculo({ perfil = PERFIL, projetos = PROJETOS, certificados = CERTIFICADOS, metricas } = {}) {
  const listaProjetos = Array.isArray(projetos) ? projetos : [];
  const listaCertificados = Array.isArray(certificados) ? certificados : [];
  const numeros = (metricas ?? calcularTodasMetricas({ projetos: listaProjetos, certificados: listaCertificados }))?.numeros ?? {
    certificados: 0, horas: 0, emissores: 0,
  };

  const disponibilidade = ehObjetoPlano(perfil?.disponibilidade)
    ? {
        ativa: Boolean(perfil.disponibilidade.ativa),
        texto: limparTexto(perfil.disponibilidade.texto),
        foco: limparTexto(perfil.disponibilidade.foco),
        local: limparTexto(perfil.disponibilidade.local),
      }
    : null;

  const formacao = (Array.isArray(perfil?.formacao) ? perfil.formacao : [])
    .filter((i) => ehObjetoPlano(i) && ehTextoPreenchido(i.curso))
    .map((i) => ({ curso: i.curso.trim(), instituicao: limparTexto(i.instituicao), local: limparTexto(i.local), status: limparTexto(i.status) }));

  const stack = ehObjetoPlano(perfil?.stack)
    ? GRUPOS_STACK.map(({ chave, rotulo }) => ({ rotulo, itens: limparListaTextos(perfil.stack[chave]) })).filter((g) => g.itens.length > 0)
    : [];

  const idiomas = (Array.isArray(perfil?.idiomas) ? perfil.idiomas : [])
    .filter((i) => ehObjetoPlano(i) && ehTextoPreenchido(i.nome))
    .map((i) => ({ nome: i.nome.trim(), nivel: limparTexto(i.nivel) }));

  return {
    nome: limparTexto(perfil?.nome),
    nomeCompleto: limparTexto(perfil?.nomeCompleto || perfil?.nome),
    titulo: limparTexto(perfil?.titulo),
    local: limparTexto(perfil?.local),
    disponibilidade,
    contatos: montarContatosSeguros(perfil),
    resumo: limparTexto(perfil?.resumo),
    foco: disponibilidade?.foco ?? '',
    formacao,
    projetos: listaProjetos.filter((p) => p?.destaque === true).map(montarProjetoCurriculo),
    stack,
    certificados: listaCertificados.filter((c) => c?.destaque === true).map(montarCertificadoCurriculo),
    resumoTotalCertificados:
      numeros.certificados > 0
        ? `Total no portfólio: ${numeros.certificados} certificados · ${numeros.horas} h · ${numeros.emissores} instituições.`
        : '',
    idiomas,
    notaPrivacidade: limparTexto(perfil?.curriculo?.notaPrivacidade),
  };
}

/**
 * Renderiza o HTML seguro do selo de disponibilidade quando `ativa === true` e
 * `texto` está preenchido; retorna `''` caso contrário para evitar markup vazio (F2, RN04, RN11).
 *
 * @param {{ ativa?: boolean, texto?: string, local?: string } | null | undefined} disponibilidade Configuração de disponibilidade.
 * @param {{ atrasoMs?: number }} [opcoes={}] Opções seguras de renderização (`atrasoMs` finito gera `data-entrada`).
 * @returns {string} Markup HTML escapado do selo ou `''`.
 */
export function renderizarSeloDisponibilidadeHtml(disponibilidade, opcoes = {}) {
  const texto = limparTexto(disponibilidade?.texto);
  if (!disponibilidade?.ativa || !texto) return '';

  const local = limparTexto(disponibilidade?.local);
  const atraso = opcoes?.atrasoMs;
  const extras =
    typeof atraso === 'number' && Number.isFinite(atraso) && atraso >= 0
      ? ` data-entrada style="--atraso:${Math.round(atraso)}ms"`
      : '';
  const blocoLocal = local ? `<span class="selo-disponibilidade-local" data-disponibilidade-local>${escapar(local)}</span>` : '';

  return `<p class="selo-disponibilidade" data-disponibilidade${extras}><span class="selo-disponibilidade-ponto" aria-hidden="true"></span><span class="selo-disponibilidade-texto" data-disponibilidade-texto>${escapar(texto)}</span>${blocoLocal}</p>`;
}

/**
 * Renderiza o HTML seguro do cabeçalho do currículo (`#cv-cabecalho`), com nome,
 * título, selo de disponibilidade e lista de contatos sanitizados (F2, RN04, RN11).
 *
 * @param {ReturnType<typeof montarDadosCurriculo> | null | undefined} dadosCurriculo Dados estruturados do currículo.
 * @returns {string} Markup HTML escapado para inserção em `#cv-cabecalho`.
 */
export function renderizarCabecalhoCurriculoHtml(dadosCurriculo) {
  if (!ehObjetoPlano(dadosCurriculo)) return '';

  const partes = [];
  const nome = ehTextoPreenchido(dadosCurriculo.nomeCompleto) ? dadosCurriculo.nomeCompleto.trim() : limparTexto(dadosCurriculo.nome);
  if (nome) partes.push(`<h1 class="cv-nome" id="cv-nome">${escapar(nome)}</h1>`);
  if (ehTextoPreenchido(dadosCurriculo.titulo)) partes.push(`<p class="cv-titulo">${escapar(dadosCurriculo.titulo.trim())}</p>`);
  const selo = renderizarSeloDisponibilidadeHtml(dadosCurriculo.disponibilidade);
  if (selo) partes.push(selo);

  const itensContato = (Array.isArray(dadosCurriculo.contatos) ? dadosCurriculo.contatos : [])
    .map((contato) => {
      const rotulo = limparTexto(contato?.rotulo);
      const texto = limparTexto(contato?.texto);
      if (!rotulo || !texto) return '';
      const hrefBruto = typeof contato?.href === 'string' ? contato.href.trim() : '';
      let valorHtml = `<span>${escapar(texto)}</span>`;
      if (hrefBruto.toLowerCase().startsWith('mailto:')) {
        const mailtoSeguro = sanitizarHrefMailtoRender(hrefBruto);
        if (mailtoSeguro) valorHtml = `<a href="${mailtoSeguro}">${escapar(texto)}</a>`;
      } else if (hrefBruto) {
        const httpsSeguro = sanitizarHrefHttpsRender(hrefBruto);
        if (httpsSeguro) valorHtml = linkExternoHtml(httpsSeguro, texto);
      }
      return `<li><span class="cv-contato-rotulo">${escapar(rotulo)}</span>${valorHtml}</li>`;
    })
    .filter(Boolean);

  if (itensContato.length > 0) partes.push(`<ul class="cv-contatos">${itensContato.join('')}</ul>`);
  return partes.join('');
}

function renderizarGradeFormacaoIdiomas(dados) {
  const itensFormacao = (Array.isArray(dados.formacao) ? dados.formacao : [])
    .filter((i) => ehObjetoPlano(i) && ehTextoPreenchido(i.curso))
    .map((i) => {
      const status = ehTextoPreenchido(i.status) ? `<span class="cv-meta">${escapar(i.status.trim())}</span>` : '';
      const sub = juntarPartes([i.instituicao, i.local]);
      return `<li><div class="cv-item-topo"><h3>${escapar(i.curso.trim())}</h3>${status}</div>${sub ? `<p class="cv-sub">${escapar(sub)}</p>` : ''}</li>`;
    });
  const secaoFormacao = itensFormacao.length > 0 ? secaoCurriculo('cv-formacao', 'Formação', `<ul class="cv-formacao">${itensFormacao.join('')}</ul>`) : '';

  const itensIdiomas = (Array.isArray(dados.idiomas) ? dados.idiomas : [])
    .filter((i) => ehObjetoPlano(i) && ehTextoPreenchido(i.nome))
    .map((i) => `<li><span class="cv-idioma-nome">${escapar(i.nome.trim())}</span>${ehTextoPreenchido(i.nivel) ? `<span class="cv-meta">${escapar(i.nivel.trim())}</span>` : ''}</li>`);
  const secaoIdiomas = itensIdiomas.length > 0 ? secaoCurriculo('cv-idiomas', 'Idiomas', `<ul class="cv-idiomas">${itensIdiomas.join('')}</ul>`) : '';

  return secaoFormacao || secaoIdiomas ? `<div class="cv-grade-dupla">${secaoFormacao}${secaoIdiomas}</div>` : '';
}

function renderizarLinkProjeto(projeto) {
  // RN03: projeto privado nunca renderiza link de repositório.
  if (projeto.privado === true) return '<p class="cv-projeto-link cv-projeto-privado">Código privado</p>';
  const hrefSeguro = sanitizarHrefHttpsRender(projeto.repoUrl);
  if (!hrefSeguro) return '';
  const urlBruta = String(projeto.repoUrl ?? '').trim().replace(/&#38;/g, '&');
  const rotulo = ehTextoPreenchido(projeto.repoRotulo) ? projeto.repoRotulo.trim() : encurtarUrlExibicao(urlBruta);
  return `<p class="cv-projeto-link">${linkExternoHtml(hrefSeguro, rotulo)}</p>`;
}

function renderizarSecaoProjetos(dados) {
  const itens = (Array.isArray(dados.projetos) ? dados.projetos : [])
    .filter((p) => ehObjetoPlano(p) && ehTextoPreenchido(p.titulo))
    .map((p) => {
      const data = ehTextoPreenchido(p.dataFormatada) ? `<span class="cv-meta">${escapar(p.dataFormatada.trim())}</span>` : '';
      const sub = juntarPartes([p.contexto, p.papelRotulo]);
      const tags = limparListaTextos(p.tags);
      return `<li class="cv-projeto"><div class="cv-item-topo"><h3>${escapar(p.titulo.trim())}</h3>${data}</div>${sub ? `<p class="cv-sub">${escapar(sub)}</p>` : ''}${ehTextoPreenchido(p.descricao) ? `<p class="cv-descricao">${escapar(p.descricao.trim())}</p>` : ''}${ehTextoPreenchido(p.meuPapel) ? `<p class="cv-papel"><strong>Meu papel:</strong> ${escapar(p.meuPapel.trim())}</p>` : ''}${tags.length > 0 ? `<p class="cv-tags">${escapar(tags.join(' · '))}</p>` : ''}${renderizarLinkProjeto(p)}</li>`;
    });
  return itens.length > 0 ? secaoCurriculo('cv-projetos', 'Projetos em destaque', `<ol class="cv-projetos">${itens.join('')}</ol>`) : '';
}

function renderizarSecaoCertificados(dados) {
  const itens = (Array.isArray(dados.certificados) ? dados.certificados : [])
    .filter((c) => ehObjetoPlano(c) && ehTextoPreenchido(c.titulo))
    .map((c) => {
      const meta = juntarPartes([c.emissor, c.dataFormatada, c.horasFormatadas]);
      const hrefSeguro = sanitizarHrefHttpsRender(c.verificarUrl);
      return `<li class="cv-cert"><div class="cv-item-topo"><h3>${escapar(c.titulo.trim())}</h3>${meta ? `<span class="cv-meta">${escapar(meta)}</span>` : ''}</div>${ehTextoPreenchido(c.detalhe) ? `<p class="cv-descricao">${escapar(c.detalhe.trim())}</p>` : ''}${hrefSeguro ? `<p class="cv-cert-link">${linkExternoHtml(hrefSeguro, 'Verificar certificado')}</p>` : ''}</li>`;
    });
  if (itens.length === 0) return '';
  const resumo = ehTextoPreenchido(dados.resumoTotalCertificados) ? `<p class="cv-certs-resumo">${escapar(dados.resumoTotalCertificados.trim())}</p>` : '';
  return secaoCurriculo('cv-certificados', 'Certificações principais', `<ul class="cv-certs">${itens.join('')}</ul>${resumo}`);
}

/**
 * Renderiza o HTML seguro do corpo principal do currículo (`#cv-corpo`), omitindo
 * automaticamente qualquer seção vazia para evitar headings órfãos e aplicando
 * escape HTML e bloqueio de links inseguros ou privados (F2, RN03, RN05, RN11).
 *
 * @param {ReturnType<typeof montarDadosCurriculo> | null | undefined} dadosCurriculo Dados estruturados do currículo.
 * @returns {string} Markup HTML escapado para inserção em `#cv-corpo`.
 */
export function renderizarCorpoCurriculoHtml(dadosCurriculo) {
  if (!ehObjetoPlano(dadosCurriculo)) return '';

  const resumo = limparTexto(dadosCurriculo.resumo);
  const foco = limparTexto(dadosCurriculo.foco);
  const secaoResumo = resumo || foco
    ? secaoCurriculo('cv-resumo', 'Resumo', `${resumo ? `<p class="cv-resumo-texto">${escapar(resumo)}</p>` : ''}${foco ? `<p class="cv-foco"><strong>Foco:</strong> ${escapar(foco)}</p>` : ''}`)
    : '';
  const gruposStack = (Array.isArray(dadosCurriculo.stack) ? dadosCurriculo.stack : [])
    .filter((g) => ehObjetoPlano(g) && ehTextoPreenchido(g.rotulo) && limparListaTextos(g.itens).length > 0)
    .map((g) => `<div class="cv-stack-grupo"><dt>${escapar(g.rotulo.trim())}</dt><dd>${escapar(limparListaTextos(g.itens).join(' · '))}</dd></div>`);
  const secaoStack = gruposStack.length > 0 ? secaoCurriculo('cv-stack', 'Stack técnica', `<dl class="cv-stack">${gruposStack.join('')}</dl>`) : '';
  const nota = ehTextoPreenchido(dadosCurriculo.notaPrivacidade) ? `<p class="cv-nota">${escapar(dadosCurriculo.notaPrivacidade.trim())}</p>` : '';

  return [secaoResumo, renderizarGradeFormacaoIdiomas(dadosCurriculo), renderizarSecaoProjetos(dadosCurriculo), secaoStack, renderizarSecaoCertificados(dadosCurriculo), nota]
    .filter(Boolean)
    .join('');
}
