/* =========================================================
   Animações do site
   Organizadas em camadas, para os efeitos não disputarem atenção:
   - ambiente (lento, ao fundo): aurora e constelação
   - entrada (uma vez): títulos, rótulos, digitação, selos
     (a entrada do topo em si é feita em CSS, no style.css)
   - rolagem: parallax do topo, faixas, capas, linha do tempo (CSS)
   - interação (só quando a pessoa age): inclinação, ímã, onda, holofote
   Tudo que segue o cursor usa a mesma mola, para o movimento
   ter peso e parecer um sistema só.

   O modo de movimento fica em html[data-movimento]:
   "completo" (padrão) ou "reduzido" (quando o sistema pede
   menos animação ou quando a pessoa escolhe pelo botão do topo).
   Cada efeito consulta o modo na hora, então trocar pelo botão
   vale na mesma página, sem recarregar.
   ========================================================= */
(() => {
    const raiz = document.documentElement;
    const reduzido = () => raiz.dataset.movimento === 'reduzido';
    const mouseFino = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const esperar = ms => new Promise(r => setTimeout(r, ms));

    /* Mola: aproxima os valores atuais dos valores-alvo a cada quadro, com velocidade e
       amortecimento, e para sozinha quando assenta. Devolve a função que muda o alvo. */
    function mola(aplicar, inicio, { rigidez = 0.1, amortecimento = 0.75 } = {}) {
        const atual = { ...inicio }, alvo = { ...inicio }, vel = {};
        for (const k in inicio) vel[k] = 0;
        let rodando = false;
        function passo() {
            let mexendo = false;
            for (const k in alvo) {
                vel[k] = (vel[k] + (alvo[k] - atual[k]) * rigidez) * amortecimento;
                atual[k] += vel[k];
                if (Math.abs(vel[k]) > 0.01 || Math.abs(alvo[k] - atual[k]) > 0.01) mexendo = true;
                else atual[k] = alvo[k];
            }
            aplicar(atual);
            if (mexendo) requestAnimationFrame(passo); else rodando = false;
        }
        return novo => {
            Object.assign(alvo, novo);
            if (!rodando) { rodando = true; requestAnimationFrame(passo); }
        };
    }

    /* ---------- 1. Constelação no topo ----------
       Pontos que vagam e se ligam quando estão perto; o cursor atrai os pontos e puxa linhas.
       Só desenha enquanto o topo está visível; no modo reduzido fica um quadro parado. */
    function constelacao() {
        const canvas = document.getElementById('constelacao');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const mouse = { x: -9999, y: -9999 };
        let largura, altura, pontos = [], rgb = corAcento(), visivel = true, rodando = false;

        function corAcento() {
            const hex = getComputedStyle(raiz).getPropertyValue('--acento').trim().replace('#', '') || '9d78ff';
            const n = parseInt(hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex, 16);
            return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
        }

        function dimensionar() {
            const dpr = Math.min(devicePixelRatio || 1, 2);
            largura = canvas.clientWidth;
            altura = canvas.clientHeight;
            canvas.width = largura * dpr;
            canvas.height = altura * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const quantidade = Math.min(75, Math.floor((largura * altura) / 15000));
            pontos = Array.from({ length: quantidade }, () => ({
                x: Math.random() * largura,
                y: Math.random() * altura,
                vx: (Math.random() - 0.5) * 0.35,
                vy: (Math.random() - 0.5) * 0.35,
                r: Math.random() * 1.2 + 0.6,
                fase: Math.random() * Math.PI * 2
            }));
            desenhar(false);
        }

        // mover = false desenha um quadro parado (usado no modo reduzido)
        function desenhar(mover) {
            const agora = performance.now() / 1000;
            ctx.clearRect(0, 0, largura, altura);
            const alcance = 130;
            ctx.lineWidth = 1;
            for (let i = 0; i < pontos.length; i++) {
                const p = pontos[i];
                const dxm = mouse.x - p.x, dym = mouse.y - p.y;
                const dm = Math.hypot(dxm, dym) || 1;
                if (mover) {
                    if (dm < 200) { p.vx += dxm / dm * 0.012; p.vy += dym / dm * 0.012; }
                    p.vx *= 0.99; p.vy *= 0.99;
                    if (Math.hypot(p.vx, p.vy) < 0.12) { p.vx += (Math.random() - 0.5) * 0.05; p.vy += (Math.random() - 0.5) * 0.05; }
                    p.x += p.vx; p.y += p.vy;
                    if (p.x < 0 || p.x > largura) p.vx *= -1;
                    if (p.y < 0 || p.y > altura) p.vy *= -1;
                }
                for (let j = i + 1; j < pontos.length; j++) {
                    const q = pontos[j];
                    const d = Math.hypot(p.x - q.x, p.y - q.y);
                    if (d < alcance) {
                        ctx.strokeStyle = `rgba(${rgb}, ${(1 - d / alcance) * 0.22})`;
                        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
                    }
                }
                if (mover && dm < 180) {
                    ctx.strokeStyle = `rgba(${rgb}, ${(1 - dm / 180) * 0.5})`;
                    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
                }
                // cada ponto cintila em ritmo próprio
                const brilho = mover ? 0.45 + Math.sin(agora * 1.6 + p.fase) * 0.3 : 0.6;
                ctx.fillStyle = `rgba(${rgb}, ${brilho})`;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            }
        }

        function laco() {
            if (!visivel || document.hidden || reduzido()) { rodando = false; desenhar(false); return; }
            desenhar(true);
            requestAnimationFrame(laco);
        }
        function iniciar() { if (!rodando && visivel && !document.hidden && !reduzido()) { rodando = true; requestAnimationFrame(laco); } }

        const hero = canvas.parentElement;
        hero.addEventListener('pointermove', e => {
            const r = canvas.getBoundingClientRect();
            mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
        });
        hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
        new IntersectionObserver(([en]) => { visivel = en.isIntersecting; iniciar(); }).observe(canvas);
        document.addEventListener('visibilitychange', iniciar);
        new MutationObserver(() => { rgb = corAcento(); desenhar(false); iniciar(); })
            .observe(raiz, { attributes: true, attributeFilter: ['data-tema', 'data-movimento'] });
        let espera;
        addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(dimensionar, 150); });

        dimensionar();
        iniciar();
    }

    /* ---------- 2. Aurora ao fundo, com uma luz que segue o cursor ---------- */
    function aurora() {
        const camada = document.createElement('div');
        camada.className = 'aurora';
        camada.setAttribute('aria-hidden', 'true');
        camada.innerHTML = '<i></i><i></i><i></i><i class="aurora-cursor"></i>';
        document.body.prepend(camada);
        if (!mouseFino) return;

        const luz = camada.querySelector('.aurora-cursor');
        let metade = luz.offsetWidth / 2;
        addEventListener('resize', () => { metade = luz.offsetWidth / 2; });
        // mola mais lenta que as outras: a luz chega depois do cursor, como um rastro
        const mover = mola(({ x, y }) => { luz.style.translate = `${x}px ${y}px`; },
            { x: innerWidth / 2 - metade, y: innerHeight / 2 - metade }, { rigidez: 0.04, amortecimento: 0.82 });
        addEventListener('pointermove', e => {
            if (reduzido()) return;
            luz.classList.add('ativa');
            mover({ x: e.clientX - metade, y: e.clientY - metade });
        }, { passive: true });
        raiz.addEventListener('mouseleave', () => luz.classList.remove('ativa'));
    }

    /* ---------- 3. Títulos subindo palavra por palavra ---------- */
    function dividirEmPalavras(titulo) {
        const textoCompleto = titulo.textContent.replace(/\s+/g, ' ').trim();
        const visual = document.createElement('span');
        visual.setAttribute('aria-hidden', 'true');
        let indice = 0;

        function palavra(conteudo) {
            const caixa = document.createElement('span');
            caixa.className = 'palavra';
            const interno = document.createElement('span');
            // atrasos que encurtam ao longo da frase: soa como uma onda, e não como um metrônomo
            interno.style.setProperty('--atraso', `${Math.round(75 * Math.pow(indice++, 0.8))}ms`);
            interno.append(conteudo);
            caixa.append(interno);
            return caixa;
        }

        // percorre o título mantendo os elementos internos (como o <em>) em volta de cada palavra
        function percorrer(no, embrulhar) {
            no.childNodes.forEach(filho => {
                if (filho.nodeType === Node.TEXT_NODE) {
                    filho.textContent.split(/(\s+)/).forEach(parte => {
                        if (!parte) return;
                        if (/^\s+$/.test(parte)) { visual.append(' '); return; }
                        visual.append(palavra(embrulhar(document.createTextNode(parte))));
                    });
                } else if (filho.nodeType === Node.ELEMENT_NODE) {
                    percorrer(filho, n => {
                        const copia = document.createElement(filho.tagName);
                        if (filho.className) copia.className = filho.className;
                        copia.append(n);
                        return embrulhar(copia);
                    });
                }
            });
        }
        percorrer(titulo, n => n);

        // leitores de tela recebem a frase inteira, sem os pedaços
        const leitor = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: textoCompleto });
        titulo.replaceChildren(leitor, visual);
        titulo.classList.add('dividido');
    }

    function titulosAnimados() {
        const titulos = document.querySelectorAll('.titulo-secao, .pagina-topo h1, .contato-titulo, .erro h1');
        const obs = new IntersectionObserver(entradas => {
            entradas.forEach(en => {
                if (!en.isIntersecting) return;
                en.target.classList.add('em-cena');
                obs.unobserve(en.target);
            });
        }, { threshold: 0.25 });
        titulos.forEach(t => { dividirEmPalavras(t); obs.observe(t); });
    }

    /* ---------- 4. Rótulos em mono "decodificando" ao aparecer ---------- */
    function rotulosDecodificados() {
        const simbolos = '!<>-_\\/[]{}=+*^?#01';
        const obs = new IntersectionObserver(entradas => {
            entradas.forEach(en => {
                if (!en.isIntersecting) return;
                obs.unobserve(en.target);
                if (reduzido()) return;
                const { visual, final } = en.target.decodificar;
                let quadro = 0;
                const total = 18;
                const passo = () => {
                    quadro++;
                    visual.textContent = final.split('').map((ch, i) =>
                        ch === ' ' || i < (quadro / total) * final.length ? ch : simbolos[Math.floor(Math.random() * simbolos.length)]
                    ).join('');
                    if (quadro < total) setTimeout(passo, 32);
                    else visual.textContent = final;
                };
                passo();
            });
        }, { threshold: 1 });

        document.querySelectorAll('.rotulo, .migalhas > p').forEach(el => {
            const no = [...el.childNodes].reverse().find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
            if (!no) return;
            const final = no.textContent.trim();
            const leitor = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: final });
            const visual = Object.assign(document.createElement('span'), { textContent: final });
            visual.setAttribute('aria-hidden', 'true');
            no.replaceWith(leitor, visual);
            el.decodificar = { visual, final };
            obs.observe(el);
        });
    }

    /* ---------- 5. Digitação: frases no topo e a ficha "whoami" ---------- */
    // As frases trocam só o texto, sem deslocar nada, então rodam nos dois modos de movimento.
    function frasesDigitadas() {
        const digitado = document.getElementById('digitado');
        if (!digitado) return;
        const frases = JSON.parse(digitado.dataset.frases);
        let i = 0, letra = frases[0].length, apagando = true;
        const passo = () => {
            const frase = frases[i];
            letra += apagando ? -1 : 1;
            digitado.textContent = frase.slice(0, letra);
            let espera = apagando ? 30 : 65;
            if (!apagando && letra === frase.length) { apagando = true; espera = 2200; }
            else if (apagando && letra === 0) { apagando = false; i = (i + 1) % frases.length; espera = 350; }
            setTimeout(passo, espera);
        };
        setTimeout(passo, 2600);
    }

    async function fichaDigitada() {
        const valores = [...document.querySelectorAll('.ficha dd')];
        if (!valores.length || reduzido()) return;
        // o texto completo fica para leitores de tela; a parte visível é digitada
        const alvos = valores.map(dd => {
            const texto = dd.textContent;
            dd.innerHTML = `<span class="sr-only"></span><span aria-hidden="true"></span>`;
            dd.firstChild.textContent = texto;
            return { dd, texto, visivel: dd.lastChild };
        });
        await esperar(1300); // depois que a entrada do topo assenta
        for (const { dd, texto, visivel } of alvos) {
            dd.classList.add('digitando-agora');
            for (const letra of texto) {
                visivel.textContent += letra;
                await esperar(reduzido() ? 0 : 18 + Math.random() * 28);
            }
            dd.classList.remove('digitando-agora');
            await esperar(120);
        }
    }

    /* ---------- 6. Faixas de tecnologias movidas pela rolagem ----------
       Andam sozinhas devagar, aceleram com a velocidade da rolagem e trocam de sentido
       quando a pessoa rola para cima. Passar o mouse desacelera até parar. */
    function faixasVivas() {
        const faixa = document.querySelector('.faixa');
        if (!faixa) return;
        const trilhos = [...faixa.querySelectorAll('.faixa-trilho')];
        faixa.classList.add('viva');
        const pos = trilhos.map(() => 0);
        let larguras = [], visivel = true, rodando = false, ultimoY = scrollY, ultimoT = performance.now();
        let impulso = 0, sentido = 1, fator = 1, fatorAlvo = 1;

        const medir = () => { larguras = trilhos.map(t => t.scrollWidth / 2); };
        medir();
        document.fonts?.ready.then(medir);
        addEventListener('resize', medir);
        faixa.addEventListener('pointerenter', () => { fatorAlvo = 0; });
        faixa.addEventListener('pointerleave', () => { fatorAlvo = 1; });

        function quadro(agora) {
            if (!visivel || reduzido()) {
                rodando = false;
                if (reduzido()) trilhos.forEach(t => { t.style.transform = ''; });
                return;
            }
            const dt = Math.min(64, agora - ultimoT) / 1000;
            ultimoT = agora;
            const dy = scrollY - ultimoY;
            ultimoY = scrollY;
            if (dy) sentido = dy > 0 ? 1 : -1;
            // impulso suavizado a partir da velocidade de rolagem (px/s), com teto
            impulso += (Math.min(Math.abs(dy) / Math.max(dt, 0.001), 3000) * 0.35 - impulso) * 0.08;
            fator += (fatorAlvo - fator) * 0.08;
            trilhos.forEach((t, i) => {
                const base = i === 0 ? 40 : 28;
                const direcao = (t.classList.contains('reverso') ? -1 : 1) * sentido;
                pos[i] -= (base + impulso) * fator * direcao * dt;
                const w = larguras[i] || 1;
                pos[i] = ((pos[i] % w) - w) % w;
                t.style.transform = `translate3d(${pos[i]}px, 0, 0)`;
            });
            requestAnimationFrame(quadro);
        }
        function iniciar() {
            if (rodando || !visivel || reduzido()) return;
            rodando = true; ultimoT = performance.now(); ultimoY = scrollY;
            requestAnimationFrame(quadro);
        }
        new IntersectionObserver(([en]) => { visivel = en.isIntersecting; iniciar(); }).observe(faixa);
        new MutationObserver(iniciar).observe(raiz, { attributes: true, attributeFilter: ['data-movimento'] });
    }

    /* ---------- 7. Parallax do topo ao rolar ----------
       Texto, foto e constelação se movem em velocidades diferentes, criando profundidade. */
    function parallaxTopo() {
        const hero = document.querySelector('.hero');
        if (!hero) return;
        const texto = hero.querySelector('.hero-grade > div:first-child');
        const foto = hero.querySelector('.hero-foto');
        const ceu = document.getElementById('constelacao');
        const largo = matchMedia('(min-width: 981px)');
        let pendente = false;
        const aplicar = () => {
            pendente = false;
            const y = scrollY;
            if (reduzido() || !largo.matches) {
                [texto, foto, ceu].forEach(el => { if (el) el.style.translate = ''; });
                if (texto) texto.style.opacity = '';
                return;
            }
            if (y > innerHeight * 1.3) return;
            texto.style.translate = `0 ${y * 0.16}px`;
            texto.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.9)));
            foto.style.translate = `0 ${y * 0.06}px`;
            if (ceu) ceu.style.translate = `0 ${y * 0.3}px`;
        };
        addEventListener('scroll', () => { if (!pendente) { pendente = true; requestAnimationFrame(aplicar); } }, { passive: true });
    }

    /* ---------- 8. Foto com inclinação 3D e reflexo; selos em profundidades diferentes ---------- */
    function fotoViva() {
        const foto = document.querySelector('.hero-foto');
        if (!foto || !mouseFino) return;
        const hero = foto.closest('.hero');
        const moldura = foto.querySelector('.foto-moldura');

        const inclinar = mola(({ rx, ry }) => {
            moldura.style.transform = rx || ry ? `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)` : '';
        }, { rx: 0, ry: 0 }, { rigidez: 0.12, amortecimento: 0.72 });

        foto.addEventListener('pointermove', e => {
            const r = foto.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
            moldura.style.setProperty('--gx', `${px * 100}%`);
            moldura.style.setProperty('--gy', `${py * 100}%`);
            moldura.classList.add('ativa');
            if (!reduzido()) inclinar({ rx: (0.5 - py) * 12, ry: (px - 0.5) * 14 });
        });
        foto.addEventListener('pointerleave', () => { moldura.classList.remove('ativa'); inclinar({ rx: 0, ry: 0 }); });

        // cada selo reage ao cursor com uma profundidade (e sentido) diferente
        const selos = [...foto.querySelectorAll('.selo-flutuante')].map((selo, i) => ({
            profundidade: [-22, 28, -14][i] ?? 12,
            mover: mola(({ x, y }) => { selo.style.translate = x || y ? `${x}px ${y}px` : ''; }, { x: 0, y: 0 }, { rigidez: 0.06, amortecimento: 0.8 })
        }));
        hero.addEventListener('pointermove', e => {
            if (reduzido()) return;
            const r = hero.getBoundingClientRect();
            const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
            selos.forEach(s => s.mover({ x: nx * s.profundidade, y: ny * s.profundidade }));
        });
        hero.addEventListener('pointerleave', () => selos.forEach(s => s.mover({ x: 0, y: 0 })));
    }

    /* ---------- 9. Capas com inclinação 3D e reflexo; holofote nos certificados ---------- */
    function cartoesVivos() {
        if (!mouseFino) return;
        const molas = new WeakMap();
        let ativo = null;
        const molaDe = el => {
            if (!molas.has(el)) {
                molas.set(el, mola(({ rx, ry }) => {
                    el.style.transform = rx || ry ? `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg)` : '';
                }, { rx: 0, ry: 0 }, { rigidez: 0.1, amortecimento: 0.74 }));
            }
            return molas.get(el);
        };
        const soltar = () => {
            if (!ativo) return;
            molaDe(ativo)({ rx: 0, ry: 0 });
            ativo.classList.remove('ativa');
            ativo = null;
        };
        document.addEventListener('pointermove', e => {
            const cert = e.target.closest?.('.cert');
            if (cert) {
                const r = cert.getBoundingClientRect();
                cert.style.setProperty('--mx', `${e.clientX - r.left}px`);
                cert.style.setProperty('--my', `${e.clientY - r.top}px`);
            }
            const capa = e.target.closest?.('.projeto-capa, .capa-tipografica');
            if (ativo && ativo !== capa) soltar();
            if (!capa) return;
            const r = capa.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
            capa.style.setProperty('--gx', `${px * 100}%`);
            capa.style.setProperty('--gy', `${py * 100}%`);
            capa.classList.add('ativa');
            ativo = capa;
            if (!reduzido()) molaDe(capa)({ rx: (0.5 - py) * 7, ry: (px - 0.5) * 9 });
        }, { passive: true });
        raiz.addEventListener('mouseleave', soltar);
    }

    /* ---------- 10. Botões magnéticos e onda ao clicar ---------- */
    function botoesMagneticos() {
        if (!mouseFino) return;
        document.querySelectorAll('.botao').forEach(botao => {
            let x = 0, y = 0;
            const mover = mola(v => {
                x = v.x; y = v.y;
                botao.style.translate = x || y ? `${x}px ${y}px` : '';
            }, { x: 0, y: 0 }, { rigidez: 0.15, amortecimento: 0.7 });
            botao.addEventListener('pointermove', e => {
                if (reduzido()) return;
                // desconta o deslocamento atual, para o botão não "fugir" do próprio cursor
                const r = botao.getBoundingClientRect();
                const cx = r.left - x + r.width / 2, cy = r.top - y + r.height / 2;
                mover({ x: (e.clientX - cx) * 0.22, y: (e.clientY - cy) * 0.35 });
            });
            botao.addEventListener('pointerleave', () => mover({ x: 0, y: 0 }));
        });
    }

    function ondasDeClique() {
        document.addEventListener('pointerdown', e => {
            if (reduzido()) return;
            const alvo = e.target.closest('.botao, .botao-projeto:not(.privado), .chip, .botao-copiar');
            if (!alvo) return;
            const r = alvo.getBoundingClientRect();
            const tamanho = Math.max(r.width, r.height) * 1.2;
            const onda = document.createElement('span');
            onda.className = 'onda';
            onda.style.cssText = `width:${tamanho}px;height:${tamanho}px;left:${e.clientX - r.left - tamanho / 2}px;top:${e.clientY - r.top - tamanho / 2}px`;
            alvo.appendChild(onda);
            onda.addEventListener('animationend', () => onda.remove());
        });
    }

    /* ---------- 11. Números contando ao aparecer ---------- */
    function contadores() {
        const obs = new IntersectionObserver(entradas => {
            entradas.forEach(en => {
                if (!en.isIntersecting) return;
                obs.unobserve(en.target);
                const el = en.target;
                const alvo = parseFloat(el.textContent);
                if (!alvo || reduzido()) return;
                const inicio = performance.now();
                const duracao = 1400;
                const quadro = agora => {
                    const t = Math.min(1, (agora - inicio) / duracao);
                    el.textContent = Math.round(alvo * (1 - Math.pow(1 - t, 4)));
                    if (t < 1) requestAnimationFrame(quadro);
                };
                requestAnimationFrame(quadro);
            });
        }, { threshold: 0.6 });
        // espera os scripts de dados preencherem os valores reais
        requestAnimationFrame(() => document.querySelectorAll('[data-contar]').forEach(n => obs.observe(n)));
    }

    /* ---------- 12. Capas dos destaques se revelando ao rolar ----------
       Observa o elemento pai, porque o navegador considera "fora da tela" um elemento
       cujo clip-path está totalmente fechado, e o observador nunca dispararia. */
    function capasReveladas() {
        requestAnimationFrame(() => {
            const capas = document.querySelectorAll('.revelar-midia');
            if (!('IntersectionObserver' in window)) { capas.forEach(c => c.classList.add('visivel')); return; }
            const obs = new IntersectionObserver(entradas => {
                entradas.forEach(en => {
                    if (!en.isIntersecting) return;
                    en.target.querySelector('.revelar-midia')?.classList.add('visivel');
                    obs.unobserve(en.target);
                });
            }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
            capas.forEach(c => obs.observe(c.parentElement));
        });
    }

    /* Ao entrar no modo reduzido, desfaz na hora os deslocamentos deixados pelos efeitos */
    function limparAoReduzir() {
        const limpar = () => {
            document.querySelectorAll('.foto-moldura, .projeto-capa, .capa-tipografica').forEach(el => { el.style.transform = ''; });
            document.querySelectorAll('.botao, .selo-flutuante, .hero-foto, .hero-grade > div, #constelacao').forEach(el => { el.style.translate = ''; });
            const texto = document.querySelector('.hero-grade > div:first-child');
            if (texto) texto.style.opacity = '';
        };
        new MutationObserver(() => {
            if (!reduzido()) return;
            limpar();
            setTimeout(limpar, 800); // depois que alguma mola em andamento assentar
        }).observe(raiz, { attributes: true, attributeFilter: ['data-movimento'] });
    }

    document.addEventListener('DOMContentLoaded', () => {
        aurora();
        constelacao();
        titulosAnimados();
        rotulosDecodificados();
        frasesDigitadas();
        fichaDigitada();
        faixasVivas();
        parallaxTopo();
        fotoViva();
        cartoesVivos();
        botoesMagneticos();
        ondasDeClique();
        contadores();
        capasReveladas();
        limparAoReduzir();
    });
})();
