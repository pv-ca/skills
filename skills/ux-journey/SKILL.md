---
name: ux-journey
description: Redesign the whole path a person takes to get something done, across screens, messages, paper, waiting and other people, so that it asks less of everyone and nobody gets lost between two steps. Use when asked to redesign, map, shorten or fix a customer journey, onboarding, process or service, or when people get stuck, forgotten or chased between steps. Not for one screen or form, or a few that one person goes through in one sitting (ux-plan), and not for critiquing a screen that exists (ux-critique).
---

# UX journey

A first proposal usually fixes the failures people complained about. It goes wrong in three quieter ways: it hands people new chores (register the reason, check the list, call whoever is late), it forgets whoever the account mentions in passing, and it counts on abilities nobody confirmed. So fill five tables, let a program refuse the gaps, and only then write the proposal from them.

Write in the user's language, in the reader's words. Keep the tables in your work folder; the reader gets only the proposal.

## 1. List what the account says

Put the account in a text file: what you were told, the messages, the records. If people can answer, ask for the last real case, start to end, and for one that did not get there. If a product keeps records of this path, count in them how many people reach each step and what those who stop have in common (read only, totals only), and put the totals in the account: the step where people disappear is often not the one they complain about.

```bash
python3 <this skill>/scripts/journey.py list ACCOUNT > hedges.txt
```

It prints the sentences with a reservation in them ("almost all", "not every", "sometimes", "others"), numbered **H**. Each one is a group or a case that a quick proposal leaves out.

## 2. Fill the tables

One file, `tables.txt`, one item per line, cells separated by `|`. Words in quotes are copied from the account or from the proposal, because the program looks for them.

```
T1 | clerk | prints each slip | gone: the person opens it on the phone
T2 | driver | collects the signature | stays: it is the act itself
T3 | clerk | checks who is missing | gone: the list closes when the last one signs
N1 | system | sends the slip | when the file arrives | T1
N2 | person | signs | when the message arrives | T2
N3 | clerk | calls who has no phone | two days before the date | new: nobody else knows them, no data tells the system
W1 | N2 | the person | three days | the slip counts as delivered and the month closes without it | N3, on the day before the date
F1 no answer | "after three days the month closes" | out: the company only receives
R1 | "the accountant stays outside" | "the accountant keeps closing the payroll"
C1 | splits the file by person | exists "separates the PDF by person"
C2 | text message | build
C3 | locks itself after a minute | unverified: the clerk closes it by hand
U1 | how many have no phone | assume one in ten | above that, a shared device comes first | ask the three foremen
H4 "whoever is hired by the day signs on paper"
H5 out: about another product
```

- **T, today:** every act of a person, waiting and remembering included. Ends in `gone:` with the event or the data that makes it unnecessary, `moves: who`, or `stays: why`. "Automated" is not a reason; find out first why the step exists, because a check that protects someone is not waste.
- **N, new path:** who (or `system`), what, what starts it, and the T it replaces, or `new:` and why no event, default or step that already exists can do it. One act of today continues as one act: if the clerk used to call once and now confirms, reminds and calls, two of those are `new:`. Use the same name for the same person in every table.
- **W, waits:** one for every N in which somebody waits for another person: for whom, until when, how the path goes on **without** the answer, and who steps in if that fails too.
- **F, failures:** the ten below, each with two cells: the side being served, then the side that serves. People design for the customer who disappears and forget the employee who does.
  1 no answer, 2 does not show up, 3 says no, 4 has a doubt, 5 wrong data, 6 payment or delivery fails, 7 cannot use the channel, 8 out of order, 9 two at once, 10 leaves halfway
- **R, rules:** each rule, limit or wish in the account, and the words of the proposal that keep it.
- **C, abilities:** everything the new path counts on. `exists` only with the words that say so.
- **U, unknown:** what holds from today, what changes with the answer, the cheapest way to find out. Never leave a point open: the builder starts tomorrow.
- **H:** what happens to that group or case.

## 3. Cut the new chores

Each `new:` line is work somebody does every time, forever. Before keeping one, try in this order: a default that applies when nobody acts; an event the product can see; one more line in a step that person already does; a chore only for the exception, never for every case. A rescue that depends on a person is worth it only where the default would hurt someone.

What cannot be undone (money, a message sent, something signed or erased) keeps one person's yes, prepared so that it takes one action.

## 4. Write the proposal

1. What changes, in two or three sentences, and who stops doing what.
2. The new path, step by step: who, what, what starts it, and what happens without an answer. Say which steps the product does alone and with which data.
3. The groups and cases that go another way.
4. The messages the path depends on, with their exact text.
5. What exists, what has to be built, and what holds until each unknown is answered.
6. What to do first: the smallest part that closes the worst gap, by hand if possible, and the number that should move.

Leave out the diagnosis the reader already gave you.

## 5. Check

```bash
python3 <this skill>/scripts/journey.py check ACCOUNT tables.txt PROPOSAL [--words LIMIT]
```

It refuses empty cells, a T nobody accounts for, words that are not where you say they are, a missing failure or reservation; and it prints how many steps left, stayed and appeared, and each person's acts before and after. Read that count as the person who does the work would: nobody's should grow without the proposal saying so and why. Done when it answers OK and you would accept the new chores yourself.
