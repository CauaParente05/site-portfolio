# Site Portfólio — Cauã Parente (v2.0)

Portfólio pessoal e plataforma de apresentação profissional construída em **HTML5, CSS3 modular e JavaScript ES Modules puros** (sem framework de UI em runtime), hospedada estaticamente na Vercel com política de segurança (`CSP`) estrita e suíte automatizada de testes unitários, acessibilidade e E2E.

## Sobre o projeto

O site nasceu na disciplina de Introdução à Computação da **CESAR School** e evoluiu na **v2.0** para uma vitrine técnica voltada a recrutadores, lideranças técnicas e parceiros: reúne trajetória, **Estudos de Caso técnicos** com deep-link compartilhável, **Currículo imprimível (A4)**, **Paleta de Comandos (`Ctrl+K`)**, **tags de tecnologia clicáveis**, **17 demonstrações interativas** (WebAssembly, terminal gravado e vídeos), **certificados verificáveis** e **SEO técnico completo**.

## Tecnologias utilizadas

- **Front-end (runtime zero-dependência):** HTML5 semântico, CSS3 modular (`css/`), JavaScript ES Modules (`js/` e `dados/`).
- **Jogos em WebAssembly:** C + raylib compilados com Emscripten (`jogos/`).
- **Qualidade e automação (dev/CI):** Node.js ≥ 20 (`node:test`), ESLint + `eslint-plugin-jsdoc`, Playwright + `@axe-core/playwright`, GitHub Actions (`.github/workflows/ci.yml`).
- **Hospedagem e segurança:** Vercel (`vercel.json`) com `Content-Security-Policy` por hash `SHA-256` (sem `'unsafe-inline'` em `script-src`), `HSTS`, `COOP`, `CORP`, `Permissions-Policy` e `Cache-Control` otimizado.

## Recursos da v2.0

- **Estudos de Caso técnicos com deep-link (`?projeto=<slug>`):** os projetos em destaque (`HEALTH-SEC`, `SENSE · SEBRAE-PE`, `Revitaliza Recife`, `CESAR 30 anos`) apresentam Problema, Meu papel na equipe, Arquitetura/Decisões e Desafios/Aprendizados em diálogo acessível, com botão **"Copiar link"** (`portfolio.html?projeto=<slug>`) e suporte a coexistência com filtros.
- **Selo de disponibilidade e Currículo imprimível (`curriculo.html`):** status de disponibilidade centralizado em `dados/perfil.js`, acesso ao currículo a 1 clique de qualquer página e folha `@media print` em alto contraste pronta para salvar em PDF (1–2 páginas A4), sem expor dados pessoais sensíveis.
- **Paleta de Comandos (`Ctrl+K` / `⌘K`) e tags clicáveis:** busca instantânea unificada por projetos, tecnologias, certificados e ações rápidas (trocar tema, alternar animações, copiar e-mail, abrir currículo ou navegar), além de tecnologias clicáveis na Home e nos cards filtrando diretamente `portfolio.html?q=<tecnologia>`.
- **Demonstrações interativas (17 projetos):**
  - **Jogos WebAssembly:** *Metroid Leveling* (`~15 MB`) e *Revitaliza Recife* (`~8 MB`) com pré-tela informando tamanho aproximado do download e controles antes de baixar os binários, além do *Jogo do Número Secreto* em iframe isolado.
  - **Terminal gravado:** sessões reais executadas no Ubuntu (WSL) reproduzidas com controles de pausa, velocidade e "mostrar tudo" (`midia/terminais.js`).
  - **Vídeos locais:** gravações de execução real em `midia/`, sem exposição de dados sensíveis.
- **Certificados com privacidade (`certificados.html`):** filtro por tipo, trilhas expansíveis e links oficiais de verificação. Os PDFs originais permanecem apenas localmente (`Certificados/` e `Imagens/` fora do Git e do deploy).
- **Acessibilidade (WCAG 2.2 AA) e preferências:** temas escuro e claro aplicados sem flash (script inline validado por hash SHA-256), modo de movimento reduzido sincronizado com `prefers-reduced-motion` e alternável a qualquer momento (`A`), leitura em voz alta, atalhos de teclado (`Ctrl+K`, `T`, `A`, `/`, `?`), foco gerenciado em diálogos e 0 violações críticas/sérias no `@axe-core/playwright`.
- **SEO técnico e prévia social rica:** `<title>`, `<meta name="description">`, `canonical`, Open Graph (`assets/og-cover.png` `1200×630`), Twitter Card, JSON-LD (`Person` + `WebSite`), `robots.txt` e `sitemap.xml` gerados automaticamente no build.

## Estrutura modular de pastas

```text
.
├── src/
│   ├── parciais/        # Head, cabeçalho, rodapé, sprites SVG e diálogos comuns
│   └── paginas/         # Conteúdo específico de cada rota (index, portfolio, certificados, biografia, curriculo, 404)
├── dados/               # Fonte única de dados imutáveis (perfil.js, projetos.js, estudos-caso.js, certificados.js)
├── js/                  # ES Modules (lógica pura *-logica.js/utils.js/metricas.js separada da camada DOM)
├── css/                 # Folhas modulares (tokens, base, layout, componentes, paginas, animacoes, responsivo, etc.)
├── scripts/             # Build de parciais/SEO, validador CSP/privacidade/limites, servidor local e gerador OG
├── tests/               # Testes unitários (node:test) e suíte E2E + acessibilidade (tests/e2e/*.spec.mjs)
├── jogos/               # Jogos em C/raylib compilados para WebAssembly (binários preservados)
├── midia/               # Capas WebP, vídeos MP4 e sessões gravadas de terminal
├── assets/              # Foto de perfil, ícones e banner Open Graph (og-cover.png)
├── vercel.json          # Headers de segurança (CSP, HSTS, COOP, CORP) e Cache-Control
└── .github/workflows/   # Pipeline de CI (ci.yml)
```

## Comandos

Requer **Node.js ≥ 20**.

Edite as folhas originais em `css/` e rode `npm run build` após as alterações. O build agrupa as folhas de `ESTILOS_COMUNS` na ordem definida em `scripts/paginas-config.mjs` e gera `css/site.min.css`. O currículo carrega também `css/curriculo.css`. O servidor local negocia gzip para arquivos de texto a partir de 1 KiB.

```bash
# Instalar dependências de desenvolvimento (ESLint, Playwright, axe-core)
npm install

# Subir servidor local com os headers reais do vercel.json (http://127.0.0.1:4173)
npm run dev

# Gerar HTML, CSS compartilhado, robots.txt e sitemap.xml
npm run build

# Validar CSP (hash SHA-256 em LF), privacidade, limites <= 400 linhas e sincronia HTML/CSS/SEO
npm run check

# Rodar ESLint (incluindo regras de JSDoc e separação de camadas)
npm run lint

# Executar testes unitários (node:test)
npm test

# Executar suíte E2E e acessibilidade WCAG 2.2 AA (Playwright desktop + mobile)
npm run test:e2e

# Regerar offline o banner Open Graph (assets/og-cover.png, 1200×630)
npm run og
```

## Como adicionar conteúdo

- **Novo projeto (com ou sem estudo de caso):** editar `dados/projetos.js` (e opcionalmente `dados/estudos-caso.js`) e rodar `npm run build` + `npm run check`.
- **Novo certificado:** editar `dados/certificados.js` e rodar `npm run build` + `npm run check`.
- **Disponibilidade ou currículo:** editar `dados/perfil.js` e rodar `npm run build` + `npm run check`.
