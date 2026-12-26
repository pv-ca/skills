# ux-critique

It uses your screen the way a hurried person would, with awkward data, and tells you what hurts, worst first.

## What it does

Reading the code hides what a newcomer trips over, and only looking hides what breaks in use. So two reviewers work at the same time:

1. **One never sees the code.** It opens the product cold and writes down where it got lost, what is missing and what the words promise.
2. **The other attacks.** It lists every area, every number and every promise on the screen, then does things twice, out of order, with an empty list, with a seven-word name, after going back, and recounts each total.
3. **A program measures** what eyes miss: labels, contrast, focus, clicks that change nothing. It refuses to finish while a planned check has no result.
4. **Each finding is reproduced** before it enters the report, with how to see it and one fix.

It also answers a different question, "what is missing from this product?". Then it reads what customers said, counts in the records where people stop, and only after that compares with the code.

It does not change your product unless you ask.

## When to reach for it

Type `/ux-critique` with the address or the file, who uses it and what for.

| You have | Use |
| --- | --- |
| A screen, page or app that exists, and you want to know what is wrong or missing | `ux-critique` |
| A screen that does not exist yet, or will be redone | [ux-plan](../ux-plan/) |
| People who get stuck or forgotten between one step and the next | [ux-journey](../ux-journey/) |

## Example

You type:

```text
/ux-critique desk.html is the prototype of the screen volunteers use on Saturdays at the desk of a tool library, on an old laptop and sometimes on a phone. What is wrong with it?
```

You get a report back. Three pieces of it (full output in [example.md](example.md)):

> **Not ready for the Saturday desk.** A volunteer can return a tool and find a member. But the money is wrong in two ways: the fee total never goes down, and in some time zones it charges a day too much.
>
> **3. "Reminder sent to Greta Lind" is shown for people nothing can be sent to.**
> - Greta, Dario and Bruno have no e-mail address, yet every Remind says "sent".
>
> **4. A double-tap returns two tools.**
> - Return removes its row, and the next row slides under the finger.

## It's working if

- The first lines say whether the person can do what they came for, and what to fix first.
- Each finding tells you how to see it yourself in a few clicks.
- It names the areas it did not look at.
- It is not working if you get praise, a score, or advice that would fit any product.

## Limits and setup

To use the screen it needs Node and [Playwright](https://playwright.dev) in any project on your computer; without them it reads the code and says so. A full critique is slow and uses a lot of tokens, because it really uses the product. It cannot replace watching real people.

## Tests

[evals.json](evals.json) holds the cases. Run them with `python3 scripts/eval.py ux-critique`. The program has its own test, `node tests/ux-critique/probe.test.cjs <folder with Playwright>`, from a clone of the collection.

Before publishing, in a blind test on four screens with hidden defects, two runs each and a model as the judge, the skill scored 474 points and plain Claude 335; the skill reported no false defect and plain Claude one. Two earlier versions had failed that kind of test, and small fixes came after it. For "what is missing", tested on one real app against what its team built in the following weeks, it found as many flows as plain Claude (15 of 22 on average, two runs each). What it adds there is the order, the proof and the numbers, not more flows.

## Credits

Some of the hard data it tries (real field limits, awkward values, zero, one and one page plus one) was inspired by the skills of [Emil Kowalski](https://github.com/emilkowalski/skills) and [Batuhan Karasakal](https://github.com/batuhankarasakal/Skills), both MIT, and rewritten here.
