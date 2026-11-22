/* =========================================================
   Demonstrações dos projetos: jogos rodando no navegador,
   sites, vídeos, imagens e sessões reais de terminal.
   Os dados ficam em projetos.js (campo demos); as gravações
   de terminal ficam em midia/terminais.js e só carregam
   quando alguém abre uma delas.
   ========================================================= */
(() => {
    const ROTULO_TIPO = { jogo: 'Jogo no navegador', site: 'Site ao vivo', video: 'Vídeo', terminal: 'Terminal', imagem: 'Imagem' };
    let dialogo, palco, abas, legenda, tituloEl, tipoEl, novaAba, atual = null, terminalAtivo = null;

    const ico = id => `<svg class="icone" aria-hidden="true"><use href="#${id}"></use></svg>`;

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
                    <a class="botao-icone" id="demo-nova-aba" target="_blank" rel="noopener noreferrer" aria-label="Abrir em nova aba" data-dica="Abrir em nova aba">${ico('i-tela-cheia')}</a>
                    <button type="button" class="botao-icone" data-fechar aria-label="Fechar demonstração" data-dica="Fechar (Esc)">${ico('i-fechar')}</button>
                </div>
            </div>
            <div class="demo-abas" role="tablist" aria-label="Tipos de demonstração"></div>
            <div class="demo-palco"></div>
            <p class="demo-legenda"></p>`;
        document.body.appendChild(dialogo);
        palco = dialogo.querySelector('.demo-palco');
        abas = dialogo.querySelector('.demo-abas');
        legenda = dialogo.querySelector('.demo-legenda');
        tituloEl = dialogo.querySelector('#demo-titulo');
        tipoEl = dialogo.querySelector('.demo-tipo');
        novaAba = dialogo.querySelector('#demo-nova-aba');

        dialogo.querySelector('[data-fechar]').addEventListener('click', () => dialogo.close());
        dialogo.addEventListener('click', e => { if (e.target === dialogo) dialogo.close(); });
        // ao fechar, descarrega tudo: para o jogo, o vídeo e o terminal
        dialogo.addEventListener('close', () => { limparPalco(); document.body.classList.remove('demo-aberta'); });
        abas.addEventListener('click', e => {
            const aba = e.target.closest('[role="tab"]');
            if (aba) mostrar(Number(aba.dataset.indice));
        });
        abas.addEventListener('keydown', e => {
            if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
            const total = atual.demos.length;
            const ativo = Number(abas.querySelector('[aria-selected="true"]').dataset.indice);
            const proximo = (ativo + (e.key === 'ArrowRight' ? 1 : -1) + total) % total;
            mostrar(proximo);
            abas.querySelector(`[data-indice="${proximo}"]`).focus();
        });
    }

    function limparPalco() {
        terminalAtivo?.parar();
        terminalAtivo = null;
        palco.innerHTML = '';
    }

    function abrir(projeto) {
        if (!dialogo) criarDialogo();
        atual = projeto;
        tituloEl.textContent = projeto.titulo;
        abas.innerHTML = projeto.demos.length > 1 ? projeto.demos.map((d, i) =>
            `<button type="button" role="tab" class="chip" data-indice="${i}" aria-selected="false" tabindex="-1">${ico(ICONE_DEMO[d.tipo])}${escapar(d.rotulo)}</button>`
        ).join('') : '';
        abas.hidden = projeto.demos.length < 2;
        document.body.classList.add('demo-aberta');
        dialogo.showModal();
        mostrar(0);
    }

    function mostrar(indice) {
        const demo = atual.demos[indice];
        limparPalco();
        abas.querySelectorAll('[role="tab"]').forEach(a => {
            const ativo = Number(a.dataset.indice) === indice;
            a.setAttribute('aria-selected', String(ativo));
            a.setAttribute('aria-pressed', String(ativo));
            a.tabIndex = ativo ? 0 : -1;
        });
        tipoEl.textContent = ROTULO_TIPO[demo.tipo];
        const toque = matchMedia('(pointer: coarse)').matches;
        legenda.textContent = demo.legenda + (demo.tipo === 'jogo' && toque ? ' Os jogos precisam de teclado e mouse, então funcionam melhor no computador.' : '');

        const externo = demo.tipo === 'terminal' ? null : demo.src;
        novaAba.hidden = !externo;
        if (externo) novaAba.href = externo;

        if (demo.tipo === 'jogo' || demo.tipo === 'site') {
            // sites de fora rodam isolados: sem acesso a esta página e sem poder redirecioná-la
            const isolamento = demo.tipo === 'site' ? ' sandbox="allow-scripts allow-same-origin allow-forms"' : '';
            palco.innerHTML = `<div class="demo-moldura" style="aspect-ratio: ${escapar(demo.proporcao)}">
                <iframe src="${escapar(demo.src)}" title="${escapar(atual.titulo)}" allow="fullscreen; autoplay; gamepad" allowfullscreen${isolamento}></iframe></div>`;
        } else if (demo.tipo === 'video') {
            const autoplay = document.documentElement.dataset.movimento !== 'reduzido';
            palco.innerHTML = `<video class="demo-video" src="${escapar(demo.src)}" poster="${escapar(demo.capa)}" controls muted loop playsinline ${autoplay ? 'autoplay' : ''} preload="metadata"></video>`;
        } else if (demo.tipo === 'imagem') {
            palco.innerHTML = `<img class="demo-imagem" src="${escapar(demo.src)}" alt="${escapar(demo.legenda)}">`;
        } else if (demo.tipo === 'terminal') {
            palco.innerHTML = `<p class="demo-carregando">Carregando a gravação…</p>`;
            carregarTerminais().then(() => {
                if (atual.demos[indice] !== demo || !dialogo.open) return;
                palco.innerHTML = '';
                terminalAtivo = new Terminal(palco, window.TERMINAIS[demo.sessao], demo.sessao, demo.largo);
            }).catch(() => {
                palco.innerHTML = `<p class="demo-carregando">Não foi possível carregar a gravação. Verifique a conexão e tente de novo.</p>`;
            });
        }
    }

    let promessaTerminais;
    function carregarTerminais() {
        if (window.TERMINAIS) return Promise.resolve();
        promessaTerminais ??= new Promise((ok, erro) => {
            const s = document.createElement('script');
            s.src = 'midia/terminais.js';
            s.onload = ok;
            s.onerror = () => { promessaTerminais = null; erro(); };
            document.head.appendChild(s);
        });
        return promessaTerminais;
    }

    /* ---------- Reprodutor de terminal ---------- */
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
                            <button type="button" class="term-botao" data-acao="pausar" aria-label="Pausar">${ico('i-pausar')}</button>
                            <button type="button" class="term-botao" data-acao="reiniciar" aria-label="Reiniciar">${ico('i-reiniciar')}</button>
                            <button type="button" class="term-botao term-vel" data-acao="velocidade" aria-label="Velocidade: 1x">1x</button>
                            <button type="button" class="term-botao" data-acao="pular" aria-label="Mostrar tudo de uma vez">${ico('i-avancar')}</button>
                        </div>
                    </div>
                    <pre class="term-tela${largo ? ' largo' : ''}" tabindex="0" aria-label="Saída do terminal"></pre>
                </div>`;
            this.tela = container.querySelector('.term-tela');
            this.botaoPausar = container.querySelector('[data-acao="pausar"]');
            this.botaoVel = container.querySelector('[data-acao="velocidade"]');
            container.querySelector('.term-controles').addEventListener('click', e => {
                const acao = e.target.closest('[data-acao]')?.dataset.acao;
                if (acao === 'pausar') this.alternarPausa();
                if (acao === 'reiniciar') this.iniciar();
                if (acao === 'velocidade') this.trocarVelocidade();
                if (acao === 'pular') this.mostrarTudo();
            });
            this.iniciar();
        }

        // espera respeitando pausa, velocidade e cancelamento
        async esperar(ms, sessao) {
            let restante = ms;
            while (restante > 0) {
                if (sessao !== this.sessao) throw new Error('cancelado');
                await new Promise(r => setTimeout(r, 16));
                if (!this.pausado) restante -= 16 * this.velocidade;
            }
            if (sessao !== this.sessao) throw new Error('cancelado');
        }

        limparAnsi(texto) {
            return texto.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
        }

        adicionar(texto, classe) {
            const no = classe ? Object.assign(document.createElement('span'), { className: classe, textContent: texto }) : document.createTextNode(texto);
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
            this.botaoPausar.innerHTML = ico('i-pausar');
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
                        // saída: limpa a tela quando o programa pede e mostra linha por linha
                        const partes = texto.split(/\x1b\[2J\x1b\[H|\x1b\[H\x1b\[2J|\x1b\[2J/);
                        for (let p = 0; p < partes.length; p++) {
                            if (p > 0) this.tela.textContent = '';
                            const linhas = this.limparAnsi(partes[p]).split('\n');
                            for (let l = 0; l < linhas.length; l++) {
                                this.adicionar(linhas[l] + (l < linhas.length - 1 ? '\n' : ''));
                                await this.esperar(22, sessao);
                            }
                        }
                        await this.esperar(700, sessao);
                    }
                }
                this.adicionar('$ ', 't-prompt');
                this.adicionar(' ', 't-cursor');
            } catch { /* reprodução cancelada */ }
        }

        alternarPausa() {
            this.pausado = !this.pausado;
            this.botaoPausar.innerHTML = ico(this.pausado ? 'i-play' : 'i-pausar');
            this.botaoPausar.setAttribute('aria-label', this.pausado ? 'Continuar' : 'Pausar');
        }

        trocarVelocidade() {
            this.velocidade = this.velocidade === 1 ? 2 : this.velocidade === 2 ? 4 : 1;
            this.botaoVel.textContent = `${this.velocidade}x`;
            this.botaoVel.setAttribute('aria-label', `Velocidade: ${this.velocidade}x`);
        }

        mostrarTudo() {
            this.sessao++;
            const fim = [];
            this.tela.textContent = '';
            for (const [tipo, conteudo] of this.eventos) {
                if (tipo === 'c') fim.push(['$ ', 't-prompt'], [conteudo, 't-cmd'], ['\n']);
                else if (tipo === 'i') fim.push([conteudo, 't-entrada'], ['\n']);
                else {
                    const partes = conteudo.split(/\x1b\[2J\x1b\[H|\x1b\[H\x1b\[2J|\x1b\[2J/);
                    partes.forEach((parte, i) => {
                        if (i > 0) fim.push(['\n']);
                        fim.push([this.limparAnsi(parte)]);
                    });
                }
            }
            fim.push(['$ ', 't-prompt']);
            fim.forEach(([t, c]) => this.adicionar(t, c));
            this.tela.scrollTop = 0;
        }

        parar() { this.sessao++; }
    }

    // Qualquer elemento com data-demo abre a demonstração do projeto correspondente
    document.addEventListener('click', e => {
        const gatilho = e.target.closest('[data-demo]');
        if (!gatilho || typeof PROJETOS === 'undefined') return;
        const projeto = PROJETOS.find(p => slug(p.titulo) === gatilho.dataset.demo);
        if (projeto?.demos) abrir(projeto);
    });
})();
