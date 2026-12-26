"""Tests skills/ux-journey/scripts/journey.py on an invented account. Usage: python3 tests/ux-journey/test_journey.py"""
import subprocess
import sys
import tempfile
from pathlib import Path

J = Path(__file__).resolve().parents[2] / "skills/ux-journey/scripts/journey.py"
d = Path(tempfile.mkdtemp())
(d / "account.md").write_text("""# Almost a title
The shop splits the PDF by person. Almost everyone has a phone.
1. The clerk prints the receipt.
- Not every customer comes back.
The accountant stays outside.
""", encoding="utf-8")
(d / "proposal.md").write_text("""The receipt arrives **by phone**. With no answer in three days, the month closes.
Whoever has no phone signs at the counter. The accountant goes on as before.
""", encoding="utf-8")
GOOD = """T1 | clerk | prints the receipt | gone: the person opens it on the phone
T2 | customer | signs | stays: it is the act itself
N1 | system | sends the receipt | when the file arrives | T1
N2 | customer | signs | when the message arrives | T2
N3 | clerk | calls who has no phone | two days before | new: nobody else knows them, no data tells
W1 | N2 | the customer | three days | the month closes without it | N3, on the day before
""" + "".join(f'F{i} x | "the month closes" | out: the shop only receives\n' for i in range(1, 11)) + """R1 | "the accountant stays outside" | "the accountant goes on as before"
C1 | splits the file | exists "splits the PDF by person"
C2 | message | build
U1 | how many have no phone | one in ten | above that, a shared device | ask the clerk
H1 "signs at the counter"
H2 out: the receipt does not depend on coming back
"""


def run(*args):
    r = subprocess.run([sys.executable, str(J), *map(str, args)], capture_output=True, text=True)
    assert "Traceback" not in r.stderr, r.stderr
    return r.returncode, r.stdout


def check(table, *more):
    (d / "t.txt").write_text(table, encoding="utf-8")
    return run("check", d / "account.md", d / "t.txt", d / "proposal.md", *more)


out = run("list", d / "account.md")[1]
assert out.splitlines() == ["H1 Almost everyone has a phone.", "H2 - Not every customer comes back."], out
(d / "chat.md").write_text("""\"Almost everyone signs." "Others ask for paper."
[10:02] Customer A: almost nobody opened it
10:05 - Customer B: some have no phone
Customer C: sometimes the link expires
""", encoding="utf-8")
out = run("list", d / "chat.md")[1]
assert len(out.splitlines()) == 5, out  # each message is a case of its own

code, s = check(GOOD)
assert code == 0 and "1 gone, 1 stay, 0 moved to someone else, 1 new" in s and "clerk 1 to 1, customer 1 to 1" in s and "N3 clerk" in s, s
assert "not measured" in s, s
for old, new, says in (
    ("gone: the person opens it on the phone", "automated", "T1: ends in"),
    ("stays: it is the act itself", "stays: it is the act itself | extra", "T2: needs"),
    ("when the message arrives | T2", "when the message arrives | T9", "T9 is not in"),
    ("when the message arrives | T2", "when the message arrives | later", "N2: name the T"),
    ("new: nobody else knows them, no data tells", "new: needed", "N3: say why"),
    ("| the month closes without it |", "| |", "W1: needs"),
    ("two days before | new: nobody else knows them, no data tells", "two days before | T2", "N3: T2 already continues in N2"),
    ("W1 | N2", "W1 | N8", "W1: start with"),
    ("F7 x", "G7 x", "F7 cannot use the channel: missing"),
    ('F3 x | "the month closes"', 'F3 x | "nobody signs anything"', "F3: words not found"),
    ('F3 x | "the month closes"', "F3 x | will see", "F3: words not found"),
    ('"the accountant stays outside"', '"the accountant closes the payroll"', "R1: words not found in the account"),
    ('exists "splits the PDF by person"', 'exists "sends a message"', "C1: words not found in the account"),
    ("| build", "| maybe", "C2: exists"),
    ("H2 out: the receipt does not depend on coming back\n", "", "H2 not settled"),
    ("U1 |", "Z1 |", "no unknown listed"),
    ("N1 |", "T1 |", "T1: appears twice"),
    ('F3 x | "the month closes"', 'F3 x | "the month closes" | "the month closes" | extra', "F3: needs"),
    ("when the message arrives | T2", "when the message arrives | new: in place of T2, which nobody did", "T2: stays or moves, but no N continues it"),
):
    assert GOOD.count(old) == 1, old
    code, s = check(GOOD.replace(old, new))
    assert code == 1 and says in s, (says, s)
code, s = check(GOOD, "--words", "5")
assert code == 1 and "too long" in s, s
print("journey: ok")
