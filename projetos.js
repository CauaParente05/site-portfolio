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
        demos: [{"tipo": "video", "rotulo": "Assistir", "src": "midia/health-sec.mp4", "capa": "midia/health-sec.webp", "legenda": "Execução local com o banco MySQL e os dados de teste do próprio projeto: dashboard estatístico, estoque por lote e as funções da Etapa 05 rodando no banco."}],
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
        demos: [{"tipo": "video", "rotulo": "Assistir", "src": "midia/sense.mp4", "capa": "midia/sense.webp", "legenda": "Execução local com Docker e os clientes fictícios que a própria API cria: login, dashboard de saúde dos clientes, fila priorizada, alertas e o Mini Sebrae."}],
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
        demos: [{"tipo": "video", "rotulo": "Assistir", "src": "midia/jc-reco.mp4", "capa": "midia/jc-reco.webp", "legenda": "Gravação de uma execução local do projeto, com conteúdo de exemplo cadastrado para a demonstração."}],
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
        demos: [{"tipo": "video", "rotulo": "Assistir", "src": "midia/sushiemcasa.mp4", "capa": "midia/sushiemcasa.webp", "legenda": "Gravação de uma execução local do projeto, com conteúdo de exemplo cadastrado para a demonstração."}],
        descricao: 'Aplicação web de delivery de sushi desenvolvida para uma cliente real, com cardápio, agenda de disponibilidade, acompanhamento de pedidos e um painel para a administradora.',
        contexto: 'Projeto em equipe para cliente real',
        categoria: 'web',
        papel: 'colaborador',
        tags: ['Python', 'Django', 'PostgreSQL', 'Azure'],
        repo: 'https://github.com/jarthur-duarte/SushiEmCasa',
        data: '2026-10'
    },
    {
        titulo: 'Revitaliza Recife',
        demos: [{"tipo": "jogo", "rotulo": "Jogar", "src": "jogos/revitaliza/", "capa": "midia/revitaliza.webp", "proporcao": "1280 / 720", "legenda": "O código original em C foi compilado para WebAssembly. Use o mouse nos menus e Espaço para rolar o dado."}, {"tipo": "imagem", "rotulo": "Avatares", "src": "midia/revitaliza-avatares.webp", "legenda": "Escolha de avatar: Frevo, Manguebeat, Monumento ou Tecnologia."}],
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
        demos: [{"tipo": "jogo", "rotulo": "Jogar", "src": "jogos/metroid/", "capa": "midia/metroid.webp", "proporcao": "1000 / 600", "legenda": "O código original em C foi compilado para WebAssembly. Controles: A e D andam, W pula, Espaço ataca."}, {"tipo": "imagem", "rotulo": "Introdução", "src": "midia/metroid-intro.webp", "legenda": "Abertura do jogo, que conta a origem dos portais."}],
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
        demos: [{"tipo": "video", "rotulo": "Ver o PR", "src": "midia/brasilino-pr.mp4", "capa": "midia/brasilino-pr.webp", "legenda": "Alterações do pull request #112, aceito no repositório oficial."}],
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
        demos: [{"tipo": "video", "rotulo": "Assistir", "src": "midia/caca-estrelas.mp4", "capa": "midia/caca-estrelas.webp", "legenda": "Site do projeto, com a proposta do jogo e a foto do protótipo físico."}],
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
        demos: [{"tipo": "terminal", "rotulo": "Ver executando", "sessao": "banqueiro", "previa": ["$ ./banker 10 5 7", "Processamento concluido! Cheque o result.txt.", "$ cat result.txt", "Allocate to customer 0 the resources 0 1 0", "Allocate to customer 1 the resources 2 0 0"], "legenda": "Execução real com 5 clientes e 3 tipos de recurso, incluindo uma requisição negada por estado inseguro."}],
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
        demos: [{"tipo": "terminal", "rotulo": "Ver executando", "sessao": "sincronizacao", "previa": ["$ ./sync_car", "Cenario 1: passageiros chegam antes do vagao", "  [OK] ninguem embarca antes de o vagao chegar", "  [OK] vagao so retorna depois de todos sentados"], "legenda": "Execução real dos cenários de teste de sincronização."}],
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
        demos: [{"tipo": "terminal", "rotulo": "Ver executando", "sessao": "escalonador", "previa": ["$ ./rate input.txt", "$ head -n 24 rate_*.out", "EXECUTION BY RATE", "[T1] for 25 units - F", "[T2] for 25 units - H"], "legenda": "Execução real dos simuladores Rate Monotonic e EDF com o mesmo conjunto de tarefas."}],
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
        demos: [{"tipo": "terminal", "rotulo": "Ver executando", "sessao": "tensorial", "previa": ["$ ./tensor g1.txt g2.txt", "[Serial] Tempo de execução: 0.020595 segundos", "[OpenMP] Tempo de execução: 0.008881 segundos", "[PThreads V2] Tempo de execução: 0.005191 segundos"], "legenda": "Execução real: primeiro com matrizes 2x2, depois com matrizes 40x40, em que o paralelismo compensa."}],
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
        demos: [{"tipo": "terminal", "rotulo": "Ver executando", "sessao": "shell", "previa": ["$ ./shell", "meuShell seq> ls source | sort -r", "shell.h", "shell.c", "main.c"], "legenda": "Execução real: compilação, comandos em sequência e em paralelo, pipe e redirecionamento."}],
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
        demos: [{"tipo": "terminal", "rotulo": "Requisições", "sessao": "fastapi", "previa": ["$ curl -s localhost:8765/api/hello", "{\"Hello\":\"World\"}", "$ curl -s localhost:8765/api/restaurantes/nomes", "Restaurantes:", "Pizza Hut"], "legenda": "Execução real: a API rodando localmente e respondendo a requisições."}, {"tipo": "imagem", "rotulo": "Documentação", "src": "midia/fastapi-docs.webp", "legenda": "Documentação interativa gerada automaticamente pelo FastAPI em /docs."}],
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
        demos: [{"tipo": "terminal", "rotulo": "Ver executando", "sessao": "clickdelivery", "largo": true, "previa": ["$ python3 app.py", "1 - Cadastrar Restaurante", "2 - Listar Restaurantes", "3 - Alterar Estado do Restaurante", "4 - Sair"], "legenda": "Execução real: cadastro de um restaurante, troca do estado para ativado e listagem final."}],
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
        demos: [{"tipo": "terminal", "rotulo": "Ver executando", "sessao": "petcare", "previa": ["$ python3 main.py", "MENU PRINCIPAL COM O PET", "1. Adicionar PETS (Cachorro/Gato/Ave)", "2. Visualizar Pet (Cachorro/Gato/Ave)", "6. Menu de Cuidados com Pet"], "legenda": "Execução real: cadastro de um pet e consulta dos cuidados recomendados."}],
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
        demos: [{"tipo": "site", "rotulo": "Jogar", "src": "https://jogo-pearl-chi.vercel.app", "capa": "midia/numero-secreto.webp", "proporcao": "16 / 9", "legenda": "Versão publicada na Vercel, carregada aqui dentro."}],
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

// Escapa texto antes de ir para o HTML, inclusive aspas (para valer dentro de atributos)
function escapar(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

// Só aceita links https ou caminhos do próprio site; javascript:, data: e afins viram "#"
function linkSeguro(url) {
    try {
        // new URL interpreta o endereço como o navegador (ignora espaços e tabulações escondidos)
        const destino = new URL(url, location.href);
        if (destino.protocol === 'https:' || destino.origin === location.origin) return escapar(url);
    } catch { /* endereço inválido */ }
    return '#';
}

function icone(id, classe = 'icone') {
    return `<svg class="${classe}" aria-hidden="true"><use href="#${id}"></use></svg>`;
}

const ICONE_DEMO = { jogo: 'i-controle', site: 'i-controle', video: 'i-play', terminal: 'i-terminal', imagem: 'i-imagem' };
const SELO_DEMO = { jogo: 'Jogável no navegador', site: 'Jogável no navegador', video: 'Vídeo', terminal: 'Execução real', imagem: 'Imagem' };

// Capa clicável no topo do card: imagem da demonstração ou uma prévia de terminal
function criarCapa(p, demo, carregamento = 'lazy') {
    const rotulo = `${demo.rotulo}: ${p.titulo}`;
    const acao = `<span class="capa-acao">${icone(ICONE_DEMO[demo.tipo])}${demo.rotulo}</span>`;
    const selo = `<span class="capa-selo">${SELO_DEMO[demo.tipo]}</span>`;
    if (demo.capa) {
        return `<button type="button" class="projeto-capa" data-demo="${slug(p.titulo)}" aria-label="${escapar(rotulo)}">
            <img src="${demo.capa}" alt="" loading="${carregamento}" decoding="async">${selo}${acao}</button>`;
    }
    const linhas = demo.previa.map(l => l.startsWith('$ ')
        ? `<span class="p">$</span> <span class="c">${escapar(l.slice(2))}</span>`
        : escapar(l)).join('\n');
    return `<button type="button" class="projeto-capa capa-terminal" data-demo="${slug(p.titulo)}" aria-label="${escapar(rotulo)}">
        <span class="mini-barra" aria-hidden="true"><i></i><i></i><i></i></span>
        <code aria-hidden="true">${linhas}<b class="cursor"></b></code>${selo}${acao}</button>`;
}

// Projetos sem demonstração ganham uma capa só com tipografia, para a grade não ficar irregular
function criarCapaTipografica(p) {
    const rodape = p.privado ? 'Código privado' : CATEGORIAS[p.categoria];
    return `<div class="capa-tipografica" aria-hidden="true">
        <span>${p.tags.slice(0, 3).map(escapar).join(' · ')}</span>
        <strong>${escapar(p.titulo)}</strong>
        <span>${escapar(rodape)}</span></div>`;
}

function criarPapel(p) {
    if (p.opensource) return `<span class="projeto-papel opensource">${icone('i-merge')}Open source</span>`;
    if (p.papel === 'colaborador') return `<span class="projeto-papel colaborador">${icone('i-pessoas')}Colaborador</span>`;
    return `<span class="projeto-papel">${icone('i-usuario')}Autor</span>`;
}

function criarLinks(p) {
    const externo = `${icone('i-externo', 'icone externo')}<span class="sr-only"> (abre em nova aba)</span>`;
    const links = [p.privado
        ? `<span class="botao-projeto privado" title="Repositório privado da organização">${icone('i-cadeado')}Código privado</span>`
        : `<a class="botao-projeto secundario" href="${linkSeguro(p.repo)}" target="_blank" rel="noopener noreferrer">${icone('i-github', 'icone icone-cheio')}${escapar(p.repoTexto || 'Código')}${externo}</a>`
    ];
    const demo = p.demos?.[0];
    if (p.demo) {
        // com demonstração embutida, o site externo vira um link secundário
        links.unshift(`<a class="botao-projeto${demo ? ' secundario' : ''}" href="${linkSeguro(p.demo)}" target="_blank" rel="noopener noreferrer">${icone('i-play')}${escapar(p.demoTexto || 'Ver online')}${externo}</a>`);
    }
    if (demo) {
        links.unshift(`<button type="button" class="botao-projeto" data-demo="${slug(p.titulo)}">${icone(ICONE_DEMO[demo.tipo])}${escapar(demo.rotulo)}</button>`);
    }
    return links.join('');
}

const criarTags = p => `<ul class="tags" aria-label="Tecnologias">${p.tags.map(t => `<li>${escapar(t)}</li>`).join('')}</ul>`;

function criarCard(p, nivelTitulo = 'h3') {
    const demo = p.demos?.[0];
    return `
        <li class="entrada">
            <article class="projeto" aria-labelledby="proj-${slug(p.titulo)}">
                ${demo ? criarCapa(p, demo) : criarCapaTipografica(p)}
                <div class="projeto-meta">
                    <span>${CATEGORIAS[p.categoria]}</span>
                    ${criarPapel(p)}
                </div>
                <${nivelTitulo} id="proj-${slug(p.titulo)}">${escapar(p.titulo)}</${nivelTitulo}>
                <p class="projeto-contexto">${escapar(p.contexto)}</p>
                <p class="projeto-descricao">${escapar(p.descricao)}</p>
                ${criarTags(p)}
                <div class="projeto-rodape">
                    <div class="projeto-links">${criarLinks(p)}</div>
                    <span class="projeto-data" title="Última atividade">${formatarData(p.data)}</span>
                </div>
            </article>
        </li>`;
}

// Destaques da página inicial: capa grande e texto ao lado, alternando os lados
function criarDestaque(p, indice, total) {
    const demo = p.demos?.[0];
    const numero = n => String(n).padStart(2, '0');
    return `
        <li class="destaque">
            <div class="destaque-midia revelar-midia">${demo ? criarCapa(p, demo, 'eager') : criarCapaTipografica(p)}</div>
            <article class="destaque-info" aria-labelledby="dest-${slug(p.titulo)}">
                <span class="destaque-indice" aria-hidden="true"><b>${numero(indice + 1)}</b> / ${numero(total)}</span>
                <div class="projeto-meta">
                    <span>${CATEGORIAS[p.categoria]}</span>
                    <span>${formatarData(p.data)}</span>
                </div>
                <h3 id="dest-${slug(p.titulo)}">${escapar(p.titulo)}</h3>
                <p class="projeto-contexto">${escapar(p.contexto)}</p>
                <p class="projeto-descricao">${escapar(p.descricao)}</p>
                ${criarTags(p)}
                <div class="projeto-links">${criarLinks(p)}</div>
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
        const lista = PROJETOS.filter(p => p.destaque).sort(porData);
        destaques.innerHTML = lista.map((p, i) => criarDestaque(p, i, lista.length)).join('');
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
        ordem: params.get('ordem') === 'az' ? 'az' : 'recentes',
        demo: params.get('demo') === '1'
    };

    // Filtro extra: só projetos que podem ser vistos funcionando aqui no site
    const botaoDemo = document.getElementById('filtro-demo');
    botaoDemo.querySelector('.contador').textContent = PROJETOS.filter(p => p.demos).length;
    botaoDemo.addEventListener('click', () => { estado.demo = !estado.demo; renderizar(); });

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
        if (estado.demo) p.set('demo', '1');
        const qs = p.toString();
        history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    }

    function renderizar() {
        const termo = normalizar(estado.q.trim());
        let resultado = PROJETOS.filter(p => {
            if (estado.categoria !== 'todas' && p.categoria !== estado.categoria) return false;
            if (estado.papel !== 'todos' && p.papel !== estado.papel) return false;
            if (estado.demo && !p.demos) return false;
            if (!termo) return true;
            const alvo = normalizar([p.titulo, p.descricao, p.contexto, ...p.tags].join(' '));
            return termo.split(/\s+/).every(t => alvo.includes(t));
        });
        resultado = resultado.sort(estado.ordem === 'az' ? (a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR') : porData);

        lista.innerHTML = resultado.map(p => criarCard(p, 'h2')).join('');
        vazio.hidden = resultado.length > 0;

        const filtrado = estado.q || estado.categoria !== 'todas' || estado.papel !== 'todos' || estado.demo;
        botaoDemo.setAttribute('aria-pressed', String(estado.demo));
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
        estado.q = ''; estado.categoria = 'todas'; estado.papel = 'todos'; estado.demo = false;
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
