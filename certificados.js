/* =========================================================
   Certificados: os PDFs originais ficam só no computador
   (pasta Certificados/, ignorada pelo git). Aqui entram apenas
   as informações e, quando existe, o link de verificação oficial.
   Nunca coloque aqui códigos de autenticidade: com eles, qualquer
   pessoa consegue baixar o certificado completo.

   tipo: 'curso' | 'evento' | 'idioma'
   data: 'AAAA-MM-DD'
   horas: carga horária em horas (opcional)
   verificar: URL pública de verificação (opcional)
   cursos: certificados que fazem parte de uma trilha (horas já somadas na trilha)
   ========================================================= */
const TIPOS_CERTIFICADO = {
    curso: 'Cursos',
    evento: 'Eventos',
    idioma: 'Idiomas'
};

const CERTIFICADOS = [
    {
        titulo: 'B2 First (FCE)',
        emissor: 'Cambridge English',
        tipo: 'idioma',
        data: '2025-06-14',
        detalhe: 'Exame de proficiência em inglês da Universidade de Cambridge, no qual fui aprovado no nível B2 do Quadro Europeu Comum de Referência para Línguas (QECR).',
        destaque: true
    },
    {
        titulo: 'Trilha Linguagem C',
        emissor: 'Alura',
        tipo: 'curso',
        data: '2026-04-20',
        horas: 24,
        detalhe: 'Trilha composta por 3 cursos, que vão de variáveis e controle de fluxo até ponteiros, matrizes, structs e recursividade.',
        verificar: 'https://cursos.alura.com.br/degree/certificate/c51a882b-664c-41a1-8643-6a37f31fbf32',
        destaque: true,
        cursos: [
            { titulo: 'C: conhecendo a Linguagem das Linguagens', data: '2025-09-11', horas: 8, verificar: 'https://cursos.alura.com.br/certificate/30aa2d84-7085-40bb-9582-760b9fc19de1' },
            { titulo: 'C: avançando na linguagem', data: '2025-09-20', horas: 8, verificar: 'https://cursos.alura.com.br/certificate/f26f5ff9-2447-4b70-b8cc-4ff5ef57a0f9' },
            { titulo: 'C: recursos avançados da linguagem', data: '2026-04-20', horas: 8, verificar: 'https://cursos.alura.com.br/certificate/5220fc18-697d-4ab1-bf2c-a743303f0db5' }
        ]
    },
    {
        titulo: 'FORJA Select 25.2',
        emissor: 'FORJA Game Studio',
        tipo: 'evento',
        data: '2025-12-03',
        horas: 10,
        detalhe: 'Processo seletivo da FORJA no qual o jogo CESAR 30 anos, desenvolvido pela minha equipe em Unity, foi escolhido para integrar o portfólio do estúdio.',
        destaque: true
    },
    {
        titulo: 'Festival REC’n’Play 2025',
        emissor: 'Porto Digital · Ampla · SEBRAE',
        tipo: 'evento',
        data: '2025-10-18',
        horas: 28,
        detalhe: 'Maior festival de tecnologia e inovação do Nordeste, realizado de 15 a 18 de outubro no Bairro do Recife.',
        destaque: true
    },
    {
        titulo: 'Python: avance na Orientação a Objetos e consuma API',
        emissor: 'Alura',
        tipo: 'curso',
        data: '2026-11-06',
        horas: 8,
        detalhe: 'Herança, polimorfismo, métodos abstratos, ambientes virtuais, requisições, JSON e FastAPI.',
        verificar: 'https://cursos.alura.com.br/certificate/95c71170-85f8-4332-b906-05ab47be0621'
    },
    {
        titulo: 'Python: aplicando a Orientação a Objetos',
        emissor: 'Alura',
        tipo: 'curso',
        data: '2026-09-20',
        horas: 6,
        detalhe: 'Classes, construtores, properties, métodos de classe e composição.',
        verificar: 'https://cursos.alura.com.br/certificate/8996af32-52be-4b4d-853f-7ae86bbbc1f4'
    },
    {
        titulo: 'Python: crie a sua primeira aplicação',
        emissor: 'Alura',
        tipo: 'curso',
        data: '2026-09-19',
        horas: 8,
        detalhe: 'Strings, módulos e funções, listas, laços, exceções e dicionários.',
        verificar: 'https://cursos.alura.com.br/certificate/e3e19fd3-7145-4b9b-8ec0-e61a6f25617f'
    },
    {
        titulo: 'Pensamento computacional: fundamentos da computação e lógica de programação',
        emissor: 'Alura',
        tipo: 'curso',
        data: '2026-09-14',
        horas: 8,
        detalhe: 'Fundamentos da computação, resolução de problemas, lógica de programação e introdução à IA.',
        verificar: 'https://cursos.alura.com.br/certificate/8630ed8d-6db5-4071-a5d1-4544b3f70ad9'
    },
    {
        titulo: 'Unity: criando um jogo metroidvania 2D',
        emissor: 'Alura',
        tipo: 'curso',
        data: '2025-11-12',
        horas: 12,
        detalhe: 'Desenvolvimento de um jogo de plataforma 2D no estilo metroidvania com Unity e C#.',
        verificar: 'https://cursos.alura.com.br/user/cauahenriqueccpar/course/unity-criando-jogo-metroidvania-2d/certificate'
    },
    {
        titulo: 'Imersão Dev Back-End',
        emissor: 'Alura',
        tipo: 'curso',
        data: '2024-12-08',
        horas: 4,
        detalhe: 'Imersão prática de desenvolvimento back-end.'
    },
    {
        titulo: 'Mostra TechDesign · 6ª edição',
        emissor: 'CESAR School',
        tipo: 'evento',
        data: '2025-12-13',
        horas: 10,
        detalhe: 'Mostra de projetos dos cursos de tecnologia e design da CESAR School.'
    },
    {
        titulo: 'Mostra TechDesign · 5ª edição',
        emissor: 'CESAR School',
        tipo: 'evento',
        data: '2025-05-31',
        horas: 10,
        detalhe: 'Mostra de projetos dos cursos de tecnologia e design da CESAR School.'
    },
    {
        titulo: 'Inteligência Artificial: Transformações do Mercado e o Futuro da Carreira em Tecnologia',
        emissor: 'CESAR School',
        tipo: 'evento',
        data: '2025-09-16',
        horas: 2,
        detalhe: 'Palestra sobre o impacto da IA no mercado e nas carreiras de tecnologia.'
    },
    {
        titulo: 'Pré-Rocket Lab Visagio: Desenvolvimento com GenAI',
        emissor: 'CESAR School · Visagio',
        tipo: 'evento',
        data: '2026-03-19',
        horas: 1.5,
        detalhe: 'Introdução e importância do desenvolvimento com IA generativa, com parte prática.'
    },
    {
        titulo: 'Estágio: Primeiros passos para o sucesso profissional',
        emissor: 'CESAR School · Tempest',
        tipo: 'evento',
        data: '2026-03-03',
        horas: 1.25,
        detalhe: 'Evento de carreiras sobre como se preparar para o primeiro estágio em tecnologia.'
    }
];

/* ---------- Utilitários ---------- */
// Meses abreviados conforme a ABNT (NBR 6023): "maio" não se abrevia
const MESES_CERT = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];

function dataCertificado(aaaammdd) {
    const [ano, mes, dia] = aaaammdd.split('-');
    return `${Number(dia)} ${MESES_CERT[Number(mes) - 1]} ${ano}`;
}

// Unidades de tempo no padrão do SI: "8 h", "1 h 30 min"
function formatarHoras(h) {
    const inteiras = Math.floor(h);
    const minutos = Math.round((h - inteiras) * 60);
    return minutos ? `${inteiras} h ${minutos} min` : `${inteiras} h`;
}

// Escapa texto antes de ir para o HTML, inclusive aspas (para valer dentro de atributos)
function textoSeguro(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

// Links de verificação precisam ser https; qualquer outro esquema vira "#"
function linkCert(url) {
    try { if (new URL(url).protocol === 'https:') return textoSeguro(url); } catch { /* endereço inválido */ }
    return '#';
}

function iconeCert(id, classe = 'icone') {
    return `<svg class="${classe}" aria-hidden="true"><use href="#${id}"></use></svg>`;
}

function siglaEmissor(emissor) {
    const nome = emissor.split('·')[0].trim();
    const palavras = nome.split(/\s+/).filter(p => /^[A-Za-zÀ-ú]/.test(p));
    return (palavras.length > 1 ? palavras[0][0] + palavras[1][0] : nome.slice(0, 2)).toUpperCase();
}

const totalCertificados = () => CERTIFICADOS.reduce((soma, c) => soma + 1 + (c.cursos ? c.cursos.length : 0), 0);
const totalHoras = () => CERTIFICADOS.reduce((soma, c) => soma + (c.horas || 0), 0);
const totalEmissores = () => new Set(CERTIFICADOS.map(c => c.emissor.split('·')[0].trim())).size;
const porDataCert = (a, b) => b.data.localeCompare(a.data);

function criarCertificado(c, nivelTitulo = 'h3', indice = 0) {
    const externo = `${iconeCert('i-externo', 'icone externo')}<span class="sr-only"> (abre em nova aba)</span>`;

    let verificacao;
    if (c.verificar) {
        verificacao = `<a class="botao-projeto" href="${linkCert(c.verificar)}" target="_blank" rel="noopener noreferrer">${iconeCert('i-selo')}Verificar${externo}</a>`;
    } else {
        verificacao = `<span class="cert-sob-pedido">${iconeCert('i-cadeado')}Disponível sob solicitação</span>`;
    }

    const trilha = c.cursos ? `
        <details class="cert-trilha">
            <summary>Ver os ${c.cursos.length} cursos da trilha</summary>
            <ul>${c.cursos.map(cur => `
                <li>
                    <a href="${linkCert(cur.verificar)}" target="_blank" rel="noopener noreferrer">${textoSeguro(cur.titulo)}<span class="sr-only"> (abre em nova aba)</span></a>
                    <span>${formatarHoras(cur.horas)} · ${dataCertificado(cur.data)}</span>
                </li>`).join('')}
            </ul>
        </details>` : '';

    return `
        <li class="entrada" style="--i:${indice}">
            <article class="projeto certificado cartao-vivo" data-tipo="${c.tipo}">
                <div class="cert-topo">
                    <span class="cert-sigla" aria-hidden="true">${siglaEmissor(c.emissor)}</span>
                    <div>
                        <span class="projeto-categoria">${TIPOS_CERTIFICADO[c.tipo]}</span>
                        <p class="cert-emissor">${textoSeguro(c.emissor)}</p>
                    </div>
                </div>
                <${nivelTitulo}>${textoSeguro(c.titulo)}</${nivelTitulo}>
                <p class="projeto-descricao">${textoSeguro(c.detalhe)}</p>
                ${trilha}
                <div class="cert-meta">
                    <span>${iconeCert('i-calendario')}${dataCertificado(c.data)}</span>
                    ${c.horas ? `<span>${iconeCert('i-relogio')}${formatarHoras(c.horas)}</span>` : ''}
                </div>
                <div class="projeto-rodape">${verificacao}</div>
            </article>
        </li>`;
}

function preencherNumerosCertificados() {
    const valores = {
        certificados: totalCertificados(),
        horas: Math.floor(totalHoras()),
        emissores: totalEmissores()
    };
    document.querySelectorAll('[data-numero]').forEach(el => {
        if (el.dataset.numero in valores) el.textContent = valores[el.dataset.numero];
    });
}

/* ---------- Página inicial: certificados em destaque ---------- */
function iniciarCertificadosInicio() {
    const alvo = document.getElementById('certificados-destaque');
    if (!alvo) return;
    alvo.innerHTML = CERTIFICADOS.filter(c => c.destaque).map((c, i) => criarCertificado(c, 'h3', i)).join('');
}

/* ---------- Página de certificados: filtro por tipo ---------- */
function iniciarPaginaCertificados() {
    const lista = document.getElementById('lista-certificados');
    if (!lista) return;

    const grupo = document.getElementById('filtro-tipo');
    const status = document.getElementById('status-certificados');

    const contar = tipo => CERTIFICADOS.filter(c => tipo === 'todos' || c.tipo === tipo).length;
    grupo.innerHTML = ['todos', ...Object.keys(TIPOS_CERTIFICADO)].map(tipo =>
        `<button type="button" class="chip" data-valor="${tipo}" aria-pressed="false">${tipo === 'todos' ? 'Todos' : TIPOS_CERTIFICADO[tipo]} <span class="contador">${contar(tipo)}</span></button>`
    ).join('');

    const pedido = new URLSearchParams(location.search).get('tipo');
    let tipoAtual = TIPOS_CERTIFICADO[pedido] ? pedido : 'todos';

    function renderizar() {
        const resultado = CERTIFICADOS.filter(c => tipoAtual === 'todos' || c.tipo === tipoAtual).sort(porDataCert);
        lista.innerHTML = resultado.map((c, i) => criarCertificado(c, 'h2', i)).join('');
        grupo.querySelectorAll('.chip').forEach(ch => ch.setAttribute('aria-pressed', String(ch.dataset.valor === tipoAtual)));
        status.innerHTML = tipoAtual === 'todos'
            ? `Mostrando todos os <strong>${resultado.length}</strong> registros, do mais recente ao mais antigo`
            : `Mostrando <strong>${resultado.length}</strong> de ${CERTIFICADOS.length} registros em ${TIPOS_CERTIFICADO[tipoAtual].toLowerCase()}`;
        history.replaceState(null, '', tipoAtual === 'todos' ? location.pathname : `?tipo=${tipoAtual}`);
    }

    grupo.addEventListener('click', e => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        tipoAtual = chip.dataset.valor;
        renderizar();
    });

    renderizar();
}

document.addEventListener('DOMContentLoaded', () => {
    preencherNumerosCertificados();
    iniciarCertificadosInicio();
    iniciarPaginaCertificados();
});
