/* Carregador comum dos jogos compilados para WebAssembly.
   Fica num arquivo separado para a política de segurança (CSP) poder bloquear scripts embutidos. */
const canvas = document.getElementById('canvas');
const inicio = document.getElementById('inicio');
const carregando = document.getElementById('carregando');
const progresso = document.getElementById('progresso');
const estado = document.getElementById('estado');
const telaCheia = document.getElementById('tela-cheia');
const jogar = document.getElementById('jogar');

const BYTES_POR_MEGABYTE = 1048576;

/**
 * Formata uma quantidade de bytes em megabytes no padrão pt-BR (`0,0 MB`).
 *
 * @param {number} bytes Quantidade de bytes.
 * @returns {string} Valor formatado em megabytes.
 */
function formatarMegabytes(bytes) {
    const megabytes = Math.max(0, Number(bytes) || 0) / BYTES_POR_MEGABYTE;
    return `${megabytes.toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    })} MB`;
}

function falhar(mensagem) {
    if (carregando) {
        carregando.hidden = false;
        const titulo = carregando.querySelector('h1');
        if (titulo) titulo.textContent = 'Não foi possível abrir o jogo';
    }
    if (estado) estado.textContent = mensagem;
    if (progresso?.parentElement) progresso.parentElement.hidden = true;
}

if (typeof WebAssembly !== 'object') {
    if (inicio) inicio.hidden = true;
    if (jogar) jogar.disabled = true;
    falhar('Este navegador não suporta WebAssembly. Tente uma versão atual do Chrome, Edge ou Firefox.');
}

var Module = {
    canvas,
    print: () => {},
    printErr: () => {},
    setStatus(texto) {
        const m = String(texto || '').match(/\((\d+(?:\.\d+)?)\/(\d+)\)/);
        if (m) {
            const bytes = parseFloat(m[1]);
            const total = parseInt(m[2], 10);
            if (total > 0) {
                const fracao = Math.min(1, Math.max(0, bytes / total));
                const pct = Math.round(fracao * 100);
                if (progresso) progresso.style.width = `${pct}%`;
                if (estado) {
                    estado.textContent = `Baixando ${formatarMegabytes(bytes)} de ${formatarMegabytes(total)} (${pct}%)`;
                }
                return;
            }
        }
        if (texto && estado) {
            estado.textContent = 'Iniciando';
        }
    },
    onRuntimeInitialized() {
        if (carregando) carregando.hidden = true;
        if (telaCheia) telaCheia.hidden = false;
        if (canvas) canvas.focus();
    },
    onAbort() {
        falhar('Ocorreu um erro ao executar o jogo. Recarregue a página para tentar de novo.');
    },
};

// Impede que espaço e setas rolem a página enquanto se joga
window.addEventListener('keydown', e => {
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
});

if (canvas) {
    canvas.addEventListener('click', () => canvas.focus());
    canvas.addEventListener('contextmenu', e => e.preventDefault());
}

if (jogar) {
    jogar.addEventListener('click', () => {
        if (jogar.disabled) return;
        jogar.disabled = true;
        if (inicio) inicio.hidden = true;
        if (carregando) carregando.hidden = false;
        const script = document.createElement('script');
        script.src = 'jogo.js';
        script.onerror = () => falhar('Não foi possível baixar os arquivos do jogo. Verifique a conexão e tente de novo.');
        document.body.appendChild(script);
    });
}

if (telaCheia) {
    telaCheia.addEventListener('click', () => {
        if (canvas) {
            (canvas.requestFullscreen || canvas.webkitRequestFullscreen)?.call(canvas);
            canvas.focus();
        }
    });
}
