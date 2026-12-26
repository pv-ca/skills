#!/usr/bin/env python3
"""List the reservations in an account of a journey, then check the tables of the new one.

journey.py list ACCOUNT > hedges.txt
journey.py check ACCOUNT TABLES PROPOSAL [--words N]

Reads only. It proves that the tables are filled and that quotes exist, not that the journey is good.
"""
import re, sys
from collections import Counter
from pathlib import Path

HEDGE = re.compile(r"""\b(quase|nem\ (todo|toda|sempre|tod[oa]s)|em\ geral|geralmente|normalmente|[àa]s\ vezes|muitas\ vezes|algumas?|alguns|a\ maioria|a\ maior\ parte|outr[oa]s|
 exceto|menos\ (os|as|quem|quando)|s[óo]\ (quem|quando|se)|somente|apenas|ainda\ n[ãa]o|talvez|de\ vez\ em\ quando|raramente|poucos|poucas|parte\ d[aeo]s?|
 almost|nearly|not\ (all|every|always|everyone)|some|sometimes|usually|generally|mostly|most|often|others?|except|unless|only\ (if|when|who|those)|rarely|few|maybe|not\ yet)\b""", re.I | re.X)
FAILURES = 'no answer|does not show up|says no|has a doubt|wrong data|payment or delivery fails|cannot use the channel|out of order|two at once|leaves halfway'.split('|')
CELLS = {'T': 4, 'N': 5, 'W': 6, 'F': 3, 'R': 3, 'C': 3, 'U': 5, 'H': 1}
NEW = re.compile(r'new\s*:', re.I)
ALONE = re.compile(r'\W*(system|sistema|product|produto|app|aplicativo|automatic\w*|autom[áa]tic\w*)\b', re.I)


def plain(text):
    return re.sub(r'\s+', ' ', re.sub(r'[*_`>#]', '', text)).strip().lower()


def quotes(text):
    return [plain(q) for q in re.findall(r'["“]([^"”]+)["”]', text)]


def hedges(account):
    text = re.sub(r'\n(?=\s*([-*•>\[\"“]|\d+[.):/]|#|\n|[^\s:][^:\n]{0,40}:\s))', '\n\n', re.sub(r'(?m)^(\s*#.*)$', r'\1\n', Path(account).read_text(encoding='utf-8')))
    for block in re.split(r'\n\s*\n', text):
        if not block.lstrip().startswith('#'):
            for s in re.split(r'(?:(?<=[.!?;])|(?<=[.!?;]["”]))\s+', re.sub(r'\s+', ' ', block).strip()):
                if HEDGE.search(s):
                    yield s


def check(account, tables, proposal, limit):
    said, page = (plain(Path(p).read_text(encoding='utf-8')) for p in (account, proposal))
    rows, bad = {}, []
    for line in Path(tables).read_text(encoding='utf-8').splitlines():
        if not (m := re.match(r'\s*([TNWFRCUH])(\d+)\b\s*(.*)', line)):
            continue
        key, cells = m[1] + m[2], [c.strip() for c in m[3].strip().strip('|').split('|')]
        cells = cells if m[1] == 'H' else ['--'] + (cells[1:] if m[1] == 'F' and len(cells) == 3 else cells)
        if key in rows:
            bad.append(f'{key}: appears twice')
        elif len(cells) != CELLS[m[1]] or not all(len(c) > 1 for c in cells):
            bad.append(f'{key}: needs {CELLS[m[1]] - (m[1] != "H")} filled cells')
        rows[key] = cells
    group = lambda k: {i: c for i, c in rows.items() if i[0] == k and len(c) == CELLS[k]}

    def found(key, cell, where, name):
        qs = quotes(cell)
        if not qs or any(len(q) < 8 or q not in where for q in qs):
            bad.append(f'{key}: words not found in the {name}: {cell[:120]}')

    def settled(key, cell):
        if not re.match(r'out:\s*\S.{7,}', cell):
            found(key, cell, page, 'proposal')

    gone, stays, moves = [], [], []
    for k, c in group('T').items():
        m = re.match(r'(gone|stays|moves)\s*:\s*(\S.{3,})', c[3], re.I)
        if not m:
            bad.append(f'{k}: ends in "gone: reason", "moves: who" or "stays: why"')
        else:
            {'gone': gone, 'stays': stays, 'moves': moves}[m[1].lower()].append(k)
    added, work, taken = [], Counter(), {}
    for k, c in group('N').items():
        old = [] if NEW.match(c[4]) else re.findall(r'\bT\d+\b', c[4])  # a T named inside a reason is not continued by it
        if not ALONE.match(c[1]):
            work[c[1]] += 1
            if NEW.match(c[4]):
                added.append(f'{k} {c[1]}: {c[2]}')
                if len(c[4]) < 25:
                    bad.append(f'{k}: say why no event, default or existing step can do it')
            elif not old:
                bad.append(f'{k}: name the T it replaces, or "new: why nothing else can do it"')
            elif again := [t for t in old if t in taken]:
                bad.append(f'{k}: {again[0]} already continues in {taken[again[0]]}; a second act of a person is "new: why"')
            taken.update({t: k for t in old if t not in taken})
        bad += [f'{k}: {t} is not in the tables' for t in old if t not in rows]
    kept = {t for c in group('N').values() if not NEW.match(c[4]) for t in re.findall(r'\bT\d+\b', c[4])}
    bad += [f'{t}: stays or moves, but no N continues it' for t in stays + moves if t not in kept]
    for k, c in group('W').items():
        if not (n := re.search(r'\bN\d+\b', c[1])) or n[0] not in rows:
            bad.append(f'{k}: start with the N that waits')
    for i, name in enumerate(FAILURES, 1):
        if f'F{i}' not in rows:
            bad.append(f'F{i} {name}: missing')
    for k, c in group('F').items():
        for cell in c[1:]:
            settled(k, cell)
    for k, c in group('R').items():
        found(k, c[1], said, 'account')
        found(k, c[2], page, 'proposal')
    for k, c in group('C').items():
        if re.match(r'exists\b', c[2], re.I):
            found(k, c[2], said, 'account')
        elif not re.match(r'(build\b|unverified\s*:\s*\S.{5,})', c[2], re.I):
            bad.append(f'{k}: exists "words of the account", build, or "unverified: what to do without it"')
    for i, s in enumerate(hedges(account), 1):
        if f'H{i}' not in rows:
            bad.append(f'H{i} not settled: {s[:160]}')
    for k, c in group('H').items():
        settled(k, c[0])
    bad += [f'no {name} listed ({k})' for k, name in (('T', 'step of today'), ('N', 'new step'), ('W', 'wait'), ('R', 'rule'), ('C', 'ability'), ('U', 'unknown')) if not group(k)]
    words = len(Path(proposal).read_text(encoding='utf-8').split())
    if limit and words > limit:
        bad.append(f'too long: {words} words, limit {limit}')
    if bad:
        print(f'TO FIX: {len(bad)}\n' + '\n'.join(bad) + '\n')
    print(f'STEPS OF PEOPLE: {len(gone)} gone, {len(stays)} stay, {len(moves)} moved to someone else, {len(added)} new')
    before = Counter(c[1] for c in group('T').values())
    print('ACTS PER PERSON, today and in the new path (counted from your own tables, not measured: keep it out of the proposal): ' +', '.join(f'{who} {before[who]} to {work[who]}' for who in {**before, **work}))
    if len(stays) > len(gone):
        print('MORE STAYS THAN GOES: of each one that stays, would the result be the same without it? does somebody or something already know the answer?')
    if added:
        print('NEW CHORES (a default, an event or a step they already do would be better):\n' + '\n'.join(added))
    print(f'\n{"NOT DONE" if bad else "OK"}: {words} words')
    return not bad


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) == 2 and a[0] == 'list':
        for i, s in enumerate(hedges(a[1]), 1):
            print(f'H{i} {s}')
    elif a[:1] == ['check'] and (len(a) == 4 or len(a) == 6 and a[4] == '--words'):
        sys.exit(not check(*a[1:4], int(a[5]) if len(a) == 6 else 0))
    else:
        sys.exit(__doc__)
