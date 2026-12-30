# PoliGlota Studio v4.0

Plataforma web gratuita, **offline-first** e instalável (PWA) para aprender **Inglês (`en`)**, **Chinês Mandarim (`zh`)**, **Coreano (`ko`)** e **Francês (`fr`)**.

## Novidades da v4.0

- **100% Offline-First**: CSS próprio sem dependência de Tailwind CDN e `sw.js` fazendo cache completo de HTML, CSS, JS, ícones e todos os arquivos `js/data/*.json`.
- **Rádios Online & Mídia (`#/media`)**: player ao vivo com **Radio Browser API** (sem chave de API) focado em músicas em inglês, notícias e estações em FR/KO/ZH, além de mini-player persistente no rodapé e curadoria de canais de áudio e vídeo.
- **Leituras Graduadas & Falsos Cognatos (`#/:lang/readings`)**: textos A1–B2 onde clicar em qualquer palavra abre a **Lupa** com tradução ao vivo.
- **Simulados de Certificações (`#/:lang/exams`)**: **IELTS/TOEFL (EN)**, **HSK 1–3 (ZH)**, **TOPIK I (KO)** e **DELF A1–B2 (FR)** com explicações comentadas.
- **Repetição Espaçada Real (SM-2)**: flashcards com notas **Errei / Difícil / Bom / Fácil**, cálculo de intervalo/facilidade e contador de cards pendentes no painel.
- **Laboratório Unificado (3.779 itens)**: alfabeto, fonética/IPA, Pinyin e tons, radicais Kangxi, Hangul Jamo, blocos CVC, batchim, conjugações, prefixos/sufixos e **ordem animada de traços Hanzi** (`hanzi-writer@3.7.3`) + quadro de caligrafia.
- **Conversação por Voz (4.800 variações)**: 10 cenários x 120 variações por idioma com **feedback palavra por palavra** (verde/âmbar), filtros (Todas / Pendentes / Concluídas), "Ir para #", **Modo Desafio (ocultar dica)** e progresso salvo.
- **Quiz Arena (4 modos)**: Múltipla Escolha, Escuta, **Cloze (lacuna)** e **Ditado** (áudio lento + digitação).
- **Configurações de Voz & Sotaque**: seletor **en-US / en-GB** e **fr-FR / fr-CA**, detector de pacotes de voz instalados, tema escuro padrão, escala `A-/A+`, backup/restauração JSON e gráfico de consistência XP de 7 dias + conquistas.

## Como publicar no GitHub Pages

O repositório já inclui `.github/workflows/pages.yml`, `.nojekyll` e licença **MIT**. Em **Settings > Pages**, selecione **GitHub Actions** como fonte.

## Licença

MIT
