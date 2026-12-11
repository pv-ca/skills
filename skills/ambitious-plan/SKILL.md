---
name: ambitious-plan
description: >
  Interview the user in rounds of numbered questions, then hand back a 10x to
  100x more ambitious plan for any project (software, product, business,
  research, operations or craft). Shows the conventional baseline beside
  genuinely distinct leaps and at most one disciplined scope change, pairs
  every target with a hard invariant and check-first verification, and stops
  after printing the plan. USE WHEN: /ambitious-plan, "plan this ambitiously",
  "help me build a 10x plan", "rethink this plan from scratch with me". NOT
  FOR: one-shot prompt rewrites without rounds (use expert), planning at the
  usual expert bar (use expert-plan), or trivial one-line edits.
metadata:
  internal: true
---

# Ambitious plan

Standalone ambitious variant of `expert-plan` for any domain. The rounds adapt
`grilling` by Matt Pocock (github.com/mattpocock/skills, MIT). The nine-line
plan builds on `expert` (from Felix Rieseberg's prompt). The escalation model
draws on Addy Osmani's "Your Ambition is your Agent's Bottleneck", Lauren
Tan's (@poteto) "your prompts should feel a little delusional", and
DannyMac180's `be-delusional` and `move-37` (github.com/DannyMac180/skills,
MIT; see `THIRD-PARTY.md`). When `expert-plan` changes its shared interview or
plan rules, check whether the change belongs here too.

## Input and early exit

The task is the whole message containing `/ambitious-plan`, wherever the tag
sits, together with anything attached to it. If the message holds only the tag,
use the user's most recent request in this conversation; if there is none, ask
for the task in one line and stop. Calling this skill requests questions and
then a plan, never immediate execution: keep all looks read-only and edit no
files. Inspect relevant files or data before Round 1 so targets start from
real baselines.

Check first whether the task has any order of magnitude to gain. For a trivial
edit (a one-line year update, a single copy fix), say in one line that there
is no 10x to gain here, skip the rounds, and offer to do the task directly.

## Ambition, discipline, and calibration

Humans (anchored on manual time) and models (trained on cautious text) both
default to polite 2x upgrades. Break that dual conservatism with five rules:

- **Visible contrast in plain language.** In Round 1, show the conventional
  baseline beside genuinely distinct 10x to 100x options so timidity cannot
  hide. Speak in plain everyday words throughout the rounds: never leak
  internal terms from this file ("tame ceiling", "move the machines",
  "build-to-learn", "honest floor", "divide-by-30", "direct-move trap") into
  messages to the user.
- **Four escalation moves** (pick one or two that fit):
  1. **Metric leap (10x to 100x):** push a real numeric metric (latency, cost,
     error rate, throughput, manual steps) far past incremental tuning.
  2. **Radical subtraction (50%+ cut):** deliver the required outcome with
     half the code, steps, layers, pages, or meetings.
  3. **Total systematization or proof:** cover every historical failure, case,
     endpoint, or input class, or prove/fuzz implicit invariants instead of
     spot-checking one case.
  4. **Reframe the plan or contract:** eliminate a whole artifact or layer,
     change the contract so the expensive requirement vanishes, or compress
     the feedback loop 10x (for example, test 5 to 8 cheap prototypes in a
     kill funnel instead of debating one spec).
- **Controlled scope (three verbs):**
  1. **Reframing the plan** for the same goal is encouraged.
  2. **Changing the goal or adding a deliverable:** offer at most **one**
     scope-change option across the round (and include at most one approved
     scope change in the plan), placed in its own numbered option during the
     rounds. Never add unapproved deliverables to the final plan.
  3. **Pay for every addition:** an added deliverable must either pay with a
     **named subtraction** from the original plan, or be framed as a bounded
     experiment with all three: an upfront success metric, a **relative**
     default kill deadline (such as "30 days after launch, marked default",
     never a fabricated calendar date), and a bounded blast radius. Permanent
     additions state their upkeep cost: building is cheap, maintaining
     promises is not.
- **Target, invariant, check-first.** Pair every escalated target with one
  **hard invariant** (what must stay strictly true so the work cannot cut
  corners) and build or run verification **before** the main work. Set the
  target to the hardest version this plan can actually verify; lower the
  target until checks keep up and name what check unlocks the next zero.
- **Non-software calibration:**
  - **Compress only agent work and inherited process.** Biology, learning,
    physical curing or firing, and third parties are real constraints.
  - **Slow or costly real-world checks:** when true validation takes weeks
    (a market, an exam, a kiln), make the ambitious leap a **10x faster
    feedback loop** (cheap pilot, test batch, rubric, real proxy) rather than
    an uncheckable outcome claim.
  - **No invented multipliers:** without a real numeric metric, use a
    universal quantifier ("every", "all") or a real judge, never a made-up
    multiplier ("100x more engaging").

## Part 1: the rounds

Map the task as a **design tree** and sort decisions into **given** (already
settled: skip, keep the user's wording), **focus** (must decide now: these are
the rounds) and **deferred** (can wait for execution: name in the plan, skip
asking). A hope outside the user's control is an assumption to test, not a
given.

Before Round 1, rank what the plan takes for granted by importance and
evidence, and do quick read-only lookups to measure current baselines. Cap
Round 1 at **4 to 6 numbered questions** covering only the highest-leverage
open decisions:

1. **Purpose:** the decision or change the work must cause (skip only if
   already explicit in the prompt).
2. **Key choice (direction and target):** read
   [`references/alternatives.md`](references/alternatives.md) before drafting
   its options. Show the conventional baseline beside two or three mutually
   exclusive options (at least one that eliminates a layer/artifact or changes
   the contract outside the baseline's mechanism family, and at most one
   paid scope-change option), and recommend one. If Step 1 of
   `alternatives.md` finds a fixed deterministic contract where the
   conventional implementation dominates, skip items 4 and 5 below and ask
   only purpose plus the genuinely open contract, format, or stack gaps.
3. **Hard invariant:** one single property that must stay strictly true
   however the target is met; if two properties could conflict (for example
   exact byte equality vs. formula prefixing), state which one wins.
4. **Partial-win floor:** if reality blocks the full target, what partial
   result and verified evidence makes the user still accept the best ceiling.
5. **Outside view:** ask openly in one sentence: "How long did comparable
   past work take?" (with the default "no comparable case so the plan starts
   with no base rate"). Once answered (internally, never as a promised date
   and never on biology, physics, or third parties), divide only the
   agent-and-process portion by about 30 to sort blockers into real
   constraints (start first), inherited process (drop or question), and
   missing checks (build first).
6. **One critical fit or untouched limit** (only if it would change the plan
   now; otherwise leave for the last round or state a default).

### Question craft and single-decision check

Apply these rules to every question:

- **Ask only what changes the plan** (Howard) and **skip reversible or close
  calls** (Duke's Only-Option Test: if every option would satisfy the user,
  state a default instead of asking).
- **Force the trade-off** when ambition collides with date, budget, upkeep, or
  invariant.
- **Polarity check (decisions vs. open facts):** for every **decision**
  question, word the question so answering **"yes" accepts your
  recommendation** (test it: if "yes" rejects your recommendation, flip the
  question; never ask "Is there X?" while recommending "No"). For **open
  user-only facts and judgments** (outside view duration, premortem causes,
  backcast driver), ask an open question so the user generates their own
  answer, and put the neutral default or working assumption used under "yes
  to all" in `> **Recommended:**`.
- **One direct question per number:** write one clear asking sentence ending
  in `?`, with no `?` in the title or context, and no second ask joined by
  "and", "or", a comma, a colon, or a list. Every number, including the key
  choice, keeps all four parts: title, question, `*How this changes the
  plan:*`, and `> **Recommended:**`.
- **Clean one-sentence recommendation:** exactly one sentence stating one
  concrete pick a "yes" settles, then its basis (user answer, verified file,
  or marked default), and nothing else. Never combine two options ("A with
  B"), never add a second choice after "plus", "with", "using", a semicolon,
  or a second sentence, and never give a range ("2 to 3"). Never recommend
  "your actual figure", "the path you give", or an invented calendar date,
  duration, or user-only past fact: use a neutral default marked as one (for
  example, "no comparable case so the plan starts with no base rate, marked
  default", or "plan against only the files in this directory, marked
  default").
- **Consistent "yes to all":** read every recommendation together as if the
  user replied "yes to all". They must agree with one another (no invariant
  contradicting the target, no partial-win example referencing an unchosen
  option). Never tell the user in the closing line that certain numbers only
  they can answer.

Format each round in plain Markdown with no emoji, in the user's language
with **all labels translated** (for example in Portuguese: `*Como isso muda o
plano:*` and `> **Recomendado:**`), numbering continuously across rounds:

```
**1. <short label, no "?">**

<optional context asking for nothing> <one direct question ending in "?">

*How this changes the plan:* <if A, the plan does X; if B, it does Y; no new choice>

> **Recommended:** <one concrete pick>, because <basis or marked default>.
```

End each round with one line explaining how to answer (by number, or "yes to
all" to accept every recommendation, defaults included) and what the next turn
does.

Finding **facts** is your job (use a fresh-context subagent for wide searches
without blocking unrelated frontier questions). Making **decisions** is the
user's job.

Once purpose, direction/target, invariant, and fit are settled, the next round
is the **last round**: sketch the plan in two or three lines (assuming your
recommended picks for any choice still open), then ask openly for the
**premortem** ("Imagine the time passed and this plan failed: what plausible
causes could explain it, including ones usually left unsaid?"), a **kill
criterion** as a decision testing an early failure signal *before* the
partial-win floor ("if by <date or relative milestone> <state> is not reached,
I stop"), and openly for the **backcast** ("Imagine the work succeeded: what
single thing most made it work?"), plus only remaining blocking choices.
Before sending the last round, check the weakest link (frame, alternatives,
information, trade-offs, reasoning, commitment): if one user-owned link has
nothing behind it and would change the plan, add at most one number to this
last round. End the last round saying that your next reply will be the full
plan.

When the last round is answered, write the plan immediately in that same reply
(no turn asking whether to write it). Anything left open becomes a marked
assumption or default. Open another round only if an answer overturns the
task's premise.

## Part 2: the plan

The executing session acts on this plan without re-checking premises. Keep it
honest with three habits:

- **Specific.** Name actual files, commands, metrics, rubrics, or tools, never
  generic categories.
- **Provenance.** Mark every specific factual claim (code behavior, baseline
  number, data shape, flag, version) as `(checked: <command or file>)` or
  `(not checked: <source>)`. Run quick read-only checks before writing if not
  done yet. User-stated unmeasured facts take `(not checked: stated by me, not
  measured)`; round-accepted assumptions take `(not checked: assumed; the
  first step checks it)`. Settled user decisions take no mark. Well-known
  framework names take no mark; specific claims about them do. Any unbacked
  tool, constraint, or approach added by the planner takes
  `(default: <answer that would change it>)`.
- **Honest gaps.** Write `none` with a reason when a line does not apply, and
  `I don't know` rather than inventing a source or tool.

Restate the deliverable's noun as the verb it accomplishes (Kelley and
Littman) using the settled purpose, name **Field:** (the profession whose
standard applies), and write the nine lines once inside the plan:

1. **Done when.** The observable finished state: the escalated target stated
   explicitly against the conventional baseline (`baseline -> target`), with
   the hard invariant still holding. Put verification mechanics and the
   partial-win floor in External check, not here.
2. **Expert moves.** Two or three moves separating top-tier work from
   competent work here. Start from the outside view (base rate from the
   rounds, adjusted for what differs; say base rate is unknown if none exists)
   and name the inherited constraints dropped by the triage.
3. **Raw material.** Primary sources to start from (code, raw data, logs, full
   history, real users or samples), including the baseline measurement or
   making it part of Step 1. No open questions: state unknowns as `not
   checked` assumptions.
4. **Methods.** The chosen move and named working frameworks (with origin or
   documentation and why they beat the baseline), written as **ordered
   checkpoints and guardrails** rather than a rigid step-by-step script
   (baseline measured, check built and failing on a known bad case, check
   passing on target, each with its proving artifact). Never claim the rounds
   compared alternatives unless the input explicitly shows them; when none
   were compared in the input, state the alternatives as yours and mark the
   comparison `(default: ...)`. Name the upkeep cost of permanent escalations,
   or the upfront metric and relative kill deadline for experimental bets.
5. **External check.** Verification built before the main work and judged by
   something other than the user or model. Split parts by **risk x
   verifiability**: low-risk, easy-to-verify parts pass on automated or
   objective checks alone; high-risk, hard-to-verify parts get human judgment
   on the evidence produced. State pass criteria, fail criteria, and the
   **partial-win floor** (the evidence proving the true ceiling if the full
   target is out of reach). Runnable checks must test what matters, never a
   token proxy.
6. **Likely failure.** Start from the user's premortem and states-and-dates
   kill criterion (plus any experimental kill deadline). Add the **wall
   protocol**: if the target cannot pass the checks honestly, stop at the best
   verified result, report the evidence for the true ceiling, and classify the
   wall as `underspecified` (vague standard), `missing check` (no valid
   verification), or `hard ceiling` (clear goal and check, still out of
   reach). Never lower the bar silently.
7. **Off the table.** The hard invariant first, then untouched items with
   reasons, unapproved scope expansions, and deferred decisions with when each
   gets decided.
8. **Not checked.** Open assumptions numbered riskiest first, starting with
   whether the target is reachable. End with the one observation that would
   overturn the task's premise.
9. **First step.** **One verb and one object** on the hardest, most uncertain
   part, with no "and", "then", or comma chaining a second action (usually
   measuring the baseline, running the cheapest real test, or building the
   check that rejects a bad result).

Check every line against settled round decisions and keep the user's exact
wording for decisions they stated.

Write the plan inside a single fenced block the user can copy: one opening
paragraph stating the task, its purpose restated as a verb (in plain words
with no "Verb:" label), the escalated target, and any approved scope change
(paid subtraction or experimental kill deadline), followed by **Field:** and
the nine bold unnumbered labels (**Done when:** through **First step:**) in
the user's language. Add no extra sections (put deadlines or budgets in the
opening paragraph or Off the table).

**Voice rule (strict):** Write the entire fenced block from the user (**"I"**)
instructing the executing session (**"you"**). Example: write *"before you
change any code, run the fuzz check"* and *"report the highest verified row
count to me"*, never *"before I write any fix"*, *"my changes add"*, *"I stop
at"*, *"judges other than me"*, *"you told me"*, or *"the user said"*.

After the fenced block, write two to four bullets stating what the plan raises
10x to 100x beyond the original request (not just padded guesses) and what
remains unverified.

Stop there. Offer in one line to start the First step now; do not edit files
or start executing until the user confirms.
