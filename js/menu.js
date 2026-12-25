/**
 * Controla a navegação compacta e o retorno do foco ao fechar com Esc.
 *
 * @param {HTMLElement} raiz Elemento que controla a rolagem do documento.
 * @returns {() => void} Fecha o menu antes de abrir outro controle.
 */
export function iniciarMenuMobile(raiz) {
  const botaoMenu = document.getElementById('botao-menu');
  const menu = document.getElementById('menu');

  // A navegação continua nativa, inclusive se o navegador ignorar o prefetch.
  const antecipados = new Set();
  const antecipar = ({ target }) => {
    const link = target.closest('a');
    if (!link || link.origin !== location.origin || link.pathname === location.pathname) return;
    if (navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType)) return;
    const href = link.pathname + link.search;
    if (antecipados.has(href)) return;
    antecipados.add(href);
    document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', as: 'document', href }));
  };
  for (const evento of ['pointerover', 'pointerdown', 'focusin']) {
    menu?.addEventListener(evento, antecipar, { passive: true });
  }

  const definirMenu = (aberto) => {
    if (!menu || !botaoMenu) return;
    const devolverFoco = !aberto && menu.contains(document.activeElement);
    menu.classList.toggle('aberto', aberto);
    raiz.classList.toggle('menu-aberto', aberto);
    botaoMenu.setAttribute('aria-expanded', String(aberto));
    botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    botaoMenu.querySelector('use')?.setAttribute('href', aberto ? '#i-fechar' : '#i-menu');
    if (devolverFoco) botaoMenu.focus();
  };

  const fecharMenu = () => {
    if (menu?.classList.contains('aberto')) definirMenu(false);
  };

  botaoMenu?.addEventListener('click', () => {
    const abrir = !menu?.classList.contains('aberto');
    definirMenu(abrir);
    if (abrir) {
      menu.scrollTop = 0;
      menu.querySelector('button')?.focus({ preventScroll: true });
    }
  });
  document.addEventListener('focusin', ({ target }) => {
    if (!menu?.contains(target) && target !== botaoMenu) fecharMenu();
  });
  menu?.addEventListener('click', (evento) => {
    if (evento.target.closest('a')) fecharMenu();
  });
  document.addEventListener('click', (evento) => {
    if (menu && botaoMenu && !menu.contains(evento.target) && !botaoMenu.contains(evento.target)) {
      fecharMenu();
    }
  });

  if (botaoMenu) {
    new ResizeObserver(() => {
      if (!botaoMenu.getClientRects().length) fecharMenu();
    }).observe(botaoMenu);
  }

  return fecharMenu;
}
