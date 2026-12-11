# 👥 Site Portfólio

Seja bem-vindo ao meu site!

Nele você encontrará um pouco da minha história, os projetos que criei e aqueles dos quais participei, meus certificados e formas de contato.

## 📋 Sobre o Projeto

O site portfólio é um projeto desenvolvido para a disciplina de Introdução à Computação da CESAR School. A **intenção é que cada aluno desenvolva o próprio site, com biografia, projetos e outras informações, para praticar e aprender HTML, CSS e JavaScript**. Este é o meu site; sinta-se convidado(a) a conhecê-lo.

## 🛠️ Tecnologias Utilizadas

![HTML](https://img.shields.io/badge/HTML-white?style=for-the-badge&logo=html5&logoColor=white&logoSize=auto&color=red)
![CSS](https://img.shields.io/badge/CSS-white?style=for-the-badge&logo=css&logoColor=white&logoSize=auto&color=blue)
![JavaScript](https://img.shields.io/badge/JavaScript-yellow?style=for-the-badge&logo=javascript&logoColor=white&logoSize=auto)
![Markdown](https://img.shields.io/badge/Markdown-000000?style=for-the-badge&logo=markdown&logoColor=white)

## 🙋 Sobre mim

Aqui você encontrará curiosidades sobre mim, como comecei a gostar de tecnologia e programação, uma linha do tempo da minha jornada e os idiomas que falo ou estou aprendendo.

## 📑 Projetos

Reúne todos os meus repositórios e os projetos em que colaborei, com busca, filtros por área e por participação (autor ou colaborador) e ordenação. Como os filtros ficam salvos no endereço da página, é possível compartilhar uma lista já filtrada.

## 🎮 Demonstrações dos projetos

Dezessete projetos podem ser vistos funcionando sem sair do site (filtro "Com demonstração" na página de projetos):

- **Jogos jogáveis no navegador:** Metroid Leveling e Revitaliza Recife foram escritos em C com raylib e compilados para WebAssembly com o Emscripten, sem alterar o código original (pasta `jogos/`). O Jogo do Número Secreto é carregado direto da Vercel.
- **Terminal com execução real:** o shell, o escalonador, o algoritmo do banqueiro, a sincronização com threads, o produto tensorial, o Pet Care, o Click Delivery e a API FastAPI foram executados de verdade no Ubuntu (WSL), e as sessões foram gravadas para o site reproduzir, com controles de pausa, velocidade e "mostrar tudo" (`midia/terminais.js`).
- **Vídeos:** HEALTH-SEC (com MySQL) e SENSE (com Docker) rodaram localmente, com os dados de teste dos próprios projetos; JC REC.O e SushiEmCasa também foram executados localmente, com conteúdo de exemplo; o vídeo do Brasilino mostra as alterações do pull request aceito; o do Caça as Estrelas mostra o site do projeto (pasta `midia/`). Nenhum vídeo mostra CPF, telefone ou e-mail, mesmo fictícios.

## 🎓 Certificados

Cursos, eventos e exames de idioma, com filtro por tipo e um botão "Verificar" que leva à página oficial do emissor. Os PDFs originais **não** são publicados: a pasta `Certificados/` está no `.gitignore` e fica apenas no meu computador. Códigos de autenticidade também não entram no site, porque permitiriam baixar o certificado completo.

## ✨ Recursos

- Tema claro e escuro, lembrado entre as visitas e aplicado antes de a página aparecer, sem "piscar"
- Leitura da página em voz alta, com botão para interromper
- Atalhos de teclado: `T` troca o tema, `A` ativa ou reduz as animações, `/` abre a busca de projetos e `?` mostra a ajuda
- Navegação acessível: link "pular para o conteúdo", foco visível e menu adaptado para celular
- Página 404 personalizada

### Movimento reduzido

Quando o sistema operacional pede menos animação (no Windows, a opção "Efeitos de animação" desligada), o site entra no modo reduzido: a entrada do topo vira um simples aparecer, a constelação fica parada, e saem as faixas em movimento, o parallax, as inclinações, os ímãs e os brilhos contínuos. O botão de brilho no topo permite trocar de modo a qualquer momento, sem recarregar, e a escolha fica salva no navegador.

### SEO, prévia social e build estático

- `npm run build` monta os HTMLs a partir de `src/` e gera automaticamente `robots.txt` e `sitemap.xml` com as rotas públicas indexáveis, metadados Open Graph / Twitter e JSON-LD (`Person` + `WebSite`) na página inicial.
- `npm run og` gera de forma reproduzível e offline o banner Open Graph `assets/og-cover.png` (`1200×630`).
