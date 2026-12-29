# PoliGlota Studio

Plataforma web modular para estudo de **Inglês (EN)**, **Chinês Mandarim (ZH)**, **Coreano (KO)** e **Francês (FR)** com roteamento por hash, tema claro/escuro, controle manual de tamanho de fonte, ferramenta **Lupa** para inspeção de caracteres, leitura em velocidade normal ou **lenta**, **Dicionário ao vivo**, biblioteca paginada de diálogos, laboratório interativo de escrita/fonética, flashcards SRS e quizzes.

## Recursos

- **Dashboard (`#/`)**: sequência diária (streak), XP total, meta diária, atalho para continuar estudando e cards de progresso dos 4 idiomas.
- **Trilha até a Fluência (`#/en/roadmap`)**: guia visual por etapas (**A1 → A2 → B1 → B2–C1**) mostrando o progresso real nos **14 módulos por idioma** e um checklist persistente do que fazer **após concluir todos os módulos** para ganhar confiança real.
- **Conversação Gratuita por Voz (`#/en/conversation`)**: simulador de roleplay 100% gratuito usando a **Web Speech Recognition API** e **Web Speech Synthesis API** nativas do navegador (microfone, feedback de semelhança, áudio normal/devagar e fallback por texto).
- **Módulos por idioma (`#/en`, `#/zh`, `#/ko`, `#/fr`)**: 14 módulos organizados e paginados por idioma (**56 módulos** e **288 expressões nos módulos + 582 extras (870 cards para Flashcards e Quiz) com exemplos**).
- **Módulo dedicado (`#/en/m/1/lesson`)**: sub-abas para **Lição**, **Diálogo**, **Gramática & Cultura** e **Prática rápida** (mini-quiz).
- **Biblioteca de Diálogos (`#/en/dialogues`)**: **168 diálogos nos módulos/biblioteca + 4.800 conversações na aba Conversar (10 cenários x 120 práticas por idioma)** (120 na biblioteca + 40 nos módulos, totalizando **659 falas**), com filtros combinados por nível, tema e situação, além de paginação.
- **Dicionário Ao Vivo (`#/en/dictionary`)**: consulta em tempo real com definições, fonética IPA, sinônimos, exemplos e **pronúncia garantida** (áudio MP3 da API quando disponível ou síntese Web Speech API em modo normal/lento).
- **Ferramenta Lupa e Acessibilidade**:
  - **Modo Lupa**: modal de ampliação ajustável (`1.6x` a `5.0x`) com decomposição caractere por caractere para Chinês e Coreano, além de botões de áudio normal e lento.
  - **Controle de Fonte (`A-` / `A+`)**: ajuste manual da escala das palavras nativas (`85%` a `180%`), salvo localmente.
  - **Tema Escuro como padrão**: interface já abre em modo escuro com alternância claro/escuro salva localmente.
- **Web App Instalável (PWA)**: `manifest.json`, ícones PNG (`192x192` e `512x512`) e `sw.js` para instalar no celular ou desktop.
  - **Ler mais devagar**: botão dedicado de leitura lenta (`0.55x` / `0.7x`) em lições, diálogos, flashcards, lupa e dicionário.
- **Laboratório Ampliado (`#/en/lab`)**: **3.873 itens** distribuídos em `lab_en.json` (868), `lab_zh.json` (847), `lab_ko.json` (1.431 — incluindo 399 sílabas Hangul e 1.000+ com batchim) e `lab_fr.json` (727), com busca, filtros por categoria, paginação, áudio normal/lento e lupa.
- **Laboratório Clássico (`#/en/lab`)**: 4 tons + lousa de caligrafia Hanzi (ZH), montador de sílabas Hangul + lousa (KO) e fonética/verbos (EN/FR).
- **Flashcards SRS (`#/en/flashcards`)**: repetição espaçada com atalhos (`Espaço` vira, `A` ouve normal, `S` ouve lento).
- **Quiz Arena (`#/en/quiz`)**: Múltipla Escolha, Desafio de Escuta e Montar Frases.
- **Configurações (`#/settings`)**: velocidade de voz (`0.5x` a `1.2x`), tema escuro, escala de fonte, SFX, meta diária e exportação/importação de backup JSON.
- **Favicon SVG** e ícones via **Google Fonts Material Symbols Rounded** (sem emojis).

## APIs e Repositórios Gratuitos / Open Source Utilizados

A plataforma utiliza exclusivamente serviços gratuitos, públicos e sem necessidade de chave de API (com fallback local e cache em `localStorage`/`Map`):

1. **Free Dictionary API (`dictionaryapi.dev`)**
   - Endpoint: `https://api.dictionaryapi.dev/api/v2/entries/en/{word}`
   - Uso: definições detalhadas em inglês, transcrição fonética (IPA), sinônimos, frases de exemplo e **arquivos de áudio MP3 de pronúncia**.
   - Licença / Fonte: projeto open source baseado em dados do Wiktionary ([github.com/meetDeveloper/freeDictionaryAPI](https://github.com/meetDeveloper/freeDictionaryAPI)).

2. **FreeDictionaryAPI.com (Wiktionary / `wiktextract`)**
   - Endpoint: `https://freedictionaryapi.com/api/v1/entries/{lang}/{word}`
   - Uso: dicionário multilíngue para **Inglês (`en`), Chinês (`zh`), Coreano (`ko`) e Francês (`fr`)** com definições, pronúncias e link para a página original no Wiktionary.
   - Dados: Wiktionary (CC BY-SA 4.0) extraído via `wiktextract`.

3. **Datamuse API**
   - Endpoint: `https://api.datamuse.com/words?ml={word}&max=8`
   - Uso: palavras relacionadas e sinônimos contextuais para enriquecer o estudo de vocabulário em inglês (até 100.000 requisições/dia gratuitas sem chave).

4. **MyMemory Translated API**
   - Endpoint: `https://api.mymemory.translated.net/get?q={text}&langpair={from}|{to}`
   - Uso: tradução rápida para português (`pt-BR`) de termos pesquisados no dicionário em EN, ZH, KO e FR.

5. **Web Speech API — Síntese & Reconhecimento de Voz (Nativa do Navegador)**
   - Uso: garantia de pronúncia em **todos os 4 idiomas** (`en-US`, `zh-CN`, `ko-KR`, `fr-FR`) mesmo offline ou quando a API externa não retornar áudio MP3, com suporte a velocidade ajustável e modo lento.

6. **Google Fonts & Material Symbols Rounded**
   - Fontes: `Inter`, `Noto Sans SC` (chinês simplificado), `Noto Sans KR` (coreano) e `Material Symbols Rounded` para todos os ícones da interface.

7. **Referências Open Source Recomendadas para Expansão Futura**
   - **CC-CEDICT** (dicionário chinês–inglês com Pinyin, licença CC BY-SA 3.0)
   - **Tatoeba Corpus** ([tatoeba.org](https://tatoeba.org)) — base colaborativa aberta de frases e traduções em centenas de idiomas (CC BY).

> **Observação de atribuição:** Os dados retornados por FreeDictionaryAPI.com e dictionaryapi.dev derivam do **Wiktionary** (CC BY-SA 4.0). A interface exibe links diretos para as páginas de origem sempre que fornecidos.

## Estrutura do projeto

```text
poliglota-studio/
├── .github/workflows/pages.yml
├── .nojekyll
├── favicon.svg
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── app.js
│   ├── router.js
│   ├── state.js
│   ├── audio.js
│   ├── dictionary.js
│   ├── ui.js
│   ├── views/
│   │   ├── dashboard.js
│   │   ├── language.js
│   │   ├── roadmap.js
│   │   ├── conversation.js
│   │   ├── unit.js
│   │   ├── dialogues.js
│   │   ├── dictionary.js
│   │   ├── lab.js
│   │   ├── flashcards.js
│   │   ├── quiz.js
│   │   ├── progress.js
│   │   └── settings.js
│   └── data/
│       ├── en.json
│       ├── zh.json
│       ├── ko.json
│       └── fr.json
└── README.md
```

## Como publicar no GitHub Pages com Actions

1. Extraia o conteúdo do `.zip` em um repositório no GitHub (garanta que `index.html`, `favicon.svg` e `.github/` fiquem na raiz).
2. Envie os arquivos para a branch `main` (ou `master`).
3. No repositório, acesse **Settings → Pages**.
4. Em **Build and deployment → Source**, selecione **GitHub Actions**.
5. O workflow `.github/workflows/pages.yml` será executado automaticamente e publicará o site.

## Como executar localmente

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.
