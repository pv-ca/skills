# ux-plan

It decides what a screen has to do before anyone draws it, and finds what you forgot to ask for.

## What it does

A request says what its author remembers. What hurts people is usually elsewhere: a rule the server enforces, something that expires an hour later, a record nobody thought about.

1. **A program sweeps the product** and lists what the code refuses, what expires, what gets deleted, and the empty and extreme values in the records.
2. **The agent adds what a program cannot see:** everything people do from this screen, how often, and who else needs to know.
3. **It settles each item** with a decision, or with a reason to leave it out.
4. **It writes one page of decisions:** what is seen first, the exact messages, what each person can do, what fails and how it comes back, what has to be built, and five to ten checks that pass or fail.

The program refuses the page while an item has no answer.

## When to reach for it

Type `/ux-plan` with what the screen is for. It is most useful on a product that already has code and records.

| You have | Use |
| --- | --- |
| A new screen or form, or one to redo | `ux-plan` |
| A path with waiting, messages or other people in the middle | [ux-journey](../ux-journey/) |
| A screen that exists, and you want its defects | [ux-critique](../ux-critique/) |

For moving a button or changing a word, just ask for it. When you redo a screen that people already use, run `ux-critique` on it too: in one real use it caught five things the plan had missed.

## Example

You type:

```text
/ux-plan Plan the screen the volunteer uses to take a tool back. The code, the records and the messages from members are in this folder.
```

You get a whole page back. Three pieces of it (full output in [example.md](example.md)):

> **"Do not lend" in a note does nothing.** The hedge trimmer noted "broken switch, do not lend" on 7 Nov. It was followed by 3 more hedge trimmer loans [...]
>
> Condition now decides the tool's status.
>
> "Returned. M12 owes 21 and is blocked from reserving until 2 is paid."

## It's working if

- Each line says what the screen shows, does, prevents or says, so that nobody has to ask.
- It tells you where your request does not fit the product.
- What does not exist yet is marked "to build" or "assumed".
- It is not working if you read topics ("handle errors") instead of decisions.

## Tests

[evals.json](evals.json) holds the cases. Run them with `python3 scripts/eval.py ux-plan`. The program has its own test, `python3 tests/ux-plan/test_sweep.py`, from a clone of the collection.

Before publishing, in a blind test on four cases with a model as the judge, the plans with the skill scored 858 and those of plain Claude 641.5. Invented or wrong statements were about the same: 4.5 with the skill, 4 without. Small fixes came after that test.
