/**
 * Funcionalidades compartilhadas por todas as páginas: sprite de ícones SVG,
 * toast de feedback, troca de tema, modo de movimento, leitura em voz alta,
 * menu mobile, barra de progresso, cópia de e-mail, diálogo e atalhos de teclado.
 */

import { iniciarPaleta } from './paleta.js';
import { icone } from './utils.js';

const SPRITE_ID = 'sprite-icones-portfolio';

// Ícones SVG usados no site (injetados uma vez e referenciados via <use href="#id">).
const SPRITE = `
<svg id="${SPRITE_ID}" xmlns="http://www.w3.org/2000/svg" style="display:none">
  <symbol id="i-github" viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></symbol>
  <symbol id="i-linkedin" viewBox="0 0 24 24"><path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 114.75 6.5 1.75 1.75 0 016.5 8.25zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93-.94 0-1.62.61-1.62 1.93V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.38.99 3.38 3.5z"/></symbol>
  <symbol id="i-email" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></symbol>
  <symbol id="i-externo" viewBox="0 0 24 24"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></symbol>
  <symbol id="i-seta" viewBox="0 0 24 24"><path d="M5 12h14M13 5l7 7-7 7"/></symbol>
  <symbol id="i-sol" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></symbol>
  <symbol id="i-lua" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></symbol>
  <symbol id="i-som" viewBox="0 0 24 24"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/></symbol>
  <symbol id="i-parar" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></symbol>
  <symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></symbol>
  <symbol id="i-fechar" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></symbol>
  <symbol id="i-busca" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></symbol>
  <symbol id="i-copiar" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></symbol>
  <symbol id="i-topo" viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></symbol>
  <symbol id="i-teclado" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M8 16h8"/></symbol>
  <symbol id="i-pessoas" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></symbol>
  <symbol id="i-usuario" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></symbol>
  <symbol id="i-merge" viewBox="0 0 24 24"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/></symbol>
  <symbol id="i-play" viewBox="0 0 24 24"><path d="m6 3 14 9-14 9V3z"/></symbol>
  <symbol id="i-codigo" viewBox="0 0 24 24"><path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/></symbol>
  <symbol id="i-camadas" viewBox="0 0 24 24"><path d="m12 2 10 5-10 5L2 7l10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></symbol>
  <symbol id="i-ferramenta" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></symbol>
  <symbol id="i-local" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></symbol>
  <symbol id="i-cadeado" viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></symbol>
  <symbol id="i-selo" viewBox="0 0 24 24"><circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/></symbol>
  <symbol id="i-calendario" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></symbol>
  <symbol id="i-relogio" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></symbol>
  <symbol id="i-brilho" viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15zM5 3l.6 1.4L7 5l-1.4.6L5 7l-.6-1.4L3 5l1.4-.6L5 3z"/></symbol>
  <symbol id="i-globo" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></symbol>
  <symbol id="i-terminal" viewBox="0 0 24 24"><path d="m4 17 6-6-6-6M12 19h8"/></symbol>
  <symbol id="i-imagem" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></symbol>
  <symbol id="i-pausar" viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></symbol>
  <symbol id="i-reiniciar" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></symbol>
  <symbol id="i-avancar" viewBox="0 0 24 24"><path d="m5 4 10 8-10 8V4zM19 5v14"/></symbol>
  <symbol id="i-tela-cheia" viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></symbol>
  <symbol id="i-controle" viewBox="0 0 24 24"><path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><rect x="2" y="6" width="20" height="12" rx="6"/></symbol>
  <symbol id="i-imprimir" viewBox="0 0 24 24"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></symbol>
</svg>`;

const KONAMI = [
  'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
  'b', 'a',
];

let elementoToast = null;
let temporizadorToast;
let iniciado = false;

function lerArmazenamento(armazenamento, chave) {
  try {
    return armazenamento.getItem(chave);
  } catch {
    // Navegadores com storage restrito seguem usando apenas o estado em memória.
    return null;
  }
}

function salvarArmazenamento(armazenamento, chave, valor) {
  try {
    armazenamento.setItem(chave, valor);
    return true;
  } catch {
    // Falha de persistência em modo privado/restrito não interrompe a UI.
    return false;
  }
}

function garantirToast() {
  if (elementoToast && document.body.contains(elementoToast)) {
    return elementoToast;
  }
  elementoToast = document.createElement('div');
  elementoToast.className = 'toast';
  elementoToast.setAttribute('role', 'status');
  elementoToast.setAttribute('aria-live', 'polite');
  document.body.appendChild(elementoToast);
  return elementoToast;
}

/**
 * Exibe uma notificação temporária acessível (toast) na base da tela usando
 * `textContent` para impedir injeção HTML (RN11).
 *
 * @param {string} mensagem Texto do aviso exibido ao visitante.
 * @param {string} [iconeId='i-check'] Identificador do símbolo no sprite SVG.
 * @param {number} [duracao=2600] Tempo em milissegundos antes de ocultar o aviso.
 * @returns {void}
 */
export function avisar(mensagem, iconeId = 'i-check', duracao = 2600) {
  const toast = garantirToast();
  toast.innerHTML = icone(iconeId);
  const texto = document.createElement('span');
  texto.textContent = String(mensagem ?? '');
  toast.append(texto);
  toast.classList.add('visivel');
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => toast.classList.remove('visivel'), duracao);
}

function iniciarLeituraVoz() {
  const botaoFalar = document.getElementById('falar');
  if (!botaoFalar) return;
  if (!('speechSynthesis' in window)) {
    botaoFalar.hidden = true;
    return;
  }

  const iconeUso = botaoFalar.querySelector('use');
  const definirLendo = (lendo) => {
    botaoFalar.setAttribute('aria-pressed', String(lendo));
    botaoFalar.setAttribute('aria-label', lendo ? 'Parar leitura' : 'Ler a página em voz alta');
    botaoFalar.dataset.dica = lendo ? 'Parar leitura' : 'Ouvir a página';
    iconeUso?.setAttribute('href', lendo ? '#i-parar' : '#i-som');
  };

  botaoFalar.addEventListener('click', () => {
    if (speechSynthesis.speaking) {
      speechSynthesis.cancel();
      definirLendo(false);
      avisar('Leitura interrompida', 'i-parar');
      return;
    }
    const texto = document.querySelector('main')?.innerText.trim();
    if (!texto) return;
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = 'pt-BR';
    fala.onend = () => definirLendo(false);
    fala.onerror = () => definirLendo(false);
    speechSynthesis.speak(fala);
    definirLendo(true);
    avisar('Lendo a página. Clique de novo para parar.', 'i-som');
  });

  window.addEventListener('beforeunload', () => speechSynthesis.cancel());
}

function iniciarMenuMobile(raiz) {
  const botaoMenu = document.getElementById('botao-menu');
  const menu = document.getElementById('menu');

  const definirMenu = (aberto) => {
    if (!menu || !botaoMenu) return;
    menu.classList.toggle('aberto', aberto);
    raiz.classList.toggle('menu-aberto', aberto);
    botaoMenu.setAttribute('aria-expanded', String(aberto));
    botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    botaoMenu.querySelector('use')?.setAttribute('href', aberto ? '#i-fechar' : '#i-menu');
  };

  const fecharMenu = () => {
    if (menu?.classList.contains('aberto')) definirMenu(false);
  };

  botaoMenu?.addEventListener('click', () => definirMenu(!menu?.classList.contains('aberto')));
  menu?.addEventListener('click', (evento) => {
    if (evento.target.closest('a')) fecharMenu();
  });
  document.addEventListener('click', (evento) => {
    if (menu && botaoMenu && !menu.contains(evento.target) && !botaoMenu.contains(evento.target)) {
      fecharMenu();
    }
  });

  try {
    window.matchMedia('(min-width: 821px)').addEventListener('change', (evento) => {
      if (evento.matches) fecharMenu();
    });
  } catch {
    // Fallback para ambientes sem matchMedia ou addEventListener em MediaQueryList.
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 821) fecharMenu();
    });
  }

  return fecharMenu;
}

function iniciarRolagem() {
  const cabecalho = document.querySelector('.cabecalho');
  const progresso = document.querySelector('.progresso');
  const voltarTopo = document.querySelector('.voltar-topo');

  const aoRolar = () => {
    const maximo = document.documentElement.scrollHeight - window.innerHeight;
    const fracao = maximo > 0 ? window.scrollY / maximo : 0;
    if (progresso) progresso.style.transform = `scaleX(${fracao})`;
    cabecalho?.classList.toggle('rolado', window.scrollY > 8);
    voltarTopo?.classList.toggle('visivel', window.scrollY > 600);
  };

  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();
  voltarTopo?.addEventListener('click', () => {
    window.scrollTo({ top: 0 });
    document.getElementById('conteudo')?.focus({ preventScroll: true });
  });
}

function iniciarCopiaEmail() {
  const confirmarCopia = (botao, textoOriginal) => {
    const rotulo = botao.querySelector('.rotulo-copiar');
    const uso = botao.querySelector('use');
    if (!rotulo || !uso) return;
    const trocar = (texto, idIcone) => {
      clearTimeout(botao.tempoTroca);
      botao.classList.add('trocando');
      botao.tempoTroca = setTimeout(() => {
        rotulo.textContent = texto;
        uso.setAttribute('href', idIcone);
        botao.classList.remove('trocando');
      }, 100);
    };
    clearTimeout(botao.tempoCopia);
    trocar('Copiado', '#i-check');
    botao.tempoCopia = setTimeout(() => trocar(textoOriginal, '#i-copiar'), 2000);
  };

  document.querySelectorAll('[data-copiar]').forEach((botao) => {
    const rotulo = botao.querySelector('.rotulo-copiar');
    const textoOriginal = rotulo?.textContent.trim() || 'Copiar';
    botao.addEventListener('click', async () => {
      const valor = botao.dataset.copiar ?? '';
      try {
        await navigator.clipboard.writeText(valor);
        confirmarCopia(botao, textoOriginal);
        avisar('E-mail copiado para a área de transferência');
      } catch {
        // Sem permissão de área de transferência, exibe o e-mail para cópia manual.
        avisar(`Copie manualmente: ${valor}`, 'i-email');
      }
    });
  });
}

/**
 * Inicializa os recursos globais de interface em todas as páginas:
 * sprite SVG, entrada condicionada a fontes, tema, movimento, leitura em voz alta,
 * menu mobile, progresso de rolagem, cópia de e-mail, diálogo de atalhos e teclado.
 *
 * @returns {void}
 */
export function iniciarComum() {
  if (iniciado) return;
  iniciado = true;

  const raiz = document.documentElement;
  if (!document.getElementById(SPRITE_ID)) {
    document.body.insertAdjacentHTML('afterbegin', SPRITE);
  }

  // A entrada do topo começa com as fontes prontas, com limite de segurança para não esconder nada.
  const marcarPronto = () => raiz.classList.add('pronto');
  document.fonts?.ready.then(marcarPronto);
  setTimeout(marcarPronto, 1200);

  garantirToast();

  const botaoTema = document.getElementById('botao-de-troca');
  const aplicarTema = (tema, comAviso) => {
    raiz.dataset.tema = tema;
    salvarArmazenamento(window.localStorage, 'theme', tema);
    if (botaoTema) {
      const proximo = tema === 'claro' ? 'escuro' : 'claro';
      botaoTema.setAttribute('aria-label', `Ativar modo ${proximo}`);
      botaoTema.dataset.dica = `Modo ${proximo} (T)`;
    }
    if (comAviso) avisar(`Modo ${tema} ativado`, tema === 'claro' ? 'i-sol' : 'i-lua');
  };
  const alternarTema = () => aplicarTema(raiz.dataset.tema === 'claro' ? 'escuro' : 'claro', true);
  aplicarTema(raiz.dataset.tema === 'claro' ? 'claro' : 'escuro', false);
  botaoTema?.addEventListener('click', alternarTema);

  const botaoMovimento = document.getElementById('botao-movimento');
  const aplicarMovimento = (modo, salvar) => {
    raiz.dataset.movimento = modo;
    if (salvar) salvarArmazenamento(window.localStorage, 'movimento', modo);
    if (botaoMovimento) {
      const ligadas = modo === 'completo';
      botaoMovimento.setAttribute('aria-pressed', String(ligadas));
      botaoMovimento.setAttribute('aria-label', ligadas ? 'Reduzir animações' : 'Ativar todas as animações');
      botaoMovimento.dataset.dica = ligadas ? 'Reduzir animações (A)' : 'Ativar animações (A)';
    }
  };
  const alternarMovimento = () => {
    const novo = raiz.dataset.movimento === 'reduzido' ? 'completo' : 'reduzido';
    aplicarMovimento(novo, true);
    avisar(novo === 'completo' ? 'Todas as animações ativadas' : 'Animações reduzidas', 'i-brilho');
  };
  aplicarMovimento(raiz.dataset.movimento === 'reduzido' ? 'reduzido' : 'completo', false);
  botaoMovimento?.addEventListener('click', alternarMovimento);

  if (
    raiz.dataset.movimento === 'reduzido' &&
    !lerArmazenamento(window.localStorage, 'movimento') &&
    !lerArmazenamento(window.sessionStorage, 'avisoMovimento')
  ) {
    salvarArmazenamento(window.sessionStorage, 'avisoMovimento', '1');
    setTimeout(
      () => avisar('As animações estão reduzidas pela configuração do seu sistema. Use o botão de brilho no topo para ativá-las.', 'i-brilho', 7000),
      1200,
    );
  }

  iniciarLeituraVoz();
  const fecharMenu = iniciarMenuMobile(raiz);
  iniciarRolagem();
  iniciarCopiaEmail();

  const dialogo = document.getElementById('atalhos');
  const abrirAtalhos = () => {
    if (!dialogo) return;
    document.querySelectorAll('dialog[open]').forEach((outro) => {
      if (outro !== dialogo) outro.close();
    });
    if (!dialogo.open) dialogo.showModal?.();
  };
  document.querySelectorAll('[data-abrir-atalhos]').forEach((botao) => {
    botao.addEventListener('click', abrirAtalhos);
  });
  dialogo?.querySelector('[data-fechar]')?.addEventListener('click', () => dialogo.close());
  dialogo?.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });

  const sequencia = [];
  document.addEventListener('keydown', (evento) => {
    const alvo = evento.target;
    const emCampo = Boolean(
      alvo?.isContentEditable ||
        alvo?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])'),
    );
    const dialogoAberto = Boolean(document.querySelector('dialog[open]'));

    if (!emCampo && !dialogoAberto) {
      sequencia.push(evento.key.length === 1 ? evento.key.toLowerCase() : evento.key);
      if (sequencia.length > KONAMI.length) sequencia.shift();
      if (sequencia.join() === KONAMI.join()) {
        const ligado = raiz.classList.toggle('arcade');
        avisar(ligado ? 'Modo arcade: INSERT COIN 🕹️' : 'Modo arcade desligado', 'i-controle');
        sequencia.length = 0;
        return;
      }
    }

    if (evento.key === 'Escape') fecharMenu();
    if (emCampo || dialogoAberto || evento.ctrlKey || evento.metaKey || evento.altKey) return;

    const busca = document.getElementById('busca');
    if (evento.key === '/' && busca) {
      evento.preventDefault();
      busca.focus();
      busca.select();
    } else if (evento.key === 't' || evento.key === 'T') {
      alternarTema();
    } else if (evento.key === 'a' || evento.key === 'A') {
      alternarMovimento();
    } else if (evento.key === '?') {
      evento.preventDefault();
      abrirAtalhos();
    }
  });

  const anoAtual = String(new Date().getFullYear());
  document.querySelectorAll('[data-ano]').forEach((elemento) => {
    elemento.textContent = anoAtual;
  });

  iniciarPaleta({ alternarTema, alternarMovimento, abrirAtalhos, fecharMenu, avisar });
}
