# PoliGlota Studio

Aprenda **inglês, espanhol, francês, chinês e coreano** conversando. Grátis, sem cadastro, funciona sem internet e instala como aplicativo.

Abrir: https://iagolirapasssos.github.io/PoliGlota-Studio/

## O que tem

- **217 lições por idioma, do A1 ao C1.** São 200 novas, em 20 assuntos (café, viagem, saúde, trabalho, entrevistas, negociação...), mais os 14 módulos e os 3 diálogos da versão 4.
- **Lição guiada em quatro passos:** ouvir a conversa, aprender as palavras, treinar e conversar.
- **Conversa em turnos.** O app fala, o microfone abre na sua vez e a conversa segue sozinha. Dá para falar, montar a frase ou digitar, e trocar de papel.
- **Correção tolerante:** aceita contrações, números falados e pequenas trocas, e mostra só o que faltou.
- **Poliglota:** escolha de 2 a 5 línguas e estude a mesma conversa em todas ao mesmo tempo, com treinos misturados e uma conversa que troca de língua.
- **Minhas lições:** crie ou cole suas conversas, abra de um arquivo e compartilhe por link.
- **Notas:** cada pessoa dá de 1 a 5 estrelas para as lições e os módulos que fez, e todos veem a média. Sem cadastro.
- **Acessibilidade:** tamanho e espaçamento do texto, alto contraste, uso sem microfone ou sem som, mais tempo para falar, menos movimento, teclado e leitor de tela.
- **Praticar:** treino rápido, revisão espaçada, letras e sons, leituras, simulados, dicionário, rádios e vídeos.

O progresso fica só no aparelho. As notas são a exceção: são públicas e anônimas, e podem ser desligadas em Ajustes. Quem usava a versão 4 mantém o que já tinha feito.

A conversa por voz usa o reconhecimento do navegador, que funciona melhor no Chrome e no Edge e costuma precisar de internet. Sem ele, as outras formas de responder continuam disponíveis.

## Aplicativos

Windows, Linux, Mac e Android em https://iagolirapasssos.github.io/PoliGlota-Studio/#/apps. No iPhone, o app se instala pelo Safari. São as mesmas telas do site, com a voz do próprio aparelho.

| Pasta | O que é |
| --- | --- |
| `android/`, `ios/` | projetos do Capacitor 9 (`npm run www && npx cap sync`, com Node 24) |
| `desktop/` | Electron (`cd desktop && npm install && npm start`) |
| `js/native.js` | liga a voz e o microfone do celular ao app |

Os aplicativos são assinados por Francisco Iago Lira Passos. A assinatura é criada uma vez, com `scripts/criar-assinatura.sh`, e fica só no computador dele e nos segredos do repositório.

Para lançar uma versão nova: `npm version minor` e push na `main`. O workflow `apps.yml` monta, assina, cria a tag e publica o lançamento, e a página de download passa a mostrar os arquivos novos. Sem a assinatura nos segredos, ele monta só para teste e não lança nada.

O certificado é próprio, não comprado. Por isso o Windows e o Mac mostram um aviso na primeira abertura, e o arquivo do iPhone só instala depois de assinado com uma conta de desenvolvedor da Apple. Nos aplicativos de computador não há reconhecimento de voz, porque o do Chrome depende de um serviço do Google.

## Acrescentar lições ao curso

O conteúdo fica em `content/*.txt`, com o formato explicado em [content/LEIA-ME.md](content/LEIA-ME.md).

```bash
pip install pypinyin
python3 scripts/build_course.py   # gera js/data/course_*.json
npm install && npm test           # confere tudo
```

Ao mudar arquivos do app, troque o número de `VERSION` em `sw.js` para quem já instalou receber a novidade.

## Notas das lições

As notas usam a mesma rede do [Sigilo](https://github.com/iagolirapasssos/sigilo): retransmissores públicos Nostr, sem servidor próprio. Cada nota é um evento público (tipo 30078) assinado por uma chave gerada no aparelho, diferente para cada lição, então as notas de uma pessoa não podem ser ligadas entre si. A nota nova substitui a antiga, e as dadas sem internet são enviadas depois.

Como não há cadastro, alguém mal-intencionado pode criar várias chaves e inflar uma nota. Trate a média como opinião, não como votação.

`js/vendor/nostr.js` é gerado com `node scripts/build_nostr.mjs`.

## Estrutura

| Pasta | O que guarda |
| --- | --- |
| `content/` | Texto das lições nos cinco níveis |
| `js/views/` | Telas |
| `js/chat.js`, `js/speech.js`, `js/compare.js` | Conversa, voz e correção |
| `js/ratings.js`, `js/nostr.js` | Notas e rede |
| `js/data/` | Dados gerados e material de consulta |
| `scripts/`, `tests/` | Gerador do curso e testes |

Não há etapa de montagem: `python3 -m http.server` na pasta já abre o app. O site é atualizado pelo workflow `pages.yml` a cada mudança na `main`.

## Licença

Grátis para uso não comercial, pela [PolyForm Noncommercial 1.0.0](LICENSE): estudo, uso pessoal, pesquisa, escolas e outras instituições de ensino, ONGs e órgãos públicos podem usar, mudar e compartilhar. Para uso comercial, peça autorização ao autor, [Francisco Iago Lira Passos](https://github.com/iagolirapasssos).

As versões até a 5.3.0 foram lançadas com a licença MIT e continuam com ela.

Partes de terceiros mantêm as próprias licenças: `js/vendor/nostr.js` reúne nostr-tools (Unlicense), @noble/curves, @noble/hashes e @scure/base (MIT, © Paul Miller). Fontes em [fonts/LICENCAS.md](fonts/LICENCAS.md). Traços do chinês: [Hanzi Writer](https://hanziwriter.org) (MIT).
