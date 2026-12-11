/**
 * Catálogo puro de certificados (RN05, RN09).
 * Os PDFs originais permanecem apenas localmente e fora do controle de versão;
 * aqui constam somente metadados públicos e URLs oficiais de verificação.
 *
 * Regra única de emissores (RN09): o campo `emissores` lista cada instituição
 * co-realizadora separadamente (dividindo co-realizações separadas por `·`),
 * e cada instituição distinta conta uma única vez no indicador de instituições.
 *
 * - `tipo`: `'curso'` | `'evento'` | `'idioma'`
 * - `data`: `'AAAA-MM-DD'`
 * - `horas`: carga horária total do registro em horas decimais (opcional)
 * - `verificar`: URL pública `https:` de verificação (opcional)
 * - `cursos`: certificados integrantes de uma trilha (horas já somadas no pai)
 */

export const TIPOS_CERTIFICADO = {
  curso: 'Cursos',
  evento: 'Eventos',
  idioma: 'Idiomas',
};

export const CERTIFICADOS = [
  {
    titulo: 'B2 First (FCE)',
    emissor: 'Cambridge English',
    emissores: ['Cambridge English'],
    tipo: 'idioma',
    data: '2025-06-14',
    detalhe:
      'Exame de proficiência em inglês da Universidade de Cambridge, no qual fui aprovado no nível B2 do Quadro Europeu Comum de Referência para Línguas (QECR).',
    destaque: true,
  },
  {
    titulo: 'Trilha Linguagem C',
    emissor: 'Alura',
    emissores: ['Alura'],
    tipo: 'curso',
    data: '2026-04-20',
    horas: 24,
    detalhe:
      'Trilha composta por 3 cursos, que vão de variáveis e controle de fluxo até ponteiros, matrizes, structs e recursividade.',
    verificar: 'https://cursos.alura.com.br/degree/certificate/c51a882b-664c-41a1-8643-6a37f31fbf32',
    destaque: true,
    cursos: [
      {
        titulo: 'C: conhecendo a Linguagem das Linguagens',
        data: '2025-09-11',
        horas: 8,
        verificar: 'https://cursos.alura.com.br/certificate/30aa2d84-7085-40bb-9582-760b9fc19de1',
      },
      {
        titulo: 'C: avançando na linguagem',
        data: '2025-09-20',
        horas: 8,
        verificar: 'https://cursos.alura.com.br/certificate/f26f5ff9-2447-4b70-b8cc-4ff5ef57a0f9',
      },
      {
        titulo: 'C: recursos avançados da linguagem',
        data: '2026-04-20',
        horas: 8,
        verificar: 'https://cursos.alura.com.br/certificate/5220fc18-697d-4ab1-bf2c-a743303f0db5',
      },
    ],
  },
  {
    titulo: 'FORJA Select 25.2',
    emissor: 'FORJA Game Studio',
    emissores: ['FORJA Game Studio'],
    tipo: 'evento',
    data: '2025-12-03',
    horas: 10,
    detalhe:
      'Processo seletivo da FORJA no qual o jogo CESAR 30 anos, desenvolvido pela minha equipe em Unity, foi escolhido para integrar o portfólio do estúdio.',
    destaque: true,
  },
  {
    titulo: 'Festival REC’n’Play 2025',
    emissor: 'Porto Digital · Ampla · SEBRAE',
    emissores: ['Porto Digital', 'Ampla', 'SEBRAE'],
    tipo: 'evento',
    data: '2025-10-18',
    horas: 28,
    detalhe:
      'Maior festival de tecnologia e inovação do Nordeste, realizado de 15 a 18 de outubro no Bairro do Recife.',
    destaque: true,
  },
  {
    titulo: 'Python: avance na Orientação a Objetos e consuma API',
    emissor: 'Alura',
    emissores: ['Alura'],
    tipo: 'curso',
    data: '2026-11-06',
    horas: 8,
    detalhe: 'Herança, polimorfismo, métodos abstratos, ambientes virtuais, requisições, JSON e FastAPI.',
    verificar: 'https://cursos.alura.com.br/certificate/95c71170-85f8-4332-b906-05ab47be0621',
  },
  {
    titulo: 'Python: aplicando a Orientação a Objetos',
    emissor: 'Alura',
    emissores: ['Alura'],
    tipo: 'curso',
    data: '2026-09-20',
    horas: 6,
    detalhe: 'Classes, construtores, properties, métodos de classe e composição.',
    verificar: 'https://cursos.alura.com.br/certificate/8996af32-52be-4b4d-853f-7ae86bbbc1f4',
  },
  {
    titulo: 'Python: crie a sua primeira aplicação',
    emissor: 'Alura',
    emissores: ['Alura'],
    tipo: 'curso',
    data: '2026-09-19',
    horas: 8,
    detalhe: 'Strings, módulos e funções, listas, laços, exceções e dicionários.',
    verificar: 'https://cursos.alura.com.br/certificate/e3e19fd3-7145-4b9b-8ec0-e61a6f25617f',
  },
  {
    titulo: 'Pensamento computacional: fundamentos da computação e lógica de programação',
    emissor: 'Alura',
    emissores: ['Alura'],
    tipo: 'curso',
    data: '2026-09-14',
    horas: 8,
    detalhe: 'Fundamentos da computação, resolução de problemas, lógica de programação e introdução à IA.',
    verificar: 'https://cursos.alura.com.br/certificate/8630ed8d-6db5-4071-a5d1-4544b3f70ad9',
  },
  {
    titulo: 'Unity: criando um jogo metroidvania 2D',
    emissor: 'Alura',
    emissores: ['Alura'],
    tipo: 'curso',
    data: '2025-11-12',
    horas: 12,
    detalhe: 'Desenvolvimento de um jogo de plataforma 2D no estilo metroidvania com Unity e C#.',
    verificar: 'https://cursos.alura.com.br/user/cauahenriqueccpar/course/unity-criando-jogo-metroidvania-2d/certificate',
  },
  {
    titulo: 'Imersão Dev Back-End',
    emissor: 'Alura',
    emissores: ['Alura'],
    tipo: 'curso',
    data: '2024-12-08',
    horas: 4,
    detalhe: 'Imersão prática de desenvolvimento back-end.',
  },
  {
    titulo: 'Mostra TechDesign · 6ª edição',
    emissor: 'CESAR School',
    emissores: ['CESAR School'],
    tipo: 'evento',
    data: '2025-12-13',
    horas: 10,
    detalhe: 'Mostra de projetos dos cursos de tecnologia e design da CESAR School.',
  },
  {
    titulo: 'Mostra TechDesign · 5ª edição',
    emissor: 'CESAR School',
    emissores: ['CESAR School'],
    tipo: 'evento',
    data: '2025-05-31',
    horas: 10,
    detalhe: 'Mostra de projetos dos cursos de tecnologia e design da CESAR School.',
  },
  {
    titulo: 'Inteligência Artificial: Transformações do Mercado e o Futuro da Carreira em Tecnologia',
    emissor: 'CESAR School',
    emissores: ['CESAR School'],
    tipo: 'evento',
    data: '2025-09-16',
    horas: 2,
    detalhe: 'Palestra sobre o impacto da IA no mercado e nas carreiras de tecnologia.',
  },
  {
    titulo: 'Pré-Rocket Lab Visagio: Desenvolvimento com GenAI',
    emissor: 'CESAR School · Visagio',
    emissores: ['CESAR School', 'Visagio'],
    tipo: 'evento',
    data: '2026-03-19',
    horas: 1.5,
    detalhe: 'Introdução e importância do desenvolvimento com IA generativa, com parte prática.',
  },
  {
    titulo: 'Estágio: Primeiros passos para o sucesso profissional',
    emissor: 'CESAR School · Tempest',
    emissores: ['CESAR School', 'Tempest'],
    tipo: 'evento',
    data: '2026-03-03',
    horas: 1.25,
    detalhe: 'Evento de carreiras sobre como se preparar para o primeiro estágio em tecnologia.',
  },
];
