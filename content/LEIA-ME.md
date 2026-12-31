# Conteúdo das lições

Cada arquivo `.txt` é um nível. As lições são geradas com `python3 scripts/build_course.py`
(precisa de `pip install pypinyin`), que cria `js/data/course_*.json` com o pinyin e a romanização.

```
%A1                                     nível
#comer|Comer e beber|restaurant|Café…   unidade: id | título | ícone (Material Symbols) | descrição
@Um café, por favor|Atendente|2|Dica    lição: título | com quem se fala | quem começa (1 = aluno, 2 = outra pessoa) | dica de inglês
Oi!|Hi!|Bonjour !|你好！|안녕하세요!|¡Hola!   fala: português | inglês | francês | chinês | coreano | espanhol
=café|coffee|café|咖啡|커피|café               palavra-chave, na mesma ordem
```

As falas se alternam entre as duas pessoas. Acrescente lições novas sempre no fim da unidade,
porque o progresso dos alunos é guardado pela posição da lição.
Depois rode `node scripts/check.mjs` para conferir tudo.
