/* Carregador comum dos jogos compilados para WebAssembly.
   Fica num arquivo separado para a política de segurança (CSP) poder bloquear scripts embutidos. */
const canvas = document.getElementById('canvas');
const inicio = document.getElementById('inicio');
const carregando = document.getElementById('carregando');
const progresso = document.getElementById('progresso');
const estado = document.getElementById('estado');
const telaCheia = document.getElementById('tela-cheia');

function falhar(mensagem) {
    carregando.hidden = false;
    carregando.querySelector('h1').textContent = 'Não foi possível abrir o jogo';
    estado.textContent = mensagem;
    progresso.parentElement.hidden = true;
}

if (typeof WebAssembly !== 'object') {
    inicio.hidden = true;
    falhar('Este navegador não suporta WebAssembly. Tente uma versão atual do Chrome, Edge ou Firefox.');
}

var Module = {
    canvas,
    print: () => {},
    printErr: () => {},
    setStatus(texto) {
        const m = texto.match(/\((\d+(?:\.\d+)?)\/(\d+)\)/);
        if (m) {
            const fracao = parseFloat(m[1]) / parseInt(m[2], 10);
            progresso.style.width = `${Math.round(fracao * 100)}%`;
            estado.textContent = `Baixando: ${Math.round(fracao * 100)}%`;
        } else if (texto) {
            estado.textContent = 'Iniciando';
        }
    },
    onRuntimeInitialized() {
        carregando.hidden = true;
        telaCheia.hidden = false;
        canvas.focus();
    },
    onAbort() { falhar('Ocorreu um erro ao executar o jogo. Recarregue a página para tentar de novo.'); }
};

// Impede que espaço e setas rolem a página enquanto se joga
window.addEventListener('keydown', e => {
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
});
canvas.addEventListener('click', () => canvas.focus());
canvas.addEventListener('contextmenu', e => e.preventDefault());

document.getElementById('jogar').addEventListener('click', () => {
    inicio.hidden = true;
    carregando.hidden = false;
    const script = document.createElement('script');
    script.src = 'jogo.js';
    script.onerror = () => falhar('Não foi possível baixar os arquivos do jogo. Verifique a conexão e tente de novo.');
    document.body.appendChild(script);
});

telaCheia.addEventListener('click', () => {
    (canvas.requestFullscreen || canvas.webkitRequestFullscreen)?.call(canvas);
    canvas.focus();
});
