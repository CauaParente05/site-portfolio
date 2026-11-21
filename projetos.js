/* =========================================================
   Lista de projetos: para adicionar um novo, basta incluir
   um objeto aqui. O site calcula filtros e números sozinho.
   Para repositório privado, use privado: true no lugar de repo.

   papel: 'autor' (repositório meu) | 'colaborador' (repositório de outra pessoa)
   categoria: 'web' | 'sistemas' | 'jogos' | 'python'
   data: 'AAAA-MM' (última atividade, usada para ordenar)
   ========================================================= */
const CATEGORIAS = {
    web: 'Web e full-stack',
    sistemas: 'Sistemas em C',
    jogos: 'Jogos e hardware',
    python: 'Python e back-end'
};

const PROJETOS = [
    {
        titulo: 'HEALTH-SEC · Sala de Vacina',
        descricao: 'Sistema de gestão da sala de vacina de uma UBS, integrado a um banco MySQL. Reúne CRUDs, funções, procedures, triggers, views e um dashboard estatístico com 8 indicadores e gráficos em SVG desenhados à mão.',
        contexto: 'Projeto acadêmico em equipe · Banco de Dados',
        categoria: 'web',
        papel: 'autor',
        tags: ['Java', 'MySQL', 'JavaScript', 'SQL'],
        repo: 'https://github.com/CauaParente05/HEALTH-SEC',
        data: '2026-11',
        destaque: true
    },
    {
        titulo: 'SENSE · SEBRAE-PE',
        descricao: 'MVP de inteligência de dados que calcula o Customer Health Score de forma preditiva, identifica risco de churn e prioriza o atendimento da equipe de CX em um dashboard reativo.',
        contexto: 'Projeto em equipe para o SEBRAE-PE',
        categoria: 'web',
        papel: 'colaborador',
        tags: ['React', 'TypeScript', 'FastAPI', 'PostgreSQL', 'Docker'],
        repo: 'https://github.com/begnp/SebraeSense',
        data: '2026-06',
        destaque: true
    },
    {
        titulo: 'JC REC.O · Jornal do Commercio',
        descricao: 'Sistema de recomendação de notícias criado para o Jornal do Commercio. O objetivo é encurtar o caminho do leitor até o conteúdo que procura e tornar o layout mais convidativo.',
        contexto: 'Projeto em equipe · CESAR School, Projetos 2',
        categoria: 'web',
        papel: 'colaborador',
        tags: ['Python', 'Django', 'JavaScript', 'Azure'],
        repo: 'https://github.com/EduardaSouzaOL/Projetos2_JC_REC.O',
        demo: 'https://projetos2-jc-rec-o.onrender.com/',
        data: '2026-05'
    },
    {
        titulo: 'SushiEmCasa',
        descricao: 'Aplicação web de delivery de sushi desenvolvida para uma cliente real, com cardápio, agenda de disponibilidade, acompanhamento de pedidos e um painel para a administradora.',
        contexto: 'Projeto em equipe para cliente real',
        categoria: 'web',
        papel: 'colaborador',
        tags: ['Python', 'Django', 'PostgreSQL', 'Azure'],
        repo: 'https://github.com/jarthur-duarte/SushiEmCasa',
        demo: 'https://sushiemcasa-atgpdfcggsdccvbs.brazilsouth-01.azurewebsites.net/',
        data: '2026-10'
    },
    {
        titulo: 'Revitaliza Recife',
        descricao: 'Jogo de tabuleiro digital no estilo Monopoly, ambientado na revitalização do Recife Antigo e do Porto Digital. O tabuleiro é uma lista duplamente encadeada circular, as cartas ficam em uma tabela hash e o ranking final é ordenado com Insertion Sort.',
        contexto: 'Projeto em equipe · CESAR School, Algoritmos e Estruturas de Dados',
        categoria: 'jogos',
        papel: 'colaborador',
        tags: ['C', 'Raylib', 'Estruturas de dados', 'cJSON'],
        repo: 'https://github.com/queirozarthur/Revitaliza-Recife',
        data: '2026-05',
        destaque: true
    },
    {
        titulo: 'CESAR 30 anos',
        descricao: 'Jogo desenvolvido em Unity com C# em conjunto com a FORJA Game Studio e escolhido no FORJA Select 25.2 para integrar o portfólio do estúdio. Como o repositório pertence à organização e é privado, o código não está disponível publicamente.',
        contexto: 'Projeto em equipe com a FORJA Game Studio',
        categoria: 'jogos',
        papel: 'colaborador',
        privado: true,
        tags: ['Unity', 'C#', 'Game dev'],
        data: '2025-12',
        destaque: true
    },
    {
        titulo: 'Metroid Leveling',
        descricao: 'Demo de um jogo de plataforma inspirado em Hollow Knight, com a estética de Solo Leveling. O jogador controla Helena, que investiga os portais responsáveis por trazer monstros ao mundo.',
        contexto: 'Projeto acadêmico em equipe',
        categoria: 'jogos',
        papel: 'colaborador',
        tags: ['C', 'Raylib', 'Makefile'],
        repo: 'https://github.com/begnp/jogo_pif',
        data: '2025-11'
    },
    {
        titulo: 'Brasilino',
        descricao: 'Biblioteca que permite programar Arduino com comandos em português. Contribuí com o tipo "frase" (String) e com funções avançadas de Serial, e o pull request foi aceito no repositório oficial.',
        contexto: 'Contribuição open source · PR #112 aceito',
        categoria: 'jogos',
        papel: 'colaborador',
        opensource: true,
        tags: ['C++', 'Arduino', 'Open source'],
        repo: 'https://github.com/OtacilioN/Brasilino/pull/112',
        repoTexto: 'Ver PR',
        demo: 'https://otacilion.github.io/Brasilino/',
        data: '2025-10'
    },
    {
        titulo: 'Caça as Estrelas',
        descricao: 'Jogo figital pensado para incluir pessoas com deficiência motora. O controle é feito pelo sopro, um recurso comum em fisioterapia, captado por sensores de pressão e exibido em uma tela LCD.',
        contexto: 'CESAR School · Projetos 1',
        categoria: 'jogos',
        papel: 'autor',
        tags: ['C++', 'Arduino', 'Acessibilidade'],
        repo: 'https://github.com/CauaParente05/projetos-1',
        demo: 'https://sites.google.com/cesar.school/g8-cacaestrelas/início?authuser=2',
        demoTexto: 'Site do projeto',
        data: '2025-06'
    },
    {
        titulo: 'Algoritmo do Banqueiro',
        descricao: 'Implementação do Algoritmo do Banqueiro para prevenção de deadlocks, com entrada por arquivos e log de cada requisição, liberação e estado do sistema.',
        contexto: 'CESAR School · Sistemas Operacionais',
        categoria: 'sistemas',
        papel: 'autor',
        tags: ['C', 'Deadlock', 'SO'],
        repo: 'https://github.com/CauaParente05/Algoritmo-do-banqueiro-deadlock-em-C-sistemas-operacionais',
        data: '2026-10'
    },
    {
        titulo: 'Sincronização no Metrô',
        descricao: 'Simulação do embarque em um metrô, sincronizada com threads POSIX e variáveis de condição para evitar condições de corrida.',
        contexto: 'CESAR School · Sistemas Operacionais',
        categoria: 'sistemas',
        papel: 'autor',
        tags: ['C', 'pthreads', 'Concorrência'],
        repo: 'https://github.com/CauaParente05/Sincronizacao-em-c-sistemas-operacionais',
        data: '2026-10'
    },
    {
        titulo: 'Escalonador de CPU',
        descricao: 'Simulador de escalonamento para sistemas de tempo real com os algoritmos Rate Monotonic e Earliest Deadline First. Ao final, gera um log com a execução, os deadlines perdidos e os processos encerrados.',
        contexto: 'CESAR School · Infraestrutura de Software',
        categoria: 'sistemas',
        papel: 'autor',
        tags: ['C', 'RM', 'EDF'],
        repo: 'https://github.com/CauaParente05/Projeto-Escalonador-de-CPU-Sistemas-Operacionais',
        data: '2026-04'
    },
    {
        titulo: 'Produto Tensorial Paralelo',
        descricao: 'Cálculo do produto de Kronecker de N matrizes com quatro abordagens (serial, OpenMP e duas estratégias com Pthreads), para comparar o desempenho de cada uma.',
        contexto: 'CESAR School · Infraestrutura de Software',
        categoria: 'sistemas',
        papel: 'autor',
        tags: ['C', 'OpenMP', 'pthreads'],
        repo: 'https://github.com/CauaParente05/Projeto-Produto-Tensorial-Sistemas-Operacionais',
        data: '2026-04'
    },
    {
        titulo: 'Shell em C',
        descricao: 'Interpretador de linha de comando que executa processos em modo sequencial ou paralelo, com background, pipes e redirecionamento de entrada e saída.',
        contexto: 'CESAR School · Infraestrutura de Software',
        categoria: 'sistemas',
        papel: 'autor',
        tags: ['C', 'POSIX', 'fork/exec'],
        repo: 'https://github.com/CauaParente05/Projeto-Shell-Sistemas-Operacionais-',
        data: '2026-04'
    },
    {
        titulo: 'Prática FastAPI',
        descricao: 'Estudos de FastAPI para entender como funcionam os endpoints, os métodos HTTP e a persistência de dados em arquivos JSON.',
        contexto: 'Estudo pessoal',
        categoria: 'python',
        papel: 'autor',
        tags: ['Python', 'FastAPI', 'REST'],
        repo: 'https://github.com/CauaParente05/Pratica-FastAPI',
        data: '2026-11'
    },
    {
        titulo: 'Click Delivery (OO)',
        descricao: 'Versão orientada a objetos do Click Delivery, na qual o app de restaurantes foi reorganizado em classes e modelos.',
        contexto: 'Estudo pessoal',
        categoria: 'python',
        papel: 'autor',
        tags: ['Python', 'POO'],
        repo: 'https://github.com/CauaParente05/Click-Delivery-OO',
        data: '2026-10'
    },
    {
        titulo: 'Click Delivery',
        descricao: 'Aplicação de linha de comando para gerenciar os restaurantes de uma plataforma de delivery, permitindo cadastrar, listar e ativar ou desativar cada um deles.',
        contexto: 'Estudo pessoal',
        categoria: 'python',
        papel: 'autor',
        tags: ['Python', 'CLI'],
        repo: 'https://github.com/CauaParente05/Click-Delivery',
        data: '2026-09'
    },
    {
        titulo: 'Pet Care',
        descricao: 'Sistema de gerenciamento de pets com cadastro, histórico de vacinas, consultas e medicamentos, além de recomendações por espécie, idade e porte.',
        contexto: 'CESAR School · Fundamentos da Programação',
        categoria: 'python',
        papel: 'autor',
        tags: ['Python', 'CRUD'],
        repo: 'https://github.com/CauaParente05/Crud-Pet-Care',
        data: '2025-12'
    },
    {
        titulo: 'Meu progresso com Python',
        descricao: 'Exercícios que resolvi enquanto aprendia Python.',
        contexto: 'Estudo pessoal',
        categoria: 'python',
        papel: 'autor',
        tags: ['Python', 'Exercícios'],
        repo: 'https://github.com/CauaParente05/Meu-progresso-praticando-python',
        data: '2024-11'
    },
    {
        titulo: 'Site Portfólio',
        descricao: 'O próprio site que você está vendo, feito com HTML, CSS e JavaScript puros. Tem tema claro e escuro, leitura em voz alta, filtros de projetos e animações.',
        contexto: 'CESAR School · Introdução à Computação',
        categoria: 'web',
        papel: 'autor',
        tags: ['HTML', 'CSS', 'JavaScript'],
        repo: 'https://github.com/CauaParente05/site-portfolio',
        demo: 'https://site-portfolio-pied-iota.vercel.app',
        data: '2026-11'
    },
    {
        titulo: 'Jogo do Número Secreto',
        descricao: 'Jogo web em que o jogador tenta adivinhar um número entre 1 e 50. Meu primeiro contato com lógica em JavaScript, Git e GitHub.',
        contexto: 'Curso Alura',
        categoria: 'web',
        papel: 'autor',
        tags: ['HTML', 'CSS', 'JavaScript'],
        repo: 'https://github.com/CauaParente05/jogo-do-numero-secreto',
        demo: 'https://jogo-pearl-chi.vercel.app',
        demoTexto: 'Jogar',
        data: '2024-11'
    }
];

// Meses abreviados conforme a ABNT (NBR 6023): "maio" não se abrevia
const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];

function formatarData(aaaamm) {
    const [ano, mes] = aaaamm.split('-');
    return `${MESES[Number(mes) - 1]} ${ano}`;
}

function escapar(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}

function icone(id, classe = 'icone') {
    return `<svg class="${classe}" aria-hidden="true"><use href="#${id}"></use></svg>`;
}

function criarCard(p, nivelTitulo = 'h3', indice = 0) {
    const selo = p.opensource
        ? `<span class="selo selo-opensource">${icone('i-merge')}Open source</span>`
        : p.papel === 'colaborador'
            ? `<span class="selo selo-colaborador">${icone('i-pessoas')}Colaborador</span>`
            : `<span class="selo">${icone('i-usuario')}Autor</span>`;

    const externo = `${icone('i-externo', 'icone externo')}<span class="sr-only"> (abre em nova aba)</span>`;
    const links = [p.privado
        ? `<span class="botao-projeto privado" title="Repositório privado da organização">${icone('i-cadeado')}Código privado</span>`
        : `<a class="botao-projeto secundario" href="${p.repo}" target="_blank" rel="noopener noreferrer">${icone('i-github', 'icone icone-cheio')}${p.repoTexto || 'Código'}${externo}</a>`
    ];
    if (p.demo) {
        links.unshift(`<a class="botao-projeto" href="${p.demo}" target="_blank" rel="noopener noreferrer">${icone('i-play')}${p.demoTexto || 'Ver online'}${externo}</a>`);
    }

    return `
        <li class="entrada" style="--i:${indice}">
            <article class="projeto cartao-vivo" aria-labelledby="proj-${slug(p.titulo)}">
                <div class="projeto-topo">
                    <span class="projeto-categoria">${CATEGORIAS[p.categoria]}</span>
                    ${selo}
                </div>
                <${nivelTitulo} id="proj-${slug(p.titulo)}">${escapar(p.titulo)}</${nivelTitulo}>
                <p class="projeto-contexto">${escapar(p.contexto)}</p>
                <p class="projeto-descricao">${escapar(p.descricao)}</p>
                <ul class="tags" aria-label="Tecnologias">${p.tags.map(t => `<li>${escapar(t)}</li>`).join('')}</ul>
                <div class="projeto-rodape">
                    <div class="projeto-links">${links.join('')}</div>
                    <span class="projeto-data" title="Última atividade">${formatarData(p.data)}</span>
                </div>
            </article>
        </li>`;
}

function slug(texto) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function normalizar(texto) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

const porData = (a, b) => b.data.localeCompare(a.data) || a.titulo.localeCompare(b.titulo, 'pt-BR');

/* ---------- Página inicial: destaques e números ---------- */
function iniciarInicio() {
    const destaques = document.getElementById('destaques');
    if (destaques) {
        destaques.innerHTML = PROJETOS.filter(p => p.destaque).sort(porData).map((p, i) => criarCard(p, 'h3', i)).join('');
    }

    const linguagens = new Set(['Python', 'Java', 'C', 'C++', 'JavaScript', 'TypeScript', 'SQL']);
    const usadas = new Set(PROJETOS.flatMap(p => p.tags).filter(t => linguagens.has(t)));
    const valores = {
        total: PROJETOS.length,
        equipe: PROJETOS.filter(p => p.papel === 'colaborador').length,
        linguagens: usadas.size,
        sistemas: PROJETOS.filter(p => p.categoria === 'sistemas').length
    };
    document.querySelectorAll('[data-numero]').forEach(el => {
        if (el.dataset.numero in valores) el.textContent = valores[el.dataset.numero];
    });
    document.querySelectorAll('[data-total-projetos]').forEach(el => {
        el.textContent = PROJETOS.length;
    });
}

/* ---------- Página de projetos: busca, filtros e ordenação ---------- */
function iniciarPortfolio() {
    const lista = document.getElementById('lista-projetos');
    if (!lista) return;

    const busca = document.getElementById('busca');
    const ordem = document.getElementById('ordem');
    const status = document.getElementById('status-resultado');
    const limpar = document.getElementById('limpar-filtros');
    const vazio = document.getElementById('vazio');
    const grupoCategoria = document.getElementById('filtro-categoria');
    const grupoPapel = document.getElementById('filtro-papel');

    // Monta os chips de categoria com contadores
    const contar = cat => PROJETOS.filter(p => cat === 'todas' || p.categoria === cat).length;
    grupoCategoria.insertAdjacentHTML('beforeend', ['todas', ...Object.keys(CATEGORIAS)].map(cat =>
        `<button type="button" class="chip" data-valor="${cat}" aria-pressed="false">${cat === 'todas' ? 'Todas' : CATEGORIAS[cat]} <span class="contador">${contar(cat)}</span></button>`
    ).join(''));

    const params = new URLSearchParams(location.search);
    const estado = {
        q: params.get('q') || '',
        categoria: CATEGORIAS[params.get('categoria')] ? params.get('categoria') : 'todas',
        papel: ['autor', 'colaborador'].includes(params.get('papel')) ? params.get('papel') : 'todos',
        ordem: params.get('ordem') === 'az' ? 'az' : 'recentes'
    };

    busca.value = estado.q;
    ordem.value = estado.ordem;

    function marcarChips(grupo, valor) {
        grupo.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.valor === valor)));
    }

    function atualizarURL() {
        const p = new URLSearchParams();
        if (estado.q) p.set('q', estado.q);
        if (estado.categoria !== 'todas') p.set('categoria', estado.categoria);
        if (estado.papel !== 'todos') p.set('papel', estado.papel);
        if (estado.ordem !== 'recentes') p.set('ordem', estado.ordem);
        const qs = p.toString();
        history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    }

    function renderizar() {
        const termo = normalizar(estado.q.trim());
        let resultado = PROJETOS.filter(p => {
            if (estado.categoria !== 'todas' && p.categoria !== estado.categoria) return false;
            if (estado.papel !== 'todos' && p.papel !== estado.papel) return false;
            if (!termo) return true;
            const alvo = normalizar([p.titulo, p.descricao, p.contexto, ...p.tags].join(' '));
            return termo.split(/\s+/).every(t => alvo.includes(t));
        });
        resultado = resultado.sort(estado.ordem === 'az' ? (a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR') : porData);

        lista.innerHTML = resultado.map((p, i) => criarCard(p, 'h2', i)).join('');
        vazio.hidden = resultado.length > 0;

        const filtrado = estado.q || estado.categoria !== 'todas' || estado.papel !== 'todos';
        limpar.hidden = !filtrado;
        status.innerHTML = filtrado
            ? `Mostrando <strong>${resultado.length}</strong> de ${PROJETOS.length} projetos`
            : `Mostrando todos os <strong>${PROJETOS.length}</strong> projetos`;

        marcarChips(grupoCategoria, estado.categoria);
        marcarChips(grupoPapel, estado.papel);
        atualizarURL();
    }

    grupoCategoria.addEventListener('click', e => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        estado.categoria = chip.dataset.valor;
        renderizar();
    });

    grupoPapel.addEventListener('click', e => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        estado.papel = chip.dataset.valor;
        renderizar();
    });

    let espera;
    busca.addEventListener('input', () => {
        clearTimeout(espera);
        espera = setTimeout(() => { estado.q = busca.value; renderizar(); }, 150);
    });
    busca.addEventListener('keydown', e => {
        if (e.key === 'Escape' && busca.value) { e.stopPropagation(); busca.value = ''; estado.q = ''; renderizar(); }
    });

    ordem.addEventListener('change', () => { estado.ordem = ordem.value; renderizar(); });

    function limparTudo() {
        estado.q = ''; estado.categoria = 'todas'; estado.papel = 'todos';
        busca.value = '';
        renderizar();
        busca.focus();
    }
    limpar.addEventListener('click', limparTudo);
    document.getElementById('limpar-vazio').addEventListener('click', limparTudo);

    renderizar();
}

document.addEventListener('DOMContentLoaded', () => {
    iniciarInicio();
    iniciarPortfolio();
});
