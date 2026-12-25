# Identidade visual de Cauã Parente

Direção para implementação · 16/12/2026 · [Especificação v1.1](docs/specs/identidade-visual.md)

**Decisões de Cauã** — Usar somente **C** como símbolo junto ao nome, na aba e na assinatura social. A combinação de iniciais pode sugerir outra leitura em inglês. Preservar o movimento que caracteriza o portfólio. O modo completo deve continuar expressivo.

## Composição

O nome, o retrato natural e uma contribuição técnica apresentam Cauã. A constelação do início é a assinatura visual. O primeiro destaque segue a apresentação. Demonstrações, terminal e jogos mostram os trabalhos em uso.

| Papel | Referência proposta |
|---|---|
| Marca | C maiúsculo decorativo e nome legível. Link com nome acessível “Cauã Parente, página inicial” |
| Texto | Geist 400/500. Geist Mono para terminal, teclas e contagens. Corpo a partir de 1 rem, linhas de até 60 caracteres |
| Cor | Reutilizar `--fundo`, `--texto`, `--texto-suave` e `--acento` nos dois temas. Roxo em ações, foco e luz ambiente discreta |
| Forma | Espaçamentos em múltiplos de 4 px, raio de referência de 6 px em campos e ações. Alvos de toque de 44 × 44 px ou maiores |

## Movimento proposto

| Momento | Modo completo | Modo reduzido |
|---|---|---|
| Abertura | Nome entra por máscara, depois retrato. Referência de 700 e 850 ms com 100 ms de intervalo entre inícios. Ações disponíveis desde o primeiro quadro | Conteúdo final imediato |
| Ambiente | Constelação no início e aurora sutil. Suspender o desenho fora da tela e em aba oculta | Fundo estático, sem laços ativos |
| Leitura | Revelar capas uma vez, manter linha do tempo e contadores junto às respectivas seções. Foco antecipa a revelação | Capas visíveis e totais finais, inclusive ao trocar durante a contagem |
| Interação | Manter transições de página, feedback de toque e inclinação suave apenas com ponteiro fino. Usar as curvas existentes `--ease-out` e `--ease-in-out` | Foco e estado imediatos, sem deslocamento, rolagem suave ou cursores piscantes |

Preservar o terminal das demonstrações e o modo arcade. Deslocar a ficha pessoal para Sobre mim e a faixa de tecnologias para Ferramentas. Retirar o brilho recorrente dos títulos e as etiquetas flutuantes do retrato. Não aguardar animações para responder ao teclado.

Respeitar a preferência do sistema na ausência de escolha salva. Um comando afeta somente os efeitos da interface. Trocar de modo não interrompe vídeo, leitura em voz alta ou jogo. Validar reversão rápida sem duplicar eventos ou ciclos.

## Busca e capas de Projetos

A busca por nome ou tecnologia ocupa o primeiro campo e ganha uma linha própria em telas menores. O filtro de demonstrações é clicável em toda a área de 46 px de altura. A posição da chave indica o estado mesmo sem cor. O contador em Geist Mono mostra quantos projetos têm demonstração incorporada.

Use os tokens de superfície, texto e acento em ambos os temas. O indicador desliza em 160 ms com `--ease-out` e muda imediatamente no modo reduzido. O foco de teclado contorna o controle inteiro.

As capas seguem a proporção 16:10. Para projetos sem demonstração incorporada, use uma captura ou ilustração estática no campo `capa`. Reserve os botões de reprodução para demonstrações reais.
