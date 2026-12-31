#!/usr/bin/env python3
"""Gera js/data/course_{en,fr,zh,ko,es}.json a partir de content/*.txt.

Uso:  pip install pypinyin && python3 scripts/build_course.py

Formato dos arquivos em content/ (veja content/LEIA-ME.md):
  %A1                                  nível
  #id|Título|ícone|Descrição           unidade
  @Título|Outra pessoa|1 ou 2|Dica     lição (1 = o aluno começa; 2 = a outra pessoa começa)
  pt|en|fr|zh|ko|es                    fala (as pessoas se alternam)
  =pt|en|fr|zh|ko|es                   palavra-chave
"""
import json, pathlib, re, sys
from pypinyin import lazy_pinyin, Style

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANGS = ['en', 'fr', 'zh', 'ko', 'es']

# ---------- Coreano: romanização revisada, com as ligações de som mais comuns ----------
INI = ['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h']
MED = ['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i']
# consoante final -> (som no fim, som que fica, inicial que passa para a próxima vogal)
FIN = [('','',''),('k','','g'),('k','','kk'),('k','k','s'),('n','','n'),('n','n','j'),('n','','n'),('t','','d'),
       ('l','','r'),('k','l','g'),('m','l','m'),('l','l','b'),('l','l','s'),('l','l','t'),('l','l','p'),('l','','r'),
       ('m','','m'),('p','','b'),('p','p','s'),('t','','s'),('t','','ss'),('ng','ng',''),('t','','j'),('t','','ch'),
       ('k','','k'),('t','','t'),('p','','p'),('','','')]
H = {4+2: 'n', 15: 'l'}  # nh, lh


def romanize(text):
    out, syl = [], []
    def flush():
        res = ''
        carry = None
        for i, (a, b, c) in enumerate(syl):
            ini = INI[a] if carry is None else carry
            carry = None
            nxt = syl[i + 1] if i + 1 < len(syl) else None
            vow = MED[b]
            end, stay, move = FIN[c]
            if nxt and c:
                na = nxt[0]
                if na == 11:                                   # próxima começa com vogal
                    if c == 21:
                        end = 'ng'
                    elif c in (7, 25) and nxt[1] == 20:        # ㄷ/ㅌ + 이
                        end, carry = '', 'j' if c == 7 else 'ch'
                    elif c == 27:
                        end = ''
                    else:
                        end, carry = stay, move
                elif c in (27, 6, 15) and na in (0, 3, 12):    # ㅎ + ㄱㄷㅈ
                    end = '' if c == 27 else H[c]
                    carry = {0: 'k', 3: 't', 12: 'ch'}[na]
                elif na == 18 and end in ('k', 't', 'p'):      # + ㅎ
                    carry = {'k': 'k', 't': 'ch' if c in (22,) else 't', 'p': 'p'}[end]
                    end = ''
                elif na in (2, 6):                             # nasalização
                    end = {'k': 'ng', 't': 'n', 'p': 'm'}.get(end, end)
                    if c == 27: end = 'n'
                    if end == 'l' and na == 2: carry = 'l'
                elif na == 5:                                  # + ㄹ
                    if end in ('l', 'n'): end, carry = 'l', 'l'
                    elif end in ('m', 'ng'): carry = 'n'
                    elif end in ('k', 'p', 't'): end, carry = {'k': 'ng', 'p': 'm', 't': 'n'}[end], 'n'
            if not nxt and c == 27: end = ''
            res += ini + vow + end
        out.append(res)
        syl.clear()
    for ch in text:
        o = ord(ch) - 0xAC00
        if 0 <= o < 11172:
            syl.append((o // 588, o % 588 // 28, o % 28))
        else:
            if syl: flush()
            out.append(ch)
    if syl: flush()
    return ''.join(out)


PUNCT = str.maketrans('，。？！、：；“”', ',.?!,:;""')
FIX_PINYIN = {'谁': 'shéi'}

def pinyin(text):
    parts = lazy_pinyin(text, style=Style.TONE)
    s = ' '.join(parts).translate(PUNCT)
    s = re.sub(r'\s+([,.?!:;])', r'\1', s)
    return s[:1].upper() + s[1:]


def roman(lang, s):
    if lang == 'zh': return pinyin(s)
    if lang == 'ko': return romanize(s)
    return ''


def parse():
    level, units, unit, lesson = None, [], None, None
    for f in sorted((ROOT / 'content').glob('*.txt')):
        for n, raw in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
            line = raw.strip()
            if not line: continue
            where = f'{f.name}:{n}'
            head, body = line[0], line[1:].split('|')
            if head == '%': level = line[1:]
            elif head == '#':
                assert len(body) == 4, where
                unit = dict(id=body[0], level=level, title=body[1], icon=body[2], desc=body[3], lessons=[])
                units.append(unit)
            elif head == '@':
                assert len(body) == 4 and body[2] in '12', where
                lesson = dict(id=f"{unit['id']}-{len(unit['lessons']) + 1}", title=body[0], other=body[1],
                              first='me' if body[2] == '1' else 'other', tip=body[3], lines=[], vocab=[])
                unit['lessons'].append(lesson)
            else:
                cells = body if head == '=' else line.split('|')
                assert len(cells) == 6 and all(c.strip() for c in cells), where
                lesson['vocab' if head == '=' else 'lines'].append([c.strip() for c in cells])
    return units


def main():
    units = parse()
    ids = [l['id'] for u in units for l in u['lessons']]
    assert len(ids) == len(set(ids))
    for u in units:
        for l in u['lessons']:
            assert len(l['lines']) >= 4 and len(l['vocab']) >= 3, l['id']
    for li, lang in enumerate(LANGS, 1):
        data = []
        for u in units:
            cu = {**u, 'lessons': []}
            for l in u['lessons']:
                conv = lambda rows: [[r[li], roman(lang, r[li]), r[0]] for r in rows]
                item = {**l, 'lines': conv(l['lines']), 'vocab': conv(l['vocab'])}
                if lang != 'en': item.pop('tip')      # as dicas escritas são sobre o inglês
                cu['lessons'].append(item)
            data.append(cu)
        p = ROOT / 'js' / 'data' / f'course_{lang}.json'
        p.write_text(json.dumps({'units': data}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        print(p.name, len(ids), 'lições', round(p.stat().st_size / 1024), 'KB')


if __name__ == '__main__':
    main()
