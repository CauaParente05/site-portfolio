/**
 * Dados públicos centralizados do perfil de Cauã Parente (RN04, RN05).
 * Fonte única usada pelo rodapé, seção de contato, disponibilidade e currículo.
 * Não armazena dados pessoais privados ou documentos (CPF, RG, telefone residencial ou endereço completo).
 */

function congelarProfundo(valor) {
  if (!valor || typeof valor !== 'object' || Object.isFrozen(valor)) {
    return valor;
  }
  for (const filho of Object.values(valor)) {
    congelarProfundo(filho);
  }
  return Object.freeze(valor);
}

export const PERFIL = congelarProfundo({
  nome: 'Cauã Parente',
  nomeCompleto: 'Cauã Henrique Cardozo Carneiro Parente',
  titulo: 'Estudante de Ciência da Computação · CESAR School',
  local: 'Olinda, PE · Brasil',
  anoRodape: 2026,
  disponibilidade: {
    ativa: true,
    texto: 'Disponível para estágio · Back-end e Dados',
    foco: 'Back-end, Dados e Sistemas',
    local: 'Recife, PE · Remoto',
  },
  contato: {
    email: 'cauahenriqueccpar@gmail.com',
    linkedin: 'https://www.linkedin.com/in/cauaparente/',
    github: 'https://github.com/CauaParente05',
    portfolio: 'https://site-portfolio-pied-iota.vercel.app',
  },
  resumo:
    'Estudante de Ciência da Computação na CESAR School, em Recife. Desenvolvo projetos de back-end, bancos de dados relacionais, sistemas operacionais em C, aplicações web para clientes reais e jogos.',
  estudandoAgora:
    'Bancos de dados relacionais (modelagem, SQL e normalização), infraestrutura de redes, Python orientado a objetos e finlandês.',
  formacao: [
    {
      curso: 'Bacharelado em Ciência da Computação',
      instituicao: 'CESAR School',
      local: 'Recife, PE',
      status: 'Em andamento',
    },
  ],
  stack: {
    linguagens: ['Python', 'Java', 'C', 'C++', 'C#', 'JavaScript', 'TypeScript', 'SQL', 'HTML e CSS'],
    frameworks: ['Django', 'FastAPI', 'React', 'Raylib', 'Unity', 'Arduino', 'pthreads', 'OpenMP'],
    dadosFerramentas: ['MySQL', 'PostgreSQL', 'Git', 'GitHub', 'Docker', 'Azure', 'Figma', 'Linux e WSL'],
  },
  idiomas: [
    { nome: 'Português', nivel: 'Nativo' },
    { nome: 'Inglês', nivel: 'B2 · Cambridge (B2 First)' },
    { nome: 'Finlandês', nivel: 'Em aprendizado' },
  ],
  curriculo: {
    notaPrivacidade:
      'Sem dados pessoais privados ou documentos (CPF, RG, telefone ou endereço residencial). Verificações oficiais disponíveis no portfólio.',
  },
});
