/* =========================================================
   Script compartilhado por todas as páginas
   ========================================================= */

/* Ícones SVG usados no site (injetados uma vez, referenciados com <use href="#id">) */
const SPRITE = `
<svg xmlns="http://www.w3.org/2000/svg" style="display:none">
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
</svg>`;
document.body.insertAdjacentHTML('afterbegin', SPRITE);

/* A entrada do topo só começa com as fontes prontas, para o texto não trocar de fonte no meio
   do movimento. O tempo limite garante que nada fica escondido se as fontes demorarem. */
(() => {
    const pronto = () => document.documentElement.classList.add('pronto');
    document.fonts?.ready.then(pronto);
    setTimeout(pronto, 1200);
})();

document.addEventListener('DOMContentLoaded', () => {
    const raiz = document.documentElement;

    /* ---------- Toast: feedback rápido de ações (visibilidade do status) ---------- */
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
    let tempoToast;
    function avisar(mensagem, iconeId = 'i-check', duracao = 2600) {
        toast.innerHTML = `<svg class="icone" aria-hidden="true"><use href="#${iconeId}"></use></svg><span>${mensagem}</span>`;
        toast.classList.add('visivel');
        clearTimeout(tempoToast);
        tempoToast = setTimeout(() => toast.classList.remove('visivel'), duracao);
    }

    /* ---------- Tema claro/escuro ---------- */
    const botaoTema = document.getElementById('botao-de-troca');
    function aplicarTema(tema, comAviso) {
        raiz.dataset.tema = tema;
        try { localStorage.setItem('theme', tema); } catch (e) { /* armazenamento indisponível */ }
        if (botaoTema) {
            const proximo = tema === 'claro' ? 'escuro' : 'claro';
            botaoTema.setAttribute('aria-label', `Ativar modo ${proximo}`);
            botaoTema.dataset.dica = `Modo ${proximo} (T)`;
        }
        if (comAviso) avisar(`Modo ${tema} ativado`, tema === 'claro' ? 'i-sol' : 'i-lua');
    }
    function alternarTema() { aplicarTema(raiz.dataset.tema === 'claro' ? 'escuro' : 'claro', true); }
    aplicarTema(raiz.dataset.tema === 'claro' ? 'claro' : 'escuro', false);
    botaoTema?.addEventListener('click', alternarTema);

    /* ---------- Animações completas ou reduzidas (controle e liberdade) ---------- */
    const botaoMovimento = document.getElementById('botao-movimento');
    function aplicarMovimento(modo, salvar) {
        raiz.dataset.movimento = modo;
        if (salvar) { try { localStorage.setItem('movimento', modo); } catch (e) { /* armazenamento indisponível */ } }
        if (botaoMovimento) {
            const ligadas = modo === 'completo';
            botaoMovimento.setAttribute('aria-pressed', String(ligadas));
            botaoMovimento.setAttribute('aria-label', ligadas ? 'Reduzir animações' : 'Ativar todas as animações');
            botaoMovimento.dataset.dica = ligadas ? 'Reduzir animações (A)' : 'Ativar animações (A)';
        }
    }
    function alternarMovimento() {
        const novo = raiz.dataset.movimento === 'reduzido' ? 'completo' : 'reduzido';
        aplicarMovimento(novo, true);
        avisar(novo === 'completo' ? 'Todas as animações ativadas' : 'Animações reduzidas', 'i-brilho');
    }
    aplicarMovimento(raiz.dataset.movimento === 'reduzido' ? 'reduzido' : 'completo', false);
    botaoMovimento?.addEventListener('click', alternarMovimento);

    // Se o sistema reduziu as animações e a pessoa ainda não escolheu, explica uma vez por sessão
    try {
        if (raiz.dataset.movimento === 'reduzido' && !localStorage.getItem('movimento') && !sessionStorage.getItem('avisoMovimento')) {
            sessionStorage.setItem('avisoMovimento', '1');
            setTimeout(() => avisar('As animações estão reduzidas pela configuração do seu sistema. Use o botão de brilho no topo para ativá-las.', 'i-brilho', 7000), 1200);
        }
    } catch (e) { /* armazenamento indisponível */ }

    /* ---------- Leitura em voz alta (com opção de parar) ---------- */
    const botaoFalar = document.getElementById('falar');
    if (botaoFalar) {
        if (!('speechSynthesis' in window)) {
            botaoFalar.hidden = true; // evita oferecer algo que não funciona
        } else {
            const iconeUso = botaoFalar.querySelector('use');
            const definirLendo = lendo => {
                botaoFalar.setAttribute('aria-pressed', String(lendo));
                botaoFalar.setAttribute('aria-label', lendo ? 'Parar leitura' : 'Ler a página em voz alta');
                botaoFalar.dataset.dica = lendo ? 'Parar leitura' : 'Ouvir a página';
                iconeUso.setAttribute('href', lendo ? '#i-parar' : '#i-som');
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
                fala.onend = fala.onerror = () => definirLendo(false);
                speechSynthesis.speak(fala);
                definirLendo(true);
                avisar('Lendo a página. Clique de novo para parar.', 'i-som');
            });
            window.addEventListener('beforeunload', () => speechSynthesis.cancel());
        }
    }

    /* ---------- Menu mobile ---------- */
    const botaoMenu = document.getElementById('botao-menu');
    const menu = document.getElementById('menu');
    function definirMenu(aberto) {
        menu.classList.toggle('aberto', aberto);
        raiz.classList.toggle('menu-aberto', aberto);
        botaoMenu.setAttribute('aria-expanded', String(aberto));
        botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
        botaoMenu.querySelector('use').setAttribute('href', aberto ? '#i-fechar' : '#i-menu');
    }
    function fecharMenu() {
        if (menu?.classList.contains('aberto')) definirMenu(false);
    }
    botaoMenu?.addEventListener('click', () => definirMenu(!menu.classList.contains('aberto')));
    // links para a mesma página (como "Contato") também fecham o menu
    menu?.addEventListener('click', e => { if (e.target.closest('a')) fecharMenu(); });
    document.addEventListener('click', e => {
        if (menu && !menu.contains(e.target) && !botaoMenu.contains(e.target)) fecharMenu();
    });
    // ao voltar para a largura de computador, o menu aberto não pode travar a rolagem
    matchMedia('(min-width: 821px)').addEventListener('change', e => { if (e.matches) fecharMenu(); });

    /* ---------- Cabeçalho, barra de progresso e botão "voltar ao topo" ---------- */
    const cabecalho = document.querySelector('.cabecalho');
    const progresso = document.querySelector('.progresso');
    const voltarTopo = document.querySelector('.voltar-topo');
    function aoRolar() {
        const max = document.documentElement.scrollHeight - innerHeight;
        const fracao = max > 0 ? scrollY / max : 0;
        if (progresso) progresso.style.transform = `scaleX(${fracao})`;
        cabecalho?.classList.toggle('rolado', scrollY > 8);
        voltarTopo?.classList.toggle('visivel', scrollY > 600);
    }
    addEventListener('scroll', aoRolar, { passive: true });
    aoRolar();
    voltarTopo?.addEventListener('click', () => {
        scrollTo({ top: 0 });
        document.getElementById('conteudo')?.focus({ preventScroll: true });
    });

    /* ---------- Copiar e-mail ---------- */
    // O próprio botão confirma a cópia ("Copiado", com um leve desfoque na troca do texto)
    function confirmarCopia(botao) {
        const rotulo = botao.querySelector('.rotulo-copiar');
        const uso = botao.querySelector('use');
        if (!rotulo || !uso) return;
        const trocar = (texto, icone) => {
            botao.classList.add('trocando');
            setTimeout(() => {
                rotulo.textContent = texto;
                uso.setAttribute('href', icone);
                botao.classList.remove('trocando');
            }, 100);
        };
        clearTimeout(botao.tempoCopia);
        trocar('Copiado', '#i-check');
        botao.tempoCopia = setTimeout(() => trocar('Copiar', '#i-copiar'), 2000);
    }
    document.querySelectorAll('[data-copiar]').forEach(botao => {
        botao.addEventListener('click', async () => {
            const valor = botao.dataset.copiar;
            try {
                await navigator.clipboard.writeText(valor);
                confirmarCopia(botao);
                avisar('E-mail copiado para a área de transferência');
            } catch (e) {
                avisar(`Copie manualmente: ${valor}`, 'i-email');
            }
        });
    });

    /* ---------- Diálogo de atalhos (ajuda e documentação) ---------- */
    const dialogo = document.getElementById('atalhos');
    const abrirAtalhos = () => dialogo?.showModal?.();
    document.querySelectorAll('[data-abrir-atalhos]').forEach(b => b.addEventListener('click', abrirAtalhos));
    dialogo?.querySelector('[data-fechar]')?.addEventListener('click', () => dialogo.close());
    dialogo?.addEventListener('click', e => { if (e.target === dialogo) dialogo.close(); });

    /* ---------- Atalhos de teclado (flexibilidade e eficiência) ---------- */
    const sequencia = [];
    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    document.addEventListener('keydown', e => {
        sequencia.push(e.key.length === 1 ? e.key.toLowerCase() : e.key);
        if (sequencia.length > KONAMI.length) sequencia.shift();
        if (sequencia.join() === KONAMI.join()) {
            const ligado = raiz.classList.toggle('arcade');
            avisar(ligado ? 'Modo arcade: INSERT COIN 🕹️' : 'Modo arcade desligado', 'i-controle');
            sequencia.length = 0;
            return; // o "a" final do código não deve acionar o atalho de animações
        }

        if (e.key === 'Escape') fecharMenu();

        const campo = e.target.closest('input, textarea, select, [contenteditable="true"]');
        if (campo || e.ctrlKey || e.metaKey || e.altKey) return;

        const busca = document.getElementById('busca');
        if (e.key === '/' && busca) { e.preventDefault(); busca.focus(); busca.select(); }
        else if (e.key === 't' || e.key === 'T') alternarTema();
        else if (e.key === 'a' || e.key === 'A') alternarMovimento();
        else if (e.key === '?') { e.preventDefault(); abrirAtalhos(); }
    });

    /* ---------- Ano atual no rodapé ---------- */
    document.querySelectorAll('[data-ano]').forEach(el => { el.textContent = new Date().getFullYear(); });
});
