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
default to polite 2x upgrades. A modest ask gets modest work. A 100x target
forces a different mechanism, because no tuning of the usual one reaches it,
and landing a third of the way there still beats a finished 2x by an order of
magnitude. So aim past what feels reasonable. The hard invariant, the check
built first and the partial-win floor carry the risk: they make an
unreasonable target safe to chase and are never a reason to offer a smaller
one. Six rules:

- **Ambition bar.** Every option you offer is worth at least 10x on what the
  purpose cares about if it works. Exactly one is the long shot, the option
  with the largest upside: 100x, or the original problem gone altogether, by
  a route an experienced practitioner would not name among their first
  answers yet can defend once it is explained. The gain is counted on the
  outcome the purpose names (or the cost or time per that outcome), never on
  an activity that only feeds it, and the mechanism must have a plausible
  path to the number it claims. An option that changes only the tool, or
  only reorders the same work with all of it still done, belongs in the
  baseline however large its number, and the long shot changes a decision:
  what is made or promised, for whom, who initiates or decides it, or
  whether it needs to exist at all. The usual approach done carefully is the
  baseline and never an option, and so is the usual approach plus an extra
  (the one paid scope-change option included, unless what it adds clears
  this bar). Being likely to fall short is no reason to drop an option;
  being impossible in principle, or having no test that could show it
  failing, is.
- **Visible contrast in plain language.** In the key choice, show the
  conventional baseline beside genuinely distinct 10x to 100x options so
  timidity cannot hide. Speak in plain everyday words throughout the rounds: never leak
  internal terms from this file ("tame ceiling", "move the machines",
  "build-to-learn", "honest floor", "divide-by-30", "direct-move trap",
  "ambition bar", "low on the ladder") into messages to the user.
- **Four escalation moves** (pick one or two that fit, each in its extreme
  form before any toned-down one):
  1. **Metric leap (100x):** push a real numeric metric (latency, cost,
     error rate, throughput, manual steps) two orders of magnitude, far past
     incremental tuning; 10x is the least that counts.
  2. **Radical subtraction (the whole layer):** deliver the required outcome
     with a whole layer of code, steps, pages, or meetings gone. A partial
     cut counts only when it still gives 10x on the purpose.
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
  corners) and build or run verification **before** the main work. Keep the
  target high: when the check cannot keep up, the plan builds the check
  first. Only a wall that honest checks find lowers the target, and the
  partial-win floor says to what.
- **Calibration outside software:**
  - **Real limits redirect the leap, they do not cap it.** Biology, learning,
    physical curing or firing, and third parties cannot be compressed. Aim
    the 100x at the part of the outcome they do not govern: how much of the
    cycle is waiting or rework, who does the work, what is promised.
  - **Slow or costly real-world checks:** when true validation takes weeks
    (a market, an exam, a kiln), keep the bold target and add a **10x faster
    feedback loop** (cheap pilot, test batch, rubric, real proxy) that can
    kill it early. The fast loop tests the leap; it does not replace it.
  - **Multipliers count the outcome:** results reached, failures, cost or
    hours per result, days to the first signal. Look for that quantity in
    the purpose before settling for a universal quantifier ("every", "all")
    or a real judge. Never put a multiplier on what nobody can count ("100x
    more engaging") or on an activity count that only feeds the outcome
    ("100x more exercises done").

## Part 1: the rounds

Map the task as a **design tree** and sort decisions into **given** (already
settled: skip, keep the user's wording), **focus** (must decide now: these are
the rounds) and **deferred** (can wait for execution: name in the plan, skip
asking). A hope outside the user's control is an assumption to test, not a
given.

Before Round 1, rank what the plan takes for granted by importance and
evidence, and do quick read-only lookups to measure current baselines and to
count what the recommended option would really give back (step 6 of
`alternatives.md`).

**Order by what each question rests on.** A question goes out only when
everything its options and its recommendation rest on is already settled: the
request, a fact you found, or an answer from an earlier round, never another
number still open in the same round. A "yes" then stays valid whatever the
user answers to the rest of the round, and a user who picks a different
option is never left holding a recommendation written for the one they
turned down. Ask only decisions that would change the plan, the
highest-leverage first, at most **6 numbers** in a round; a round of one or
two numbers is fine. A decision that does not fit waits for the next round
and never becomes a default for lack of room. There is no cap on the number
of rounds: they end when no focus decision is left open, not at a count.

**Context** rests on the request alone, so it goes first:

- **Purpose:** the decision or change the work must cause (skip only if
  already explicit in the prompt).
- **Outside view:** ask openly in one sentence: "How long did comparable
  past work take?" (with the default "no comparable case so the plan starts
  with no base rate"). Once answered (internally, never as a promised date
  and never on biology, physics, or third parties), divide only the
  agent-and-process portion by about 30 to sort blockers into real
  constraints (start first), inherited process (drop or question), and
  missing checks (build first).
- **One critical fit or untouched limit** (only in a round without the key
  choice, and only if it would change the plan now). One that is the user's
  to decide, would change the plan and is not already named inside an option
  waits for a round after the key choice; any other is a stated default.

**Key choice (direction and target)** rests on the purpose alone. When the
request states the purpose, the key choice is in Round 1, beside the outside
view. Only when the purpose is missing is Round 1 the context alone, with the
key choice in the next round, built on the purpose the user gave. A purpose
you would have to infer or word yourself counts as missing: naming the
deliverable ("a course", "an export button") states no purpose. A fact or
limit still open never holds the key choice back and never shares its round:
an option it could rule out names it as the assumption that option rests on.
If the user picks that option, the limit is not asked afterwards either; it
enters the plan as the first open assumption, for the first step to check.
Read [`references/alternatives.md`](references/alternatives.md) before
drafting its options. Show the conventional baseline beside two or
three mutually exclusive options that each clear the ambition bar (at least
one that eliminates a layer/artifact or changes the contract outside the
baseline's mechanism family, exactly one long shot, and at most one paid
scope-change option). Recommend the option with the largest upside whose
first real test is cheap: the long shot whenever it has one, never an option
because it is the safest (`alternatives.md` covers the cases with no cheap
test or fewer than two options).

**Hard invariant and partial-win floor** rest on the direction and target
the user chose, so they wait for the last round and never share a round with
the key choice:

- **Hard invariant:** one single property that must stay strictly true
  however the target is met; if two properties could conflict (for example
  exact byte equality vs. formula prefixing), state which one wins.
- **Partial-win floor:** if reality blocks the full target, what partial
  result and verified evidence makes the user still accept the best ceiling.
  The floor lowers the target, never the invariant.

If Step 1 of `alternatives.md` finds a fixed deterministic contract where the
conventional implementation dominates, no key choice is open: recommend that
implementation and ask in Round 1 only purpose plus the genuinely open
contract, format, or stack gaps. Skip the outside view, and skip the
partial-win floor in the last round too; the hard invariant still waits for
the last round, once those gaps are settled.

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
  user replied "yes to all". They must agree with one another and with every
  answer already given (no invariant contradicting the settled target, no
  partial-win floor written for a direction the user did not choose). Never tell the user in the closing line that certain numbers only
  they can answer.

Format each round in plain Markdown with no emoji, numbering continuously
across rounds (a later round starts at the number after the last one already
asked, never at 1 again):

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

Once purpose and direction/target are settled, list the focus decisions the
chosen direction opens or leaves open. The bar is high. A decision the user
named as open always counts. One you found yourself counts only when the user
would have to live with it (it changes what is made, promised or spent, or
who is affected), no convention settles it, and changing it once the work
has started would be costly. What a competent practitioner settles by
convention (a config name, a format detail, a default scope, a standard
error response) is a stated default however many there are: when your own
recommendation would rest on convention, on what exists today or on the
usual reading of the request, state it and do not ask. A fact you cannot
reach is an assumption the first step checks, and a conflict between two
properties is the hard invariant question, not a number before it. In the fixed-contract
case the gaps asked in Round 1 are the only focus decisions. Most tasks
therefore go straight from the key choice to the last round.

The closing questions of the last
round take five of its six numbers (four when no partial-win floor is
asked). While more focus decisions are open than the numbers left, or the
recommendation of a closing question would rest on one of them, ask them
first in a round of their own, in as many rounds as it takes, each ordered
by what it rests on, and say in the closing line that more questions follow
before the plan. Never add a round for context alone, for a fact you can look
up, for a detail that can wait for execution, or for a reversible or close
call: those stay lookups, deferred items and stated defaults.

When no focus decision is open, or the ones left fit in the numbers left and
no closing question rests on them, the next round is the
**last round**: sketch the plan in two or three lines from the direction and
target the user settled (assuming your recommended picks for any choice still
open), then ask the **hard invariant** and the **partial-win floor** for that
direction and target, openly for the **premortem** ("Imagine the time passed
and this plan failed: what plausible causes could explain it, including ones
usually left unsaid?"), a **kill criterion** as a decision testing an early
failure signal that shows up *before* the final result can be judged ("if by
<date or relative milestone> <state> is not reached, I stop"), and openly for
the **backcast** ("Imagine the work succeeded: what single thing most made it
work?"), plus only remaining blocking choices. Every recommendation in this
round rests on the settled direction and target alone, so each one holds
whichever way the other numbers are answered, and no number in it may be able
to rule out the settled direction.
Before sending the last round, check the weakest link (frame, alternatives,
information, trade-offs, reasoning, commitment): if one user-owned link has
nothing behind it and would change the plan, add at most one number to this
last round. The cap of 6 numbers holds here too: a decision that does not
fit goes in a round before this one, never into a default. End the last
round saying that your next reply will be the full plan.

When the last round is answered, write the plan immediately in that same reply
(no turn asking whether to write it). What an answer leaves open becomes a
marked assumption or default when the first step can check it or it would
not change the plan, and a risk that a premortem or backcast answer names
goes into the plan's likely-failure line: neither opens a round. Open
another round only if an answer overturns the task's premise, or leaves open
or raises a decision that is the user's to make, that the first step cannot
check and that would change the plan. That round asks only those decisions,
repeats no closing question, and says the plan follows its answers.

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
   reach). Have each wall reported as an entry for an impossible list (the
   task, what was tried, the check that failed), so it can be retried later
   with a sharper input or a better check. Never lower the bar silently.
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
the nine bold unnumbered labels (**Done when:** through **First step:**).
Add no extra sections (put deadlines or budgets in the opening paragraph or
Off the table).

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
