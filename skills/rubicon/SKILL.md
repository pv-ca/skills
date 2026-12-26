---
name: rubicon
description: "Council for a hard decision: gathers the facts, has opposed lenses argue for different options, checks the claims the answer rests on, and returns one short verdict that commits. Use when the user types /rubicon, asks for a debate or a council, or is stuck between options that are costly to undo (contract, price, hire, launch, career, architecture). Not for looking up a fact, open brainstorming, or reviewing code."
---

# Rubicon

A council that decides. It exists because one mind answering a dilemma settles on the first sensible-sounding
answer and then collects reasons for it. The council buys three things: real opposition, checked facts, and a
verdict someone can act on. If a step below is not buying one of those for the case at hand, skip it.

You are the chair. You read, ask, check and write the verdict. The council never edits project files, sends
messages or carries out the decision.

## 1. Is this a decision?

Take the first line that fits, even when the user typed `/rubicon` or asked for a debate:

- **A fact** ("is this image AI-made?"): look it up and answer.
- **Ideas** (names, slogans, features): a debate produces arguments about ideas, not good ideas. Read what the thing
  is, generate many in clearly different styles, and kill the ones that fail the checks this kind of idea has (for a
  name: said aloud it sounds like no swear word or slang, a web search finds no product of the same kind using it, the
  exact name is free on at least one domain the user would accept). Hand over the ten best survivors now, grouped by
  style, in plain words, with what was and was not checked, and ask which one the
  user likes most and which least: a reaction to real examples steers the next batch better than any question asked
  before it. Offer the council for choosing among finalists.
- **Cheap and easy to undo**: at most 60 words: what to do, one reason, and that the council is not worth it here.
- **Costly to undo, or the user asks for the council**: go on.

## 2. The case file

An answer without the person's situation is generic advice, however good the debate. So before any lens speaks:

1. Look up what can be looked up: the files of the project the decision belongs to and, when it is about the
   user's own life or work, any profile their agent instructions (`CLAUDE.md`, `AGENTS.md`) point to. A profile goes
   stale, so look for the newest record too (last minutes, last plan, last result). Read only what the decision needs.
2. Ask what is left, at most three questions in one message, and only when the answer could flip the verdict.
   If the user cannot answer now, write the assumption down and go on.
3. Write `case.md` in a temporary folder outside the project: the user's words verbatim, the decision and its
   deadline, the real options (always including what happens if the user does nothing, and a third way if the choice
   looks like a false either/or), the facts with where each came from and its date, and the open unknowns. Leave your
   own opinion out, because every lens reads this file and would drift toward it. If you may not write files, keep the
   case in your notes and go on without mentioning it.

## 3. Openings, opposed by design

Lenses run by similar models agree with each other unless the setup prevents it, and then the debate only polishes
an answer nobody questioned. So assign the sides:

- One **advocate per real option** (two or three), each through the lens that suits that option best.
- One **Contrarian** against the option most people would pick at first sight: it is a year later, that choice went
  badly, tell how it happened.
- Add a lens only when its question matters here; it gets that question to answer instead of a side. Briefs and when
  to call each: [references/lenses.md](references/lenses.md).

Three to five lenses. **By default write the openings yourself**, one after another in a file beside `case.md`, finishing
each before starting the next and holding its side to the end. In a small blind test this tied with separate agents and
cost less. Use **separate agents** when the user asks for them ("with agents", "full council"): start all in one
message, each with a fresh context (in Claude Code, `general-purpose` on `sonnet`), each prompt holding the path of
`case.md`, the lens brief copied from `lenses.md` and its side or question. The Outsider only works as an agent,
because you already know the case.

Either way, every opening follows this:

> Make the strongest honest case for your side. Use only facts from the case file or that
> you checked; mark anything else as a guess. Do not propose "test first" unless testing is your assigned side. At
> most 250 words, in this order: (1) the case; (2) the claim a critic would attack first, because the case sinks if it
> is false (never a sum everyone accepts), and what settles it: a law, a file, a public page; if nobody can know it
> yet, the break-even: how long, how much or how often it must hold for your side to win; (3) stepping out of the
> role: name the option in the case file you would really pick for this person, and why in one sentence. Read-only:
> edit nothing, send nothing, download nothing.

## 4. Check, then clash

1. List the claims the openings rest on. Check each one that could flip the verdict: redo the arithmetic, open the
   file, find the primary source. Mark it true, false or not knowable now. This step changes verdicts more often than
   the arguing does, so spend the effort here.
2. If two sides are still standing, run **one** exchange. Each of the two gets the other's case and the check results
   and answers in at most 120 words: concede, narrow the claim, or hold it with a fact the other side ignored.
   A reply with no new fact or calculation changes nothing.
3. If only one side is standing, ask yourself what fact would make it wrong, and check that fact: every lens picking it
   out of role is not proof. If it holds, skip the exchange, write the verdict and say it was not close, with the fact
   that decided it. Do not manufacture a doubt.

Weigh arguments by the facts under them, never by how many lenses said the same thing.

## 5. The verdict

Write to someone who did not watch the debate, at most 350 words. A long verdict is one nobody acts on, so each part
has its own limit:

- **Decision:** what to do, in one sentence that commits, as if it had to be decided today.
- **Why:** two or three reasons, at most two sentences each, on a checked fact or a calculation shown.
- **Best argument against:** the strongest one still standing, and why it lost, in two sentences.
- **Changes my mind:** the one fact or number that would flip the decision. One sentence, never a list.
- **First step:** one concrete action small enough to start today, in one or two sentences. If the chosen option can still be lost (a deadline,
  a rule, a registration window), say which and when.
- **Confidence:** high, medium or low, and what I could not check, in one or two sentences.

"Test it first" is a verdict only when the test is cheaper than being wrong and its answer arrives before the deadline.
Even then, say which option wins if no test were possible. "It depends" is not a verdict.

Before sending, compare every number, date, name and statement about the user with its source. A caveat travels with its
figure. Cut what has no source; mark an estimate as a guess.

Then count the words with a command (`wc -w <<'EOF'` with the verdict needs no file): past 350, cut the weakest reason
and every aside, and count again. When no command may run, aim for 250, because a count by eye comes out too low.

Keep the machinery out: no lens names, step numbers, model names, jargon, or notes on files, commands, length or how
the debate was run. If the decision is something the user has not seen before, show one concrete example of it. If you
added a number yourself, say so.

## Afterwards

- Answer follow-up questions directly, without reconvening.
- When new facts arrive, update `case.md` and redo only what they touch.
- If the same question comes back unchanged, the last answer did not help: ask what was missing.
- Save a record only when asked: one file, verdict first, then the openings, the checks, the exchange and a date to look
  again at how it turned out.
