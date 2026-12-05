# expert-plan

Answer a few rounds of questions, get back a plan written to a top professional's standard.

This skill merges [grilling](https://github.com/mattpocock/skills) by Matt Pocock, which asks questions in rounds, with [expert](../expert/) from this collection, which writes the plan. See [Credits](#credits).

<p align="center">
  <img src="../../docs/expert-plan/how-it-works.png" width="100%" alt="How expert-plan works: you describe a task and add /expert-plan; it asks numbered questions, each with a recommended answer; after your answers it writes a plan, shown here with done when, external check, likely failure and first step.">
</p>

## What it does

Add `/expert-plan` to a task and the agent holds off on the work. First it asks you questions, then it writes a plan, then it starts the work.

The questions come in rounds. Each round holds every question that can be asked right now, so nothing depends on an answer you have not given yet. Every question is numbered and comes with:

- what your answer changes in the plan, so you can see why it is being asked;
- a recommended answer, saying what it rests on, so "yes" is a complete reply.

The agent looks up the facts it can find in your files or tools, and you make the decisions. The questions cover the things plans often fail on: what "done" means, who has to carry the work out, how long comparable work took people you know, what would make it fail, and when you would stop.

It writes the plan as soon as you answer the last round, then starts carrying it out. The plan is one prompt, so you can also copy it into another session. It names the field whose standard applies and answers nine lines for it: done when, expert moves, raw material, methods, external check, likely failure, off the table, not checked, and first step. Claims it did not verify are marked as such.

The plan sets a higher standard for the job you described, within the same goal and scope, and adds no deliverables.

## When to reach for it

Use it before work where starting in the wrong direction is expensive and part of what matters is still only in your head: a code migration, a product launch, a course, a large purchase, a study plan.

| You have | Use |
| --- | --- |
| A task you can already describe well | [expert](../expert/): rewrites it right away, no questions |
| A task with open decisions | `expert-plan` |
| An idea to pressure-test, with no plan wanted at the end | Matt Pocock's [grilling](https://github.com/mattpocock/skills) |
| A one-line fix | Nothing: just ask for it |

## Install

With the [`skills` CLI](https://github.com/vercel-labs/skills), which works with most agents:

```bash
npx skills add pv-ca/skills --skill expert-plan
```

To update: `npx skills update`. Other ways to install are in the [collection's README](../../README.md#install). It works on its own, with nothing to set up.

## How to use it

1. Type your task and add `/expert-plan` anywhere in the message, usually at the end. A message holding only `/expert-plan` plans your previous request. Attach the files that matter.
2. Answer by number: `1: yes. 2: no, the deadline is in March. 3: I don't know.` Or `yes to all`, which accepts every recommendation, defaults included.
3. When you answer the last round (the one that asks how the work could fail), it writes the plan and starts the work in the same reply, beginning with the plan's first step. It still asks before an action that needs your OK, such as deleting data or publishing.
4. Read the plan as it starts. If something is wrong, say so: it follows the corrected plan. To run the plan elsewhere instead, say so in your answer to the last round.

To get a good plan:

- Push back when a recommendation is wrong. If you answer "yes to all" every round without reading, the agent ends up making your decisions.
- Say "I don't know" when you don't. The plan then carries an assumption that its first step checks.
- Correct a question when it misses the point. The next round is rebuilt from your answers.
- Start in a fresh conversation with plan mode off, so earlier plans do not steer the questions and the agent is not pushed to finish early.
- Use a strong model if you can choose. The quality of the questions depends on it.

## Common questions

**How many rounds will it take?** As many as there are decisions that depend on earlier answers. The last one sketches the plan and asks how it could fail, when you would stop, and what would most make it work. If you want it shorter, tell it to wrap up.

**Will it start doing the work?** No. Calling the skill asks for questions and a plan. It may read files to find facts, and it waits for your go-ahead before writing the plan.

**Can I answer in my own language?** The rounds are written to follow your language. It has been tried in English and Portuguese.

## Example

You type:

```text
I want to launch a short online photography course for beginners, my first one. /expert-plan
```

The first round asks eight numbered questions, one decision each. One of them (the whole conversation, three turns, is in [example.md](example.md)):

> **5. The last time a beginner asked you for help**
>
> Talk me through the last time a beginner asked you for help with photography: who they were, what they were stuck on, and what you did.
>
> *How this changes the plan:* A recent, concrete case sets the course topic and who it's for (for example "phone shooters who get blurry photos indoors"). No case means the plan starts by finding out what beginners actually struggle with before anything gets recorded.
>
> > **Recommended:** No recent case, because this is a neutral default. The plan then starts with five conversations with beginners.

After two rounds of answers, the next reply is the plan, which says, among other lines:

> Likely failure: from my premortem, three causes. [...] With about 150 story views, 15 sales means roughly 1 in 10 viewers buying, which is a high rate, so Instagram alone probably isn't enough and the direct DMs carry the plan. [...] Kill criterion: if by 15 February 2027 fewer than 5 people have paid, I stop and re-plan.
>
> First step: today, list everyone who DMed me a photography question in the last 6 months in the tracking sheet. Then send each one a personal DM offering a founding spot in the February cohort at $49 [...]

In the same reply it starts that step: it drafts the DMs and the tracking sheet, and leaves the sending to you.

## It's working if

- Questions arrive in numbered rounds, later ones building on your answers, and you can reply to a whole round by number.
- It does not ask what your files already answer.
- It never invents an answer for you. For a fact only you know, it recommends what you said, what it found, or a default marked as one.
- The plan appears right after the last round, with no extra "shall I write it?" turn, and its external check does not depend on you or the model saying it went well.

It is not working if the agent starts editing files before the plan is written, asks everything at once with no recommendations, or writes a plan that would read the same for any other task.

Known limits, seen in testing:

- A few numbers still bundle two decisions (5 of 80 in the last test, down from 35 of 83). Answer each part, for example `14: 2027-01-15, and 50 signups`.
- A few recommendations still add a choice the question did not ask ("one person does it, with you as the decider"). Accept only the part you want.
- "Yes to all" accepts every default. When a default is close but wrong for you, answer with the fact instead of "yes": the rounds do not ask about what a default already covers, so a fact you leave out does not reach the plan.
- In 2 of 30 test runs the reply came in Portuguese to an English message. If that happens, ask for English.

## Tests

[evals.json](evals.json) holds the cases: a first round over a real file, a first round in Portuguese, the last round, the plan right after the last round, a plan from finished rounds, and a question about planning that must not fire the skill. Run them with `python3 scripts/eval.py expert-plan`. Results are in [CHANGELOG.md](../../CHANGELOG.md).

## Credits

The rounds of questions come from the `grilling` skill by [Matt Pocock](https://github.com/mattpocock/skills) (MIT, [notice](THIRD-PARTY.md)). The plan format comes from [expert](../expert/), inspired by a prompt shared by Felix Rieseberg and DannyMac180's `be-ambitious` skill. The questioning also draws on assumption mapping (Bland and Osterwalder), value of information (Howard), asking about past behavior (Fitzpatrick), *Decision Quality* (Spetzler, Winter and Meyer), reversibility and kill criteria (Annie Duke), the outside view (Kahneman and Lovallo) and the premortem (Gary Klein).
