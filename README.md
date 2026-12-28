# Portfólio de Cauã Parente

[![Cauã Parente, estudante de Ciência da Computação na CESAR School. Abrir o portfólio.](assets/og-cover.png)](https://site-portfolio-pied-iota.vercel.app/)

**[Visitar o site](https://site-portfolio-pied-iota.vercel.app/)** · [Projetos](https://site-portfolio-pied-iota.vercel.app/portfolio.html) · [Currículo](https://site-portfolio-pied-iota.vercel.app/curriculo.html) · [Contato](https://site-portfolio-pied-iota.vercel.app/#contato)

Comecei este site na disciplina de Introdução à Computação da CESAR School, em Recife. Hoje uso o portfólio para mostrar o que faço na faculdade e por conta própria. Dá para jogar uma partida de Revitaliza Recife no navegador ou acompanhar uma sessão do meu shell em C, desde a compilação até a execução de comandos em paralelo.

## Por onde começar

Dos 21 projetos do [catálogo](https://site-portfolio-pied-iota.vercel.app/portfolio.html), 17 têm demonstração. Nos trabalhos em equipe, escrevi também sobre a parte que ficou comigo.

| Estudo de caso | O que fiz |
| --- | --- |
| [Revitaliza Recife](https://site-portfolio-pied-iota.vercel.app/portfolio.html?projeto=revitaliza-recife) | Em C, carreguei as 24 casas do tabuleiro em uma lista circular e implementei as cartas de ação. |
| [HEALTH-SEC](https://site-portfolio-pied-iota.vercel.app/portfolio.html?projeto=health-sec) | Escrevi 4 consultas SQL (11 a 14) e implementei em Java o cadastro de lotes e profissionais para a sala de vacina de uma UBS. |
| [SENSE · SEBRAE-PE](https://site-portfolio-pied-iota.vercel.app/portfolio.html?projeto=sense-sebrae-pe) | Conectei o portal simulado à API de telemetria e usei a pontuação de saúde do cliente para definir a prioridade na fila de atendimento. |
| [CESAR 30 anos](https://site-portfolio-pied-iota.vercel.app/portfolio.html?projeto=cesar-30-anos) | Programei mecânicas em C# e animei elementos gráficos na Unity com a equipe da FORJA. |

Para ver o shell, abra a [busca por Shell em C](https://site-portfolio-pied-iota.vercel.app/portfolio.html?q=Shell) e selecione **Ver executando**. Você pode pausar a gravação ou mostrar a sessão inteira de uma vez.

No teclado, use <kbd>Ctrl</kbd> + <kbd>K</kbd> ou <kbd>⌘</kbd> + <kbd>K</kbd> para procurar projetos e certificados. A tecla <kbd>A</kbd> reduz as animações e <kbd>?</kbd> mostra os outros atalhos.

## Como o site funciona

![HTML5](https://img.shields.io/badge/HTML5-1C162B?style=flat-square&logo=html5&logoColor=FF8055)
![CSS](https://img.shields.io/badge/CSS-1C162B?style=flat-square&logo=css&logoColor=C4A5FF)
![JavaScript](https://img.shields.io/badge/JavaScript-1C162B?style=flat-square&logo=javascript&logoColor=F7DF1E)
![SVG](https://img.shields.io/badge/SVG-1C162B?style=flat-square&logo=svg&logoColor=FFB13B)
![Node.js 20+](https://img.shields.io/badge/Node.js%2020%2B-1C162B?style=flat-square&logo=nodedotjs&logoColor=87D36E)
![npm](https://img.shields.io/badge/npm-1C162B?style=flat-square&logo=npm&logoColor=FF7676)
![Vercel](https://img.shields.io/badge/Vercel-1C162B?style=flat-square&logo=vercel&logoColor=white)

Escrevi as páginas em HTML, CSS e JavaScript, sem framework. Um script em Node.js monta as páginas a partir de modelos e dos dados em [`dados/`](dados/). Os projetos já vêm no HTML. No navegador, os módulos em [`js/`](js/) aplicam os filtros e abrem as demonstrações. Os filtros ficam na URL, então dá para compartilhar uma busca.

### Jogos no navegador

![C](https://img.shields.io/badge/C-1C162B?style=flat-square&logo=c&logoColor=A8B9CC)
![raylib](https://img.shields.io/badge/raylib-1C162B?style=flat-square&logo=raylib&logoColor=white)
![Emscripten](https://img.shields.io/badge/Emscripten-1C162B?style=flat-square)
![WebAssembly](https://img.shields.io/badge/WebAssembly-1C162B?style=flat-square&logo=webassembly&logoColor=B4A4FF)

Os jogos em [`jogos/`](jogos/) foram escritos em C com raylib e compilados para WebAssembly com Emscripten. O navegador só baixa os arquivos do jogo quando você escolhe jogar. As versões compiladas já estão no repositório.

## Como rodar localmente

Você precisa do Git e do [Node.js](https://nodejs.org/) 20 ou superior.

```bash
git clone https://github.com/CauaParente05/site-portfolio.git
cd site-portfolio
npm run dev
```

Abra o [portfólio local](http://127.0.0.1:4173/). O servidor usa os módulos nativos do Node.js e aplica os cabeçalhos de [`vercel.json`](vercel.json). Quando o navegador aceita gzip, o servidor comprime arquivos de texto a partir de 1 KiB. Para navegar pelo site, não precisa instalar dependências.

## Onde editar

| Para mudar | Edite |
| --- | --- |
| Projetos, filtros e demonstrações | [`dados/projetos.js`](dados/projetos.js) e [`midia/`](midia/) |
| Estudos de caso | [`dados/estudos-caso.js`](dados/estudos-caso.js) |
| Currículo, contato e disponibilidade | [`dados/perfil.js`](dados/perfil.js) |
| Certificados e links de verificação | [`dados/certificados.js`](dados/certificados.js) |
| Conteúdo das páginas, cabeçalho e rodapé | [`src/paginas/`](src/paginas/) e [`src/parciais/`](src/parciais/) |
| Cores e tipografia | [`css/tokens.css`](css/tokens.css) |

Edite as folhas originais em [`css/`](css/). O build gera `css/site.min.css` na ordem de `ESTILOS_COMUNS` em [`scripts/paginas-config.mjs`](scripts/paginas-config.mjs). O currículo também carrega `css/curriculo.css`.

Depois de alterar os dados, os modelos ou os estilos, rode os dois comandos abaixo.

```bash
npm run build
npm run check
```

O primeiro comando sobrescreve os arquivos HTML da raiz, o `robots.txt` e o `sitemap.xml`. O segundo verifica se os arquivos gerados estão em dia e confere a política de segurança de conteúdo (CSP) e as regras de privacidade. Os PDFs originais dos certificados e as fotos em resolução cheia ficam fora do repositório.

## Testes e automação

![ESLint](https://img.shields.io/badge/ESLint-1C162B?style=flat-square&logo=eslint&logoColor=C0ADFF)
![JSDoc](https://img.shields.io/badge/JSDoc-1C162B?style=flat-square)
![node:test](https://img.shields.io/badge/node%3Atest-1C162B?style=flat-square&logo=nodedotjs&logoColor=87D36E)
![Playwright](https://img.shields.io/badge/Playwright-1C162B?style=flat-square)
![Chromium](https://img.shields.io/badge/Chromium-1C162B?style=flat-square&logo=googlechrome&logoColor=8BB8FF)
![axe-core](https://img.shields.io/badge/axe--core-1C162B?style=flat-square)
![Git](https://img.shields.io/badge/Git-1C162B?style=flat-square&logo=git&logoColor=FF8055)
![GitHub](https://img.shields.io/badge/GitHub-1C162B?style=flat-square&logo=github&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-1C162B?style=flat-square&logo=githubactions&logoColor=85BBFF)

Para rodar os testes pela primeira vez, instale as dependências de desenvolvimento e o Chromium.

```bash
npm ci
npx playwright install chromium
```

| Comando | O que faz |
| --- | --- |
| `npm run lint` | Analisa o código e os comentários JSDoc com ESLint. |
| `npm test` | Testa os dados, os filtros, a geração das páginas e o servidor local. |
| `npm run test:e2e` | Testa a navegação em telas de computador e celular e verifica a acessibilidade com axe-core. |
| `npm run og` | Gera a [imagem de capa](assets/og-cover.png) usada neste README e na prévia dos links. |

O [GitHub Actions](.github/workflows/ci.yml) usa Node.js 22 para verificar cada push e pull request para a `main`.
