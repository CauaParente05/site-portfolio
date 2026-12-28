/**
 * Estudos de caso técnicos dos projetos em destaque do portfólio (RN01, RN03, RN05).
 * Módulo de dados puros, sem acesso ao DOM, mantido separado de `dados/projetos.js`
 * para preservar a legibilidade e o limite de 400 linhas por arquivo (RNF07).
 *
 * @typedef {object} EstudoDeCaso
 * @property {string} problema Contexto e problema real que o projeto resolve.
 * @property {string} meuPapel Contribuição individual factual em primeira pessoa.
 * @property {string} arquitetura Stack, camadas e estruturas de dados ou banco adotadas.
 * @property {string} desafios Principais trade-offs e obstáculos técnicos enfrentados.
 * @property {string} [resultados] Resultados concretos e verificáveis da entrega.
 */

/**
 * Mapa imutável de estudos de caso indexado pelo slug canônico de cada destaque (RN01, RN02).
 *
 * @type {Readonly<Record<'health-sec' | 'sense-sebrae-pe' | 'revitaliza-recife' | 'cesar-30-anos', Readonly<EstudoDeCaso>>>}
 */
export const ESTUDOS_CASO = Object.freeze({
  'health-sec': Object.freeze({
    problema:
      'A gestão da sala de vacina de uma Unidade Básica de Saúde (UBS) precisa controlar pacientes, prontuários, profissionais, lotes com data de validade, estoque por unidade e aplicação de doses com integridade rigorosa, evitando controle manual propenso a erros no acompanhamento de atrasos vacinais e validade de lotes.',
    meuPapel:
      'Atuei no banco de dados, no back-end Java e no front-end da aplicação em equipe. EduardaSouzaOL escreveu as consultas 1 a 10. Implementei as consultas 11 a 14 em db/consultas.sql e ConsultaDao.java, com anti join, simulação de full outer join e subconsultas. Criei os índices (db/indices.sql), as views vw_carteira_vacinacao e vw_posicao_estoque (db/views.sql e ViewDao.java) e as funções fn_situacao_dose e fn_saldo_aplicavel (db/funcoes.sql). Também construí os CRUDs de Lote e Profissional (LoteDao.java e ProfissionalDao.java), integrei funções, procedures e triggers à aba Operações (RotinaDao.java e web/js/rotinas.js), evoluí o dashboard estatístico (DashboardDao.java, web/js/dashboard.js e web/js/charts.js) e conduzi o redesign de caderneta de vacinação no front-end.',
    arquitetura:
      'Aplicação em três camadas sem frameworks externos: banco relacional MySQL 8.0+ (bd_vacinas_ubs) com 12 tabelas, índices, 2 views, 2 funções, 2 procedures (pr_registrar_aplicacao_dose transacional e pr_baixa_estoque_fifo com cursor) e triggers de integridade e auditoria (Log_Status_Dose); back-end em Java 21+ usando com.sun.net.httpserver e JDBC puro (driver MySQL Connector/J), organizado em Routes.java e DAOs especializados; e front-end em HTML, CSS e JavaScript vanilla com gráficos SVG desenhados à mão.',
    desafios:
      'Manter 100% dos cálculos estatísticos e regras de integridade no MySQL — média, mediana, moda, variância, desvio padrão (VAR_SAMP e STDDEV_SAMP), CTEs, funções de janela e correlação de Pearson — sem depender de cálculos paralelos no cliente. Também foi preciso traduzir bloqueios reais do banco, como entrada de lote vencido (trg_bloqueia_lote_vencido_entrada), rollback transacional na aplicação de dose e violações de CHECK ou FK, em mensagens claras em português na interface.',
    resultados:
      'Aplicação completa executando integralmente sobre o MySQL, com 4 CRUDs, 14 consultas, 2 views, painel interativo para testar funções, procedures e triggers, e dashboard estatístico com 8 indicadores e 8 gráficos SVG filtráveis por UBS, período, vacina e sexo.',
  }),

  'sense-sebrae-pe': Object.freeze({
    problema:
      'Equipes de Customer Experience (CX) do ecossistema SEBRAE-PE precisam monitorar a jornada dos clientes de maneira contínua para detectar sinais precoces de desengajamento ou risco de churn e priorizar atendimentos críticos antes que atrasos ou reclamações se acumulem.',
    meuPapel:
      'Atuei de ponta a ponta entre back-end em FastAPI e front-end em React com TypeScript. Conectei o portal simulado Mini Sebrae à API de telemetria (backend/routers/telemetry.py, backend/schemas/telemetry.py e frontend/src/hooks/useTracker.ts), integrei o cálculo de Customer Health Score (CHS) aos KPIs, à linha do tempo do cliente (CustomerProfile.tsx) e à fila priorizada completa (PriorityQueuePage.tsx e PriorityQueue.tsx). Também implementei a coleta de feedback com análise de sentimento e penalização de CHS (−15 em feedback negativo), o fluxo de comentários e resposta do atendente, o acompanhamento contínuo de processos, o agrupamento de reclamações por tópico, a detecção de anomalias de TTV, os alertas de SLA e as telas de clientes (CustomersList.tsx) e alertas (Alerts.tsx).',
    arquitetura:
      'Arquitetura em camadas orquestrada com Docker Compose: API REST em Python com FastAPI, validação de entrada por schemas Pydantic e persistência em PostgreSQL via SQLAlchemy ORM (Customer, Alert, Feedback, CustomerProcess, TelemetryEvent e User); e SPA em React, TypeScript, Vite e Tailwind CSS v4 (com recharts e lucide-react), separando roteamento (routers/customers.py, routers/dashboard.py e routers/telemetry.py), regras de CHS/alertas e camada de dados.',
    desafios:
      'Manter consistência entre os eventos de telemetria enviados pelo Mini Sebrae, os feedbacks com classificação de sentimento e os alertas proativos de SLA e anomalias de TTV, garantindo que atualizações no perfil do cliente refletissem imediatamente nos filtros por período do dashboard e na ordenação da fila priorizada.',
    resultados:
      'MVP funcional empacotado em contêineres Docker com ambiente local reprodutível, telemetria conectada ao cálculo de CHS, fila priorizada de atendimento, histórico consolidado do cliente e gestão de alertas de SLA e TTV.',
  }),

  'revitaliza-recife': Object.freeze({
    problema:
      'Na disciplina de Algoritmos e Estruturas de Dados (AED) da CESAR School, o desafio era criar um jogo de tabuleiro digital completo em linguagem C aplicando estruturas de dados clássicas e ordenação diretamente nas regras do jogo, com temática centrada na revitalização do Recife Antigo e do Porto Digital.',
    meuPapel:
      'Implementei o carregamento das 24 casas a partir de assets/tabuleiro.json com cJSON integrado à lista circular em src/board.c, a mecânica completa das cartas de ação (src/cards.c, src/player.c, src/main.c e src/render.c), a seleção de avatares temáticos (Frevo, Manguebeat, Monumento e Tecnologia) e a tela de rolagem inicial de dado para definir a ordem dos jogadores. Também integrei os assets gráficos do tabuleiro e das cartas, ajustei animações de turno e qualidade de vida na interface e corrigi bugs de mecânica e compilação.',
    arquitetura:
      'Aplicação modular em C com renderização via Raylib e compilação por makefile, separando máquinas de estado de telas e turno (src/main.c), renderização (src/render.c), jogadores (src/player.c), tabuleiro em lista duplamente encadeada circular de 24 casas (src/board.c e cJSON), sistema de cartas indexado em tabela hash com encadeamento separado de capacidade 31 (src/hashtable.c e src/cards.c) e ordenação com Insertion Sort tanto no ranking persistido em ranking.txt (src/ranking.c) quanto na definição da ordem inicial de jogada (src/main.c).',
    desafios:
      'Coordenar máquinas de estado de 7 telas e animações de turno em C puro — incluindo rolagem de dado, movimentação casa a casa, uso de cartas de ação antes do dado e multiplicadores temporários de pontuação — preservando alocação e liberação explícitas de memória na lista circular e na tabela hash.',
    resultados:
      'Jogo completo em C para 1 a 4 jogadores com 7 telas, 4 avatares temáticos, 4 cartas de ação estratégicas e histórico persistente em ranking.txt, posteriormente compilado para WebAssembly e jogável diretamente no navegador neste portfólio.',
  }),

  'cesar-30-anos': Object.freeze({
    problema:
      'Desenvolver em equipe um jogo comemorativo dos 30 anos do CESAR em conjunto com a FORJA Game Studio, entregando mecânicas jogáveis consistentes, acabamento visual animado e estabilidade para avaliação no ciclo de seleção do estúdio.',
    meuPapel:
      'Atuei como desenvolvedor no projeto em Unity com C#, concentrando minha contribuição na programação dos códigos das mecânicas de jogo, na correção de bugs durante o desenvolvimento e na implementação e animação dos assets dentro da engine.',
    arquitetura:
      'Jogo construído em Unity com scripts em C# para organizar as mecânicas de gameplay, a integração dos assets gráficos e o controle das animações nas cenas. Por pertencer à organização da FORJA Game Studio, o repositório é mantido privado e não expõe detalhes internos nem código público.',
    desafios:
      'Integrar continuamente os scripts de mecânicas com os assets e suas animações em um projeto colaborativo de estúdio, diagnosticando e corrigindo bugs de interação entre cenas e componentes da Unity sem regressões nas entregas da equipe.',
    resultados:
      'Jogo escolhido no FORJA Select 25.2 para integrar o portfólio oficial da FORJA Game Studio.',
  }),
});
