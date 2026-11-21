/* =========================================================
   Animações do site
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
    const corAcento = () => getComputedStyle(raiz).getPropertyValue('--acento').trim() || '#9d78ff';

    /* ---------- 1. Constelação de partículas no topo ---------- */
    function constelacao() {
        const canvas = document.getElementById('constelacao');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const mouse = { x: -9999, y: -9999 };
        let largura, altura, pontos = [], cor = corAcento(), visivel = true;

        function hexParaRgb(hex) {
            const h = hex.replace('#', '');
            const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
            return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
        }

        function dimensionar() {
            const dpr = Math.min(devicePixelRatio || 1, 2);
            largura = canvas.clientWidth;
            altura = canvas.clientHeight;
            canvas.width = largura * dpr;
            canvas.height = altura * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const quantidade = Math.min(85, Math.floor((largura * altura) / 13000));
            pontos = Array.from({ length: quantidade }, () => ({
                x: Math.random() * largura,
                y: Math.random() * altura,
                vx: (Math.random() - 0.5) * 0.4,
                vy: (Math.random() - 0.5) * 0.4,
                r: Math.random() * 1.6 + 0.8,
                fase: Math.random() * Math.PI * 2
            }));
            desenhar(false);
        }

        // mover = false desenha um quadro parado (usado no modo reduzido)
        function desenhar(mover) {
            const rgb = hexParaRgb(cor);
            const agora = performance.now() / 1000;
            ctx.clearRect(0, 0, largura, altura);
            const alcance = 135;
            for (let i = 0; i < pontos.length; i++) {
                const p = pontos[i];
                const dxm = mouse.x - p.x, dym = mouse.y - p.y;
                const dm = Math.hypot(dxm, dym) || 1;
                if (mover) {
                    if (dm < 190) { p.vx += dxm / dm * 0.014; p.vy += dym / dm * 0.014; }
                    p.vx *= 0.99; p.vy *= 0.99;
                    if (Math.hypot(p.vx, p.vy) < 0.14) { p.vx += (Math.random() - 0.5) * 0.06; p.vy += (Math.random() - 0.5) * 0.06; }
                    p.x += p.vx; p.y += p.vy;
                    if (p.x < 0 || p.x > largura) p.vx *= -1;
                    if (p.y < 0 || p.y > altura) p.vy *= -1;
                }
                for (let j = i + 1; j < pontos.length; j++) {
                    const q = pontos[j];
                    const d = Math.hypot(p.x - q.x, p.y - q.y);
                    if (d < alcance) {
                        ctx.strokeStyle = `rgba(${rgb}, ${(1 - d / alcance) * 0.35})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
                    }
                }
                if (mover && dm < 170) {
                    ctx.strokeStyle = `rgba(${rgb}, ${(1 - dm / 170) * 0.65})`;
                    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
                }
                // cada ponto "respira" (cintila) em ritmo próprio
                const brilho = mover ? 0.55 + Math.sin(agora * 2 + p.fase) * 0.35 : 0.8;
                ctx.fillStyle = `rgba(${rgb}, ${brilho})`;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            }
        }

        let paradoDesenhado = false;
        function laco() {
            if (visivel && !document.hidden) {
                if (!reduzido()) { desenhar(true); paradoDesenhado = false; }
                else if (!paradoDesenhado) { desenhar(false); paradoDesenhado = true; }
            }
            requestAnimationFrame(laco);
        }

        const hero = canvas.parentElement;
        hero.addEventListener('pointermove', e => {
            const r = canvas.getBoundingClientRect();
            mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
        });
        hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
        new IntersectionObserver(([en]) => { visivel = en.isIntersecting; }).observe(canvas);
        new MutationObserver(() => { cor = corAcento(); paradoDesenhado = false; })
            .observe(raiz, { attributes: true, attributeFilter: ['data-tema'] });
        let espera;
        addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(dimensionar, 150); });

        dimensionar();
        laco();
    }

    /* ---------- 2. Títulos entrando palavra por palavra ---------- */
    function dividirEmPalavras(titulo) {
        const textoCompleto = titulo.textContent.replace(/\s+/g, ' ').trim();
        let indice = 0;
        const visual = document.createElement('span');
        visual.setAttribute('aria-hidden', 'true');

        titulo.childNodes.forEach(no => {
            if (no.nodeType === Node.TEXT_NODE) {
                no.textContent.split(/(\s+)/).forEach(parte => {
                    if (!parte) return;
                    if (/^\s+$/.test(parte)) { visual.append(' '); return; }
                    const palavra = document.createElement('span');
                    palavra.className = 'palavra';
                    palavra.style.setProperty('--i', indice++);
                    palavra.textContent = parte;
                    visual.append(palavra);
                });
            } else if (no.nodeType === Node.ELEMENT_NODE) {
                const clone = no.cloneNode(true);
                clone.classList.add('palavra');
                clone.style.setProperty('--i', indice++);
                visual.append(clone);
            }
        });

        // leitores de tela recebem a frase inteira, sem os pedaços
        const leitor = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: textoCompleto });
        titulo.replaceChildren(leitor, visual);
        titulo.classList.add('dividido');
    }

    function titulosAnimados() {
        const titulos = document.querySelectorAll('[data-animar-titulo], .titulo-secao, .pagina-topo h1, .contato-caixa h2, .erro h1');
        const obs = new IntersectionObserver(entradas => {
            entradas.forEach(en => {
                if (!en.isIntersecting) return;
                en.target.classList.add('em-cena');
                obs.unobserve(en.target);
            });
        }, { threshold: 0.3 });
        titulos.forEach(t => { dividirEmPalavras(t); obs.observe(t); });
    }

    /* ---------- 3. Rótulos com efeito "decodificando" ---------- */
    function rotulosDecodificados() {
        const simbolos = '!<>-_\\/[]{}=+*^?#01';
        document.querySelectorAll('.rotulo').forEach(rotulo => {
            const final = rotulo.textContent.trim();
            rotulo.textContent = '';
            const leitor = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: final });
            const visual = Object.assign(document.createElement('span'), { textContent: final });
            visual.setAttribute('aria-hidden', 'true');
            rotulo.append(leitor, visual);

            const obs = new IntersectionObserver(([en]) => {
                if (!en.isIntersecting) return;
                obs.disconnect();
                rotulo.classList.add('em-cena');
                if (reduzido()) return;
                let quadro = 0;
                const total = 22;
                const passo = () => {
                    quadro++;
                    visual.textContent = final.split('').map((ch, i) => {
                        if (ch === ' ' || i < (quadro / total) * final.length) return ch;
                        return simbolos[Math.floor(Math.random() * simbolos.length)];
                    }).join('');
                    if (quadro < total) setTimeout(passo, 30);
                    else visual.textContent = final;
                };
                passo();
            }, { threshold: 1 });
            obs.observe(rotulo);
        });
    }

    /* ---------- 4. Números contando ao aparecer ---------- */
    function contadores() {
        const obs = new IntersectionObserver(entradas => {
            entradas.forEach(en => {
                if (!en.isIntersecting) return;
                obs.unobserve(en.target);
                const el = en.target;
                const alvo = parseFloat(el.textContent);
                if (!alvo) return;
                const inicio = performance.now();
                const duracao = 1600;
                const quadro = agora => {
                    const t = Math.min(1, (agora - inicio) / duracao);
                    el.textContent = Math.round(alvo * (1 - Math.pow(1 - t, 3)));
                    if (t < 1) requestAnimationFrame(quadro);
                };
                requestAnimationFrame(quadro);
            });
        }, { threshold: 0.6 });
        // espera os scripts de dados preencherem os valores reais
        requestAnimationFrame(() => document.querySelectorAll('[data-contar]').forEach(n => obs.observe(n)));
    }

    /* ---------- 5. Cards com holofote e inclinação 3D ---------- */
    function cartoesVivos() {
        if (!mouseFino) return;
        let ativo = null;
        const soltar = () => { if (ativo) { ativo.style.transform = ''; ativo = null; } };
        document.addEventListener('pointermove', e => {
            const cartao = e.target.closest('.cartao-vivo');
            if (ativo && ativo !== cartao) soltar();
            if (!cartao) return;
            const r = cartao.getBoundingClientRect();
            const x = e.clientX - r.left, y = e.clientY - r.top;
            cartao.style.setProperty('--mx', `${x}px`);
            cartao.style.setProperty('--my', `${y}px`);
            if (reduzido()) return; // holofote fica, inclinação sai
            ativo = cartao;
            const rx = ((y / r.height) - 0.5) * -7;
            const ry = ((x / r.width) - 0.5) * 7;
            cartao.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-6px)`;
        }, { passive: true });
        document.addEventListener('pointerleave', soltar);
    }

    /* ---------- 6. Foto com inclinação 3D e reflexo ---------- */
    function fotoInclinada() {
        const visual = document.querySelector('.hero-visual');
        if (!visual || !mouseFino) return;
        const moldura = visual.querySelector('.foto-moldura');
        visual.addEventListener('pointermove', e => {
            const r = visual.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
            moldura.style.setProperty('--brilho-x', `${px * 100}%`);
            moldura.style.setProperty('--brilho-y', `${py * 100}%`);
            moldura.style.transform = reduzido() ? '' :
                `perspective(1000px) rotateY(${(px - 0.5) * 16}deg) rotateX(${(0.5 - py) * 16}deg) scale(1.03)`;
        });
        visual.addEventListener('pointerleave', () => { moldura.style.transform = ''; });
    }

    /* ---------- 7. Botões magnéticos ---------- */
    function botoesMagneticos() {
        if (!mouseFino) return;
        document.querySelectorAll('.botao-primario').forEach(botao => {
            botao.addEventListener('pointermove', e => {
                if (reduzido()) return;
                const r = botao.getBoundingClientRect();
                const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
                botao.style.transform = `translate(${x * 0.2}px, ${y * 0.32}px)`;
            });
            botao.addEventListener('pointerleave', () => { botao.style.transform = ''; });
        });
    }

    /* ---------- 8. Onda ao clicar em botões ---------- */
    function ondasDeClique() {
        document.addEventListener('pointerdown', e => {
            const alvo = e.target.closest('.botao, .botao-projeto:not(.privado), .chip');
            if (!alvo) return;
            const r = alvo.getBoundingClientRect();
            const tamanho = Math.max(r.width, r.height);
            const onda = document.createElement('span');
            onda.className = 'onda';
            onda.style.cssText = `width:${tamanho}px;height:${tamanho}px;left:${e.clientX - r.left - tamanho / 2}px;top:${e.clientY - r.top - tamanho / 2}px`;
            alvo.appendChild(onda);
            onda.addEventListener('animationend', () => onda.remove());
        });
    }

    /* ---------- 9. Brilho que acompanha o cursor e aurora ao fundo ---------- */
    function fundoVivo() {
        const aurora = document.createElement('div');
        aurora.className = 'aurora';
        aurora.setAttribute('aria-hidden', 'true');
        aurora.innerHTML = '<i></i><i></i><i></i>';
        document.body.prepend(aurora);

        if (!mouseFino) return;
        const brilho = document.createElement('div');
        brilho.className = 'brilho-cursor';
        brilho.setAttribute('aria-hidden', 'true');
        document.body.appendChild(brilho);
        let x = innerWidth / 2, y = innerHeight / 2, ax = x, ay = y;
        addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; brilho.classList.add('ativo'); }, { passive: true });
        document.addEventListener('pointerleave', () => brilho.classList.remove('ativo'));
        (function seguir() {
            ax += (x - ax) * 0.12; ay += (y - ay) * 0.12;
            brilho.style.transform = `translate(${ax}px, ${ay}px)`;
            requestAnimationFrame(seguir);
        })();
    }

    /* ---------- 10. Parallax do topo ao rolar a página ---------- */
    function parallaxTopo() {
        const texto = document.querySelector('.hero .container > div:first-child');
        const visual = document.querySelector('.hero-visual');
        if (!texto || !visual) return;
        let pendente = false;
        const aplicar = () => {
            pendente = false;
            const y = scrollY;
            if (reduzido() || y > innerHeight * 1.2) {
                texto.style.transform = visual.style.transform = texto.style.opacity = '';
                return;
            }
            texto.style.transform = `translateY(${y * 0.22}px)`;
            texto.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.85)));
            visual.style.transform = `translateY(${y * 0.1}px) rotate(${y * 0.008}deg)`;
        };
        addEventListener('scroll', () => { if (!pendente) { pendente = true; requestAnimationFrame(aplicar); } }, { passive: true });
    }

    document.addEventListener('DOMContentLoaded', () => {
        fundoVivo();
        titulosAnimados();
        rotulosDecodificados();
        constelacao();
        contadores();
        cartoesVivos();
        fotoInclinada();
        botoesMagneticos();
        ondasDeClique();
        parallaxTopo();
    });
})();
