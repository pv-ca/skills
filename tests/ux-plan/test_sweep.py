"""Tests skills/ux-plan/scripts/sweep.py on an invented product. Usage: python3 tests/ux-plan/test_sweep.py"""
import json, subprocess, sys, tempfile
from pathlib import Path

SW = Path(__file__).resolve().parents[2] / 'skills/ux-plan/scripts/sweep.py'
d = Path(tempfile.mkdtemp())
(d / 'app').mkdir()
(d / 'app/node_modules').mkdir()
(d / 'app/node_modules/x.js').write_text('throw new Error("third party")\n')
(d / 'app/shop.js').write_text('''const MAX_ITEMS = 5;
if (cart.length > MAX_ITEMS) {
  throw new Error("too many");
}
setTimeout(sendReceipt, 8000);
await db.orders.delete(id);
order.status = "closed";
const color = "#400";
''')
(d / 'app/Order.php').write_text('''<?php
if ($order->paid) {
    abort(422, 'Already paid');
}
$rules = ['name' => 'required|max:80'];
''')
(d / 'app/data.json').write_text(json.dumps([{'name': 'a' * (60 if i == 3 else 5), 'phone': '' if i < 4 else '119', 'state': 'ok' if i % 2 else 'error', 'token': 'a-real-secret-' + 'x' * 30 + str(i), 'items': [{'q': 1}] * (9 if i == 0 else 1)} for i in range(20)]))
(d / 'app/broken.json').write_text('{')


def run(*a):
    r = subprocess.run([sys.executable, str(SW), *map(str, a)], capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


code, listed = run('list', d / 'app')
assert code == 0, listed
for want in ('MAX_ITEMS = 5', 'if (cart.length > MAX_ITEMS) { → throw', 'setTimeout(sendReceipt', 'orders.delete(id)', 'status = "closed"', "abort(422, 'Already paid')", 'required|max:80',
            'phone | empty in 4 of 20', 'longest: ', '60 letters', 'ok 10', 'up to 9 in the list'):
    assert want in listed, (want, listed)
assert 'a-real-secret' not in listed, listed
assert 'third party' not in listed and '#400' not in listed, listed
ids = [x.split()[0] for x in listed.splitlines() if x[:1] in 'RCLDS' and x[1:2].isdigit()]
assert len(ids) == len(set(ids)) >= 9 and 'S8' in ids

(d / 'items.txt').write_text(listed)
(d / 'plan.md').write_text('# Plan\n\nThe cart **warns before** the sixth item.\nA receipt that fails returns to the top.\n')
lines = [f'{i}{" stop" if i[0] == "R" else ""} "warns before the sixth item"' for i in ids] + ['A1 buy x40 tells nobody "warns before the sixth item"', 'P1 clerk: “a receipt that fails returns”']


def check(ls, *more):
    (d / 'settled.txt').write_text('\n'.join(ls))
    return run('check', d / 'items.txt', d / 'settled.txt', d / 'plan.md', *more)


code, s = check(lines)
assert code == 0 and '\nOK' in s, s
code, s = check(lines[1:])
assert code == 1 and ids[0] + ' ' in s.split('NOT SETTLED')[1], s
code, s = check(lines[:-1])
assert code == 1 and 'no person listed' in s, s
code, s = check([ids[0] + ' "this is not in the plan"'] + lines[1:])
assert code == 1 and 'WORDS NOT FOUND' in s, s
code, s = check([ids[0] + ' will think'] + lines[1:])
assert code == 1, 'an item with neither words of the plan nor a reason is not settled'
assert 'MOST DONE: A1 buy x40' in check(lines)[1]
for bad in ('A1 buy "warns before the sixth item"', 'A1 buy x40 "warns before the sixth item"', 'A1 buy tells the clerk "warns before the sixth item"'):
    code, s = check([x for x in lines if x[0] != 'A'] + [bad])
    assert code == 1 and 'NO TAG' in s, s
code, s = check([x.replace(' stop', '') for x in lines])
assert code == 1 and 'NO TAG' in s, s
code, s = check([x.replace(' stop "', ' "stop ') for x in lines])
assert code == 1, 'a tag inside the quotes does not count'
r = [i for i in ids if i[0] == 'R']
code, s = check([x for x in lines if x[0] != 'R'] + [f'{r[0]}-{r[-1]} out: another screen handles it'])
assert code == 0 and 'LEFT OUT' in s, s
code, s = check(lines, '--words', '5')
assert code == 1 and 'TOO LONG' in s, s
for bad, why in {
    f'{r[0]} "********"': 'quotes left empty',
    f'{r[0]} "check out: this is not in the plan"': 'out: inside the quotes',
    f'{r[0]} will see later out: some other day': 'out: in the middle of the line',
    f'{r[0]}-C3 "warns before the sixth item"': 'a range that mixes letters',
    f'{r[0]}-{r[0][0]}4 "warns before the sixth item"': 'more than three items settled in one line',
}.items():
    code, s = check([bad] + lines[1:])
    assert code == 1, (why, s)
code, s = check([x for x in lines if x[0] != 'A'] + ['A1 out: nobody does anything here'])
assert code == 1 and 'no act listed' in s, s
(d / 'items.txt').write_text(listed + '\nX1 same rule in two places\n')
code, s = check(lines)
assert code == 1 and 'X1 same rule' in s, 'an item added by hand counts too'

e = d / 'odd'
e.mkdir()
(e / 'null.csv').write_bytes(b'a,b\n1,\x00\xff\n')
(e / 'huge.csv').write_text('a,b\n1,' + 'x' * 200_000 + '\n')
(e / 'empty.csv').write_text('')
(e / 'empty.json').write_text('')
(e / 'deep.json').write_text('[' * 100_000 + ']' * 100_000)
(e / 'missing.csv').write_text('name,city\n' + 'ana\n' * 5 + 'bea,Oslo,extra\n')
(e / 'lines.jsonl').write_text('{"a": [[1, 2], [3]]}\n' * 6)
(e / 'binary.js').write_bytes(bytes(range(256)) * 20)
(e / 'secrets.json').write_text(json.dumps([{'senha': 'abc123' if i % 2 else 'xyz789', 'privateKey': f'-----BEGIN-{i}-' + 'k' * 40, 'access_key': 'reused-1' if i % 2 else 'reused-2'} for i in range(12)]))
(e / 'secrets.py').write_text('API_TOKEN = 987654321\nif api_key == "sk_live_123":\n    raise Error()\nclient.delete(url, token="sk_live_456")\n')
code, s = run('list', e)
assert code == 0, s[-500:]
assert 'city | empty in 5 of 6' in s, s
for secret in ('abc123', 'xyz789', 'BEGIN', 'reused-', '987654321', 'sk_live'):
    assert secret not in s, (secret, s)
(d / 'outside.js').write_text('if (a) {\n  b();\n}\nsetTimeout(c, 8000);\n')
assert 'if (a)' not in run('list', d / 'outside.js')[1], 'a line after the block is not its condition'
print('sweep: ok')
