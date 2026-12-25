/**
 * Demonstrações interativas dos projetos: jogos WebAssembly, sites isolados,
 * vídeos locais, imagens e sessões gravadas de terminal (carregadas sob demanda
 * a partir de `midia/terminais.js` via `globalThis.TERMINAIS`).
 */

import { PROJETOS } from '../dados/projetos.js';
import { buscarProjetoPorSlug } from './estudo-caso-logica.js';
import { ICONE_DEMO } from './projetos.js';
import { escapar, icone, linkSeguro } from './utils.js';

const ROTULO_TIPO = {
  jogo: 'Jogo no navegador',
  site: 'Site ao vivo',
  video: 'Vídeo',
  terminal: 'Terminal',
  imagem: 'Imagem',
};

const ESC = String.fromCharCode(0x1b);
const REGEX_ANSI = new RegExp(`${ESC}\\[[0-9;?]*[A-Za-z]`, 'g');
const REGEX_LIMPAR_TELA = new RegExp(
  `${ESC}\\[2J${ESC}\\[H|${ESC}\\[H${ESC}\\[2J|${ESC}\\[2J`,
);
const REGEX_PROPORCAO = /^\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?$/;

let dialogo = null;
let palco = null;
let abas = null;
let legenda = null;
let tituloEl = null;
let tipoEl = null;
let novaAba = null;
let projetoAtual = null;
let terminalAtivo = null;
let promessaTerminais = null;
let callbackAoFechar = null;
let iniciado = false;

function ehDispositivoToque() {
  try {
    return window.matchMedia('(pointer: coarse)').matches;
  } catch {
    // Fallback conservador quando matchMedia não está disponível.
    return false;
  }
}

function carregarTerminais() {
  if (globalThis.TERMINAIS) return Promise.resolve();
  promessaTerminais ??= new Promise((resolver, rejeitar) => {
    const script = document.createElement('script');
    script.src = 'midia/terminais.js';
    script.onload = resolver;
    script.onerror = () => {
      promessaTerminais = null;
      rejeitar(new Error('Falha ao carregar midia/terminais.js'));
    };
    document.head.appendChild(script);
  });
  return promessaTerminais;
}

class Terminal {
  constructor(container, eventos, nome, largo) {
    this.eventos = eventos;
    this.velocidade = 1;
    this.pausado = false;
    this.sessao = 0;

    container.innerHTML = `
                <div class="term">
                    <div class="term-barra">
                        <span class="term-luzes" aria-hidden="true"><i></i><i></i><i></i></span>
                        <span class="term-nome">~/${escapar(nome)}</span>
                        <div class="term-controles">
                            <button type="button" class="term-botao" data-acao="pausar" aria-label="Pausar">${icone('i-pausar')}</button>
                            <button type="button" class="term-botao" data-acao="reiniciar" aria-label="Reiniciar">${icone('i-reiniciar')}</button>
                            <button type="button" class="term-botao term-vel" data-acao="velocidade" aria-label="Velocidade: 1x">1x</button>
                            <button type="button" class="term-botao" data-acao="pular" aria-label="Mostrar tudo de uma vez">${icone('i-avancar')}</button>
                        </div>
                    </div>
                    <pre class="term-tela${largo ? ' largo' : ''}" tabindex="0" aria-label="Saída do terminal"></pre>
                </div>`;

    this.tela = container.querySelector('.term-tela');
    this.botaoPausar = container.querySelector('[data-acao="pausar"]');
    this.botaoVel = container.querySelector('[data-acao="velocidade"]');

    container.querySelector('.term-controles').addEventListener('click', (evento) => {
      const acao = evento.target.closest('[data-acao]')?.dataset.acao;
      if (acao === 'pausar') this.alternarPausa();
      if (acao === 'reiniciar') this.iniciar();
      if (acao === 'velocidade') this.trocarVelocidade();
      if (acao === 'pular') this.mostrarTudo();
    });

    this.iniciar();
  }

  async esperar(ms, sessao) {
    let restante = ms;
    while (restante > 0) {
      if (sessao !== this.sessao) throw new Error('cancelado');
      await new Promise((resolver) => setTimeout(resolver, 16));
      if (!this.pausado) restante -= 16 * this.velocidade;
    }
    if (sessao !== this.sessao) throw new Error('cancelado');
  }

  limparAnsi(texto) {
    return texto.replace(REGEX_ANSI, '');
  }

  adicionar(texto, classe) {
    const no = classe
      ? Object.assign(document.createElement('span'), { className: classe, textContent: texto })
      : document.createTextNode(texto);
    this.tela.appendChild(no);
    this.tela.scrollTop = this.tela.scrollHeight;
    return no;
  }

  async digitar(texto, classe, intervalo, sessao) {
    const no = this.adicionar('', classe);
    for (const letra of texto) {
      no.textContent += letra;
      this.tela.scrollTop = this.tela.scrollHeight;
      await this.esperar(intervalo + Math.random() * intervalo * 0.6, sessao);
    }
  }

  async iniciar() {
    const sessao = ++this.sessao;
    this.pausado = false;
    this.botaoPausar.innerHTML = icone('i-pausar');
    this.botaoPausar.setAttribute('aria-label', 'Pausar');
    this.tela.textContent = '';

    try {
      await this.esperar(400, sessao);
      for (const [tipo, texto] of this.eventos) {
        if (tipo === 'c') {
          this.adicionar('$ ', 't-prompt');
          await this.digitar(texto, 't-cmd', 38, sessao);
          this.adicionar('\n');
          await this.esperar(350, sessao);
        } else if (tipo === 'i') {
          await this.esperar(450, sessao);
          await this.digitar(texto, 't-entrada', 70, sessao);
          this.adicionar('\n');
          await this.esperar(250, sessao);
        } else {
          // Saída: limpa a tela quando o programa solicita e imprime linha a linha.
          const partes = texto.split(REGEX_LIMPAR_TELA);
          for (let indiceParte = 0; indiceParte < partes.length; indiceParte += 1) {
            if (indiceParte > 0) this.tela.textContent = '';
            const linhas = this.limparAnsi(partes[indiceParte]).split('\n');
            for (let indiceLinha = 0; indiceLinha < linhas.length; indiceLinha += 1) {
              this.adicionar(linhas[indiceLinha] + (indiceLinha < linhas.length - 1 ? '\n' : ''));
              await this.esperar(22, sessao);
            }
          }
          await this.esperar(700, sessao);
        }
      }
      this.adicionar('$ ', 't-prompt');
      this.adicionar(' ', 't-cursor');
    } catch (erro) {
      if (erro?.message !== 'cancelado') {
        this.adicionar('\nNão foi possível reproduzir esta gravação.\n');
      }
    }
  }

  alternarPausa() {
    this.pausado = !this.pausado;
    this.botaoPausar.innerHTML = icone(this.pausado ? 'i-play' : 'i-pausar');
    this.botaoPausar.setAttribute('aria-label', this.pausado ? 'Continuar' : 'Pausar');
  }

  trocarVelocidade() {
    this.velocidade = this.velocidade === 1 ? 2 : this.velocidade === 2 ? 4 : 1;
    this.botaoVel.textContent = `${this.velocidade}x`;
    this.botaoVel.setAttribute('aria-label', `Velocidade: ${this.velocidade}x`);
  }

  mostrarTudo() {
    this.sessao += 1;
    const fim = [];
    this.tela.textContent = '';

    for (const [tipo, conteudo] of this.eventos) {
      if (tipo === 'c') {
        fim.push(['$ ', 't-prompt'], [conteudo, 't-cmd'], ['\n']);
      } else if (tipo === 'i') {
        fim.push([conteudo, 't-entrada'], ['\n']);
      } else {
        const partes = conteudo.split(REGEX_LIMPAR_TELA);
        partes.forEach((parte, indice) => {
          if (indice > 0) fim.push(['\n']);
          fim.push([this.limparAnsi(parte)]);
        });
      }
    }

    fim.push(['$ ', 't-prompt']);
    fim.forEach(([texto, classe]) => this.adicionar(texto, classe));
    this.tela.scrollTop = 0;
  }

  parar() {
    this.sessao += 1;
  }
}

function limparPalco() {
  terminalAtivo?.parar();
  terminalAtivo = null;
  if (palco) palco.innerHTML = '';
}

function mostrar(indice) {
  const demo = projetoAtual.demos[indice];
  limparPalco();

  abas.querySelectorAll('[role="tab"]').forEach((aba) => {
    const ativo = Number(aba.dataset.indice) === indice;
    aba.setAttribute('aria-selected', String(ativo));
    aba.tabIndex = ativo ? 0 : -1;
  });

  tipoEl.textContent = ROTULO_TIPO[demo.tipo] ?? '';
  const avisoToque =
    demo.tipo === 'jogo' && ehDispositivoToque()
      ? ' Os jogos precisam de teclado e mouse, então funcionam melhor no computador.'
      : '';
  legenda.textContent = `${demo.legenda ?? ''}${avisoToque}`;

  const srcSeguro = demo.tipo === 'terminal' ? '#' : linkSeguro(demo.src);
  const temExterno = demo.tipo !== 'terminal' && srcSeguro !== '#';
  novaAba.hidden = !temExterno;
  if (temExterno) {
    novaAba.setAttribute('href', demo.src.trim());
  }

  if (demo.tipo === 'jogo' || demo.tipo === 'site') {
    // Sites externos rodam isolados em sandbox sem acesso à página principal.
    const isolamento = demo.tipo === 'site' ? ' sandbox="allow-scripts allow-same-origin allow-forms"' : '';
    const proporcaoBruta = typeof demo.proporcao === 'string' ? demo.proporcao.trim() : '';
    const proporcao = REGEX_PROPORCAO.test(proporcaoBruta) ? proporcaoBruta : '16 / 9';
    palco.innerHTML = `<div class="demo-moldura" style="aspect-ratio: ${escapar(proporcao)}">
            <iframe src="${srcSeguro}" title="${escapar(projetoAtual.titulo)}" allow="fullscreen; autoplay; gamepad" allowfullscreen${isolamento}></iframe></div>`;
  } else if (demo.tipo === 'video') {
    const autoplay = document.documentElement.dataset.movimento !== 'reduzido';
    const capaSegura = linkSeguro(demo.capa);
    const atributoPoster = capaSegura !== '#' ? ` poster="${capaSegura}"` : '';
    palco.innerHTML = `<video class="demo-video" src="${srcSeguro}"${atributoPoster} controls muted loop playsinline ${autoplay ? 'autoplay' : ''} preload="metadata"></video>`;
  } else if (demo.tipo === 'imagem') {
    palco.innerHTML = `<img class="demo-imagem" src="${srcSeguro}" alt="${escapar(demo.legenda)}">`;
  } else if (demo.tipo === 'terminal') {
    palco.innerHTML = '<p class="demo-carregando">Carregando a gravação…</p>';
    carregarTerminais()
      .then(() => {
        if (projetoAtual?.demos[indice] !== demo || !dialogo.open) return;
        const eventos = globalThis.TERMINAIS?.[demo.sessao];
        if (!Array.isArray(eventos)) {
          palco.innerHTML = '<p class="demo-carregando">Gravação indisponível no momento.</p>';
          return;
        }
        palco.innerHTML = '';
        terminalAtivo = new Terminal(palco, eventos, demo.sessao, demo.largo);
      })
      .catch(() => {
        if (projetoAtual?.demos[indice] !== demo || !dialogo.open) return;
        palco.innerHTML =
          '<p class="demo-carregando">Não foi possível carregar a gravação. Verifique a conexão e tente de novo.</p>';
      });
  }
}

function criarDialogo() {
  dialogo = document.createElement('dialog');
  dialogo.className = 'dialogo dialogo-demo';
  dialogo.setAttribute('aria-labelledby', 'demo-titulo');
  dialogo.innerHTML = `
            <div class="dialogo-cabeca">
                <div>
                    <p class="demo-tipo"></p>
                    <h2 id="demo-titulo"></h2>
                </div>
                <div class="demo-acoes-topo">
                    <a class="botao-icone" id="demo-nova-aba" target="_blank" rel="noopener noreferrer" aria-label="Abrir em nova aba" data-dica="Abrir em nova aba">${icone('i-tela-cheia')}</a>
                    <button type="button" class="botao-icone" data-fechar aria-label="Fechar demonstração" data-dica="Fechar (Esc)">${icone('i-fechar')}</button>
                </div>
            </div>
            <div class="demo-abas" role="tablist" aria-label="Tipos de demonstração"></div>
            <div class="demo-palco"></div>
            <p class="demo-legenda"></p>`;

  document.body.appendChild(dialogo);
  palco = dialogo.querySelector('.demo-palco');
  palco.addEventListener('error', ({ target }) => {
    if (target.matches('video, img')) palco.innerHTML = '<p class="demo-carregando" role="status">Mídia indisponível. Verifique a conexão com a internet e tente novamente.</p>';
  }, true);
  abas = dialogo.querySelector('.demo-abas');
  legenda = dialogo.querySelector('.demo-legenda');
  tituloEl = dialogo.querySelector('#demo-titulo');
  tipoEl = dialogo.querySelector('.demo-tipo');
  novaAba = dialogo.querySelector('#demo-nova-aba');

  dialogo.querySelector('[data-fechar]').addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });
  // Ao fechar, interrompe vídeo, jogo ou terminal para liberar memória e CPU.
  dialogo.addEventListener('close', () => {
    if (dialogo.open) return;
    limparPalco();
    document.body.classList.remove('demo-aberta');
    const aoFechar = callbackAoFechar;
    callbackAoFechar = null;
    // A paleta pode ter fechado antes de este evento chegar.
    const interrompido = dialogo.returnValue === 'interrompido' || Boolean(document.querySelector('dialog[open]'));
    aoFechar?.({ interrompido });
  });

  abas.addEventListener('click', (evento) => {
    const aba = evento.target.closest('[role="tab"]');
    if (aba) mostrar(Number(aba.dataset.indice));
  });
  abas.addEventListener('keydown', (evento) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(evento.key)) return;
    const total = projetoAtual.demos.length;
    const ativo = Number(abas.querySelector('[aria-selected="true"]').dataset.indice);
    const proximo = (ativo + (evento.key === 'ArrowRight' ? 1 : -1) + total) % total;
    mostrar(proximo);
    abas.querySelector(`[data-indice="${proximo}"]`)?.focus();
  });
}

function abrir(projeto) {
  if (!dialogo) criarDialogo();
  document.querySelectorAll('dialog[open]').forEach((outro) => {
    if (outro !== dialogo) outro.close();
  });
  projetoAtual = projeto;
  tituloEl.textContent = projeto.titulo;
  abas.innerHTML =
    projeto.demos.length > 1
      ? projeto.demos
          .map(
            (demo, indice) =>
              `<button type="button" role="tab" class="chip" data-indice="${indice}" aria-selected="false" tabindex="-1">${icone(ICONE_DEMO[demo.tipo])}${escapar(demo.rotulo)}</button>`,
          )
          .join('')
      : '';
  abas.hidden = projeto.demos.length < 2;
  document.body.classList.add('demo-aberta');
  dialogo.returnValue = '';
  if (!dialogo.open) dialogo.showModal();
  mostrar(0);
}

/**
 * Abre o diálogo de demonstração para o projeto identificado pelo slug,
 * permitindo registrar um retorno opcional ao fechar (handoff com Estudo de Caso).
 *
 * @param {string} slugProjeto Slug ou título normalizável do projeto.
 * @param {{ aoFechar?: () => void }} [opcoes={}] Opções de abertura e retorno ao fechar.
 * @returns {boolean} `true` quando o projeto possui demonstrações e foi aberto; `false` caso contrário.
 */
export function abrirDemoPorSlug(slugProjeto, opcoes = {}) {
  const projeto = buscarProjetoPorSlug(PROJETOS, slugProjeto);
  if (!projeto?.demos?.length) return false;
  callbackAoFechar = typeof opcoes?.aoFechar === 'function' ? opcoes.aoFechar : null;
  abrir(projeto);
  return true;
}

/**
 * Ativa o listener delegado para elementos `[data-demo]`, abrindo o diálogo de
 * demonstração correspondente no catálogo `PROJETOS`.
 *
 * @returns {void}
 */
export function iniciarDemos() {
  if (iniciado) return;
  iniciado = true;

  document.addEventListener('click', (evento) => {
    const gatilho = evento.target.closest('[data-demo]');
    if (!gatilho) return;
    const projeto = buscarProjetoPorSlug(PROJETOS, gatilho.dataset.demo);
    if (projeto?.demos?.length) {
      callbackAoFechar = null;
      abrir(projeto);
    }
  });
}
