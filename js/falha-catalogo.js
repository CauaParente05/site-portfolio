// Independente do grafo de dados para responder mesmo quando um módulo falha.
// Os módulos da página executam em ordem antes de DOMContentLoaded.
document.addEventListener('DOMContentLoaded', () => {
  if (!document.querySelector('.filtros').hidden) return;

  document.getElementById('status-resultado').textContent = navigator.onLine
    ? 'Não foi possível carregar os projetos.'
    : 'Não foi possível carregar os projetos. Reconecte-se à internet.';
  document.getElementById('lista-projetos').hidden = true;
  const falha = document.getElementById('falha-catalogo');
  falha.hidden = false;
  falha.querySelector('button').addEventListener('click', () => window.location.reload());
});
