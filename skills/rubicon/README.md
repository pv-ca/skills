# rubicon

A council for a decision that is hard to undo. It argues the options against each other, checks the facts they rest on, and gives you one answer.

## What it does

Ask one mind about a dilemma and it tends to settle on the first sensible answer and then collect reasons for it. `/rubicon` works against that in four steps:

1. **It learns your situation.** It reads the files the decision depends on and asks at most three questions, only when an answer could change the verdict.
2. **It argues every side.** Each real option gets the strongest honest case someone could make for it, and the option most people would pick gets an attack: it is a year later and it went badly, so how did it happen?
3. **It checks before it judges.** Every claim that could flip the answer is looked up or recalculated, and marked true, false or impossible to know now.
4. **It commits.** You get a verdict of up to 350 words: what to do, why, the best argument against it, the one fact that would change the answer, a first step for today, and how sure it is.

It never carries out the decision, sends a message or edits your project.

Not everything deserves a council. A question of fact gets looked up, a choice that is cheap to undo gets a two-line answer, and a request for ideas gets a list of ideas.

## When to reach for it

Type `/rubicon` with the decision, or ask for a council or a debate. Good cases are a contract, a price, a hire, a launch date, a career move, or an architecture you will live with for years. Put in the numbers you have and the date you must answer by.

| You have | Use |
| --- | --- |
| A choice between options that is costly to undo | `rubicon` |
| A task you can already describe | [expert](../expert/) |
| A task with open decisions, and you want a plan | [expert-plan](../expert-plan/) |

By default one agent writes all the sides, one after another. Say "with agents" and each side gets its own agent, which costs more.

## Example

You type:

```text
We're two developers with a 9-year-old PHP app that brings in all our revenue. One of us wants to rewrite it in Go over six months, the other wants to keep fixing it piece by piece. We keep going around in circles. Have a council debate it and give us one answer.
```

You get back (shortened; full output in [example.md](example.md)):

> **Decision:** Don't rewrite it all in Go. Keep the PHP app and improve it piece by piece, but with a plan. [...]
>
> **Best argument against:** Fixing piece by piece can drag on for years and leave a codebase that is never clean. It loses because a rewrite carries the same risk, plus a six-month stretch in which nothing improves for customers.
>
> **Changes my mind:** If moving to a supported PHP version takes more than about two months of one person's time, the code is worse than I assume, and replacing it part by part in Go becomes the cheaper path.
>
> **First step:** This week, find out which PHP version you run. [...]

## It's working if

- The first line tells you what to do, and the verdict never says "it depends".
- The reasons rest on your numbers or on something it looked up, with the calculation shown.
- It names one fact that would change the answer, and says what it could not check.
- It is not working if you get a list of pros and cons, a transcript of the debate, or a council for something you could undo tomorrow.

## Tests

[evals.json](evals.json) holds the cases: an exclusivity offer, a rewrite two developers disagree on, a choice too cheap for a council, and two requests that must not start it. Run them with `python3 scripts/eval.py rubicon`. The last result is in [CHANGELOG.md](../../CHANGELOG.md).

The skill asks for up to 350 words. In the last runs, which allow no commands and so no word count, the four debate answers had between 316 and 412.

Before publishing, a blind test on two decisions, one run each with a model as the judge, ranked the answers with the skill above plain Claude in both. One agent writing all the sides tied with separate agents, which is why it is the default. That is a small test: it does not show that the debate adds something beyond checking the facts.
