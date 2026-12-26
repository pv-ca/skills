# ux-journey

It redesigns the whole path to get something done, so that nobody gets lost between two steps and nobody gets a new chore.

## What it does

A first idea for a better process usually fixes the complaint and quietly creates work: register the reason, check the list, call whoever is late. This skill works against that:

1. **It lists what your account says**, including the "almost everyone" and "sometimes" that hide the people a quick proposal forgets.
2. **It fills five tables:** every act of today, the new path, every wait, ten ways it can fail on both sides, and what the new path counts on.
3. **It cuts the new chores.** Each one has to survive the question of whether a default, an event or an existing step could do it.
4. **A program refuses the gaps** before the proposal is accepted: a step nobody accounts for, a wait with no way out, words that are not in your account.

You get the proposal: the new path step by step, the exact messages, what to build, and the smallest part to do first. It works for a process with no software at all.

## When to reach for it

Type `/ux-journey` and tell how it works today, who takes part and where people disappear. Messages, notes and counts help.

| You have | Use |
| --- | --- |
| People who wait, forget, give up or get chased between steps | `ux-journey` |
| One screen to decide | [ux-plan](../ux-plan/) |
| A screen that exists and may be wrong | [ux-critique](../ux-critique/) |

## Example

You type:

```text
/ux-journey path.md tells how a member borrows a tool from our library today. Too many reservations are never picked up. Redesign the path.
```

You get a whole proposal back. Three pieces of it (full output in [example.md](example.md)):

> A reservation now lasts until the desk closes on the next Saturday, not 48 hours. Today the 48 hours end on Tuesday or Wednesday for a Sunday or Monday reservation, days before anyone can collect.
>
> If the member does not come, at 12:30 the hold ends by itself: the tool is back on the list and the member can reserve again, with no fee and no mark.
>
> "Your [tool] is waiting for you on Saturday [date]. The desk is open from 9 to 12. If you can't come, cancel it in My tools on the site so someone else can have it."

## It's working if

- Every step says who does it, what starts it and what happens when nobody answers.
- The people who cannot use the main path have one of their own.
- The messages are written out, ready to send.
- It is not working if somebody ends up with more to do and the proposal does not say so.

## Limits

The program proves that the tables are filled and that the quotes exist, not that the path is good. Its count of acts per person comes from the agent's own tables: it is not a measurement.

## Tests

[evals.json](evals.json) holds the cases. Run them with `python3 scripts/eval.py ux-journey`. The program has its own test, `python3 tests/ux-journey/test_journey.py`, from a clone of the collection.

Before publishing, in a blind test on three written cases with a model as the judge, the proposals with the skill scored 77.5 and those of plain Claude 64. Most of the gain was in creating fewer new steps for people (22 against 39); in foreseeing failures the two were close. Small fixes came after that test.
