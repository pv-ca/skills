#!/usr/bin/env python3
"""List what a product refuses, delays, destroys and stores oddly, then check that a plan settled each item.

sweep.py list PATH... > items.txt                   PATH: the code and record files (or folders) behind the screen
sweep.py check items.txt settled.txt PLAN [--words N]

Reads only. It finds candidates by pattern, so it misses rules written in unusual ways.
"""
import csv, json, re, sys
from collections import Counter
from pathlib import Path

CODE = set('.py .js .mjs .cjs .jsx .ts .tsx .php .rb .go .java .kt .cs .rs .ex .html .vue .svelte .sql'.split())
SKIP = {'node_modules', 'vendor', '.git', 'dist', 'build', '.venv', '__pycache__', 'coverage'}
SECRET = re.compile(r'senha|passw|secret|token|segredo|chave|key|hash', re.I)  # never print these values
SECRET_VALUE = re.compile(r'((?:' + SECRET.pattern + r')\w*[\x22\x27\]]*\s*(?:=>|[=!]=+|=|:)\s*)([\x22\x27][^\x22\x27]*[\x22\x27]|\d+)', re.I)
GROUPS = [  # the first that matches takes the line
    ('L', 'LOSES: deletes, ends or overwrites', r'\bdelete\b|(?<!classList)\.remove\(|\.pop\(|\bdel\s|\bdestroy|\bunlink|\btruncate|\.clear\(|\brevoke|\b(apagar|excluir|remover|encerrar|cancelar)\b|\bcancel\w*\(|(status|state|situacao|estado)[\x22\x27\]]*\s*=(?!=)\s*[\x22\x27]'),
    ('C', 'CLOCK: expires, waits, or happens after the answer', r'timedelta|settimeout|setinterval|expir|\bvenc|deadline|time_?out|\bttl\b|schedul|\bcron|queue|\bfila\b|retry|tentativa|thread|timer\(|dispatch\(|(add|sub)(hours|days|minutes)|\b(hours|days|minutes|horas|dias|minutos)\s*='),
    ('R', 'REFUSES: says no, or sets a limit', r'\braise\b|\bthrow\b|\babort\w*\(|\breject|\bdeny|forbid|unauthori|\binvalid|\brequired\b|max_?length|\bmax:\d|\bdisabled\b|(?<![\w.#])4(00|01|03|04|09|10|13|22|23|29)(?!\w)|^\s*(const |final |static |public )*[A-Z][A-Z0-9_]{2,}\s*=\s*\d'),
]


ALWAYS = [  # no code shows these: they are asked of every screen
    'the data takes long, or does not load',
    'each kind of empty: nothing yet, nothing matches, all done',
    'the action fails or gets no answer: what is kept, and whether trying again does it twice',
    'the same record open twice: two tabs, two people, a second click',
    'the person leaves halfway, or comes back another day',
    'the longest value and the longest list on a small phone',
    'keyboard and screen reader: where focus goes after opening, closing, saving and an error',
    'something the request takes for granted and the product cannot do',
]


def files(paths):
    for p in paths:
        if not p or not (p := Path(p)).exists():
            sys.exit(f'not found: {p}')
        for f in sorted(p.rglob('*')) if p.is_dir() else [p]:
            if f.is_file() and not SKIP & set(f.relative_to(p).parts) and '.min.' not in f.name:
                yield f


def code(f, found):
    lines = f.read_text(encoding='utf-8', errors='replace').splitlines()
    last = {}
    for i, line in enumerate(lines):
        text = line.strip()
        if len(line) > 400 or re.match(r'(import|from|use)\b|#|//|/?\*|<!--', text):
            continue
        for key, _, pattern in GROUPS:
            if re.search(pattern, line, re.I if key != 'R' else 0):
                why = ''
                for above in map(str.strip, reversed(lines[max(i - 3, 0):i])):
                    if re.match(r'(\}\s*)?(else\s*)?(if|elif|unless|when|case)\b', above):
                        why = above
                    if why or re.match(r'\}|end\b', above):  # a closed block says nothing about this line
                        break
                text = (why + ' → ' if why and not text.startswith('if') else '') + text
                if last.get(key, -9) >= i - 1:  # next to the previous one: same item
                    found[key][-1][1] += ' / ' + line.strip()
                else:
                    found[key].append([f'{f.name}:{i + 1}', text])
                last[key] = i
                break


def flat(value, path=''):
    if isinstance(value, dict):
        for k, v in value.items():
            yield from flat(v, f'{path}.{k}' if path else str(k))
    else:
        yield path, value
        if isinstance(value, list):
            for v in value:
                if isinstance(v, dict):
                    yield from flat(v, path + '[]')


def rows(f):
    text = f.read_text(encoding='utf-8', errors='replace')
    if f.suffix == '.csv':
        return list(csv.DictReader(text.splitlines()))
    data = [json.loads(x) for x in text.splitlines() if x.strip()] if f.suffix == '.jsonl' else json.loads(text)
    data = list(data.values()) if isinstance(data, dict) else data
    return [x for x in data if isinstance(x, dict)] if isinstance(data, list) else []


def records(f, found):
    try:
        data = rows(f)
    except (ValueError, csv.Error, RecursionError):
        print(f'not read: {f}', file=sys.stderr)
        return
    fields = {}
    for r in data:
        for k, v in flat(r):
            fields.setdefault(k, []).append(v)
    for k, vs in fields.items() if len(data) > 4 else ():
        empty = sum(v in (None, '', []) for v in vs) + (max(0, len(data) - len(vs)) if '[]' not in k else 0)
        full = [v for v in vs if v not in (None, '', [])]
        said = []
        if full and empty:
            said.append(f'empty in {empty} of {empty + len(full)}')
        words = [v for v in full if isinstance(v, str)]
        if words and max(map(len, words)) >= 30 and not SECRET.search(k):
            said.append('longest: ' + ' | '.join(f'{len(v)} letters "{v[:70]}"' for v in sorted(set(words), key=lambda v: (len(v), v))[-2:]))
        kinds = Counter(map(str, full)) if all(isinstance(v, (str, bool)) for v in full) and not SECRET.search(k) else {}
        if 1 < len(kinds) <= 10 and len(full) > 3 * len(kinds):
            said.append(', '.join(f'{v} {n}' for v, n in kinds.most_common()))
        sizes = [len(v) for v in full if isinstance(v, list)]
        if sizes and max(sizes) > 3:
            said.append(f'up to {max(sizes)} in the list, usually {sorted(sizes)[len(sizes) // 2]}')
        if said:
            found['D'].append([f'{f.name} {k}', '; '.join(said)])


def listing(paths):
    found = {k: [] for k in 'RCLD'}
    for f in files(paths):
        if f.suffix in CODE:
            code(f, found)
        elif f.suffix in {'.json', '.jsonl', '.csv'}:
            records(f, found)
    titles = {k: t for k, t, _ in GROUPS} | {'D': 'DATA: empty, extreme and repeated values'}
    for k in 'RCLD':
        print(f'\n{titles[k]}')
        for i, (where, text) in enumerate(found[k], 1):
            print(f'{k}{i} {where} | {SECRET_VALUE.sub(r"\1…", text)[:260] if k != "D" else text[:260]}')
    print('\nSTATES: asked of every screen')
    for i, text in enumerate(ALWAYS, 1):
        print(f'S{i} {text}')


def plain(text):
    return re.sub(r'\s+', ' ', re.sub(r'[*_`]', '', text)).strip().lower()


def check(items, settled, plan, limit):
    text = Path(plan).read_text(encoding='utf-8')
    page, wanted = plain(text), {}
    for line in Path(items).read_text(encoding='utf-8').splitlines():
        if m := re.match(r'([A-Z]\d+) (.*)', line):
            wanted[m[1]] = m[2]
    done, inside, wrong, out, untagged, counts = set(), set(), [], [], [], {}
    for line in Path(settled).read_text(encoding='utf-8').splitlines():
        m = re.match(r'\W*([A-Z])(\d+)(?:\s*-\s*\1?(\d+))?\b\W*?(\s.*)', line)
        if not m:
            continue
        ids = {f'{m[1]}{n}' for n in range(int(m[2]), int(m[3] or m[2]) + 1)}
        quotes = [plain(q) for q in re.findall(r'["“]([^"”]+)["”]', m[4])]
        if re.match(r'\W*out:\s*\S.{7,}', re.sub(r'["“][^"”]*["”]', '', m[4])):
            out.append(line.strip()[:200])
        elif not quotes or len(ids) > 3 or any(len(q) < 8 or q not in page for q in quotes):
            wrong.append(line.strip()[:200])
            continue
        else:
            inside |= ids
            said = re.sub(r'["“][^"”]*["”]', '', m[4])
            if m[1] == 'R' and not re.search(r'\b(stop|later|exception)\b', said):
                untagged.append(line.strip()[:200])
            if m[1] == 'A':
                if not (n := re.search(r'\bx(\d+|\?)', said)) or not re.search(r'\btells\s+\w', said):
                    untagged.append(line.strip()[:200])
                elif n[1] != '?':
                    counts[f'{m[1]}{m[2]}{said[:60].rstrip()}'] = int(n[1])
        done |= ids
    missing = [f'{k} {v[:160]}' for k, v in wanted.items() if k not in done]
    missing += [f'{k}: no {what} listed' for k, what in (('A', 'act'), ('P', 'person')) if not any(d[0] == k for d in inside)]
    words = len(text.split())
    for title, xs in (('NOT SETTLED', missing), ('WORDS NOT FOUND IN THE PLAN, or more than 3 items settled in one line', wrong), ('NO TAG: R needs stop, later or exception; A needs xCOUNT (or x?) and tells WHO (or tells nobody)', untagged), ('LEFT OUT (does anyone lose money, data or access, or get misled? then it goes in)', out)):
        if xs:
            print(f'\n{title}: {len(xs)}\n' + '\n'.join(xs))
    if limit and words > limit:
        print(f'\nTOO LONG: {words} words, limit {limit}')
    if counts:
        print(f'\nMOST DONE: {max(counts, key=counts.get)}. Is it the main act of the page?')
    ok = not missing and not wrong and not untagged and not (limit and words > limit)
    print(f'\n{"OK" if ok else "NOT DONE"}: {len(done)} settled, {len(out)} lines left out, {words} words')
    return ok


if __name__ == '__main__':
    args = sys.argv[1:]
    if len(args) > 1 and args[0] == 'list':
        listing(args[1:])
    elif len(args) in (4, 6) and args[0] == 'check' and (len(args) == 4 or args[4] == '--words'):
        sys.exit(not check(*args[1:4], int(args[5]) if len(args) == 6 else 0))
    else:
        sys.exit(__doc__)
