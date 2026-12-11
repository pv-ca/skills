# Finding non-obvious options for the key choice

Read this file before drafting the key choice options in Round 1. Adapted from
`move-37` by DannyMac180 (github.com/DannyMac180/skills, MIT): escape the
obvious high-prior answers, search orthogonal structural axes, and keep only
options that genuinely beat the baseline.

Run steps 1 to 5 in your own reasoning. The user sees only the conventional
baseline and the surviving two or three mutually exclusive options in plain
everyday language (following the plain-language rule in `SKILL.md`).

## 1. Check for a direct-move trap

Some choices have a conventional answer that is already small, deterministic,
and close to optimal (a mandatory external protocol contract, standard
security/crypto verification like webhook HMAC with constant-time compare, or
a required escaping rule). When that holds:

- State clearly why the conventional approach dominates.
- Decline to manufacture a contrived 10x alternative.
- Recommend the clean conventional implementation paired with one concrete
  upstream check (for example a fuzz test, regression check, or lint rule) so
  the bug class cannot recur.
- Stop here; do not force three artificial options.

## 2. Separate outcome from mechanism

State the real outcome in one sentence without naming the user's proposed
mechanism ("finance reconciles month-end orders with zero manual fixes", not
"add a CSV export button"; "beginners leave with intact glazed pieces and I
know whether to run cohort 2", not "teach 6 classes").

## 3. Name and ban the high-prior set

List three or four answers an experienced practitioner would give first,
including polite 2x upgrades of the user's idea (for example, "add streaming
and a single round-trip test" on a CSV export, or "run a test firing before
selling" on a pottery class). Exhaustively fuzzing or proving every input
class is not high-prior; a single happy-path or spot-check test is. None of
your ambitious options may simply repackage one of these high-prior answers.

## 4. Search five orthogonal structural axes

Generate one concrete candidate per axis:

1. **Timing and feedback loop:** move work to another lifecycle stage (build
   time, write time, pre-sale, post-hoc audit) or compress the validation loop
   10x (such as a 48-hour paid smoke test or 5 cheap working prototypes in a
   kill funnel before building the full thing).
2. **Elimination / representation swap:** delete the fragile layer or change
   the medium so the hard problem disappears (replace an app CSV loop with
   database-native `COPY ... TO STDOUT`; turn a multi-step setup into a
   pre-filled template; cut 6 choices down to 2 pre-tested presets).
3. **Control / agency inversion:** flip who initiates, holds state, or reviews
   (pull instead of push, self-serve instead of handoff, automated checks for
   routine work reserving human judgment for high-risk decisions).
4. **Contract / boundary dissolution:** change the rule, promise, or interface
   so the expensive requirement stops existing (for example, give finance an
   automated reconciliation diff instead of a manually imported CSV; sell a
   single-firing guaranteed-piece format instead of open-ended pieces).
5. **Cross-domain transplant:** borrow a battle-tested mechanism from another
   field (double-entry ledgers, aviation checklists, property-based fuzzing,
   differential shadow replay, 5-user usability funnels).

## 5. Kill weak candidates ruthlessly

Drop any candidate that is:

- **In the high-prior set or merely 2x:** competent senior work masquerading
  as 10x (such as "stream from the server with a test").
- **Not mutually exclusive:** if two options can be mashed into "A with B",
  sharpen their boundary or merge them before presenting.
- **Ungrounded or uncheckable:** vague, compressing biology/physics/third
  parties, or inventing fake multipliers where no real metric exists.
- **Unpaid scope bloat:** adds a new deliverable without satisfying "Pay for
  every addition" in `SKILL.md`.

## 6. What enters Round 1

Before writing the options, check every survivor against Step 3's high-prior
set and discard any option that repeats or merely polishes a banned answer.

Inside the key choice question, present in plain words:

- **The conventional baseline** (one concise line showing the default path
  being challenged).
- **Two or three mutually exclusive options:**
  - At least **one** option must come from **Elimination / representation
    swap** or **Contract / boundary dissolution** (outside the baseline's
    mechanism family, never a minor upgrade of it).
  - At least **one** option pushes a same-deliverable 10x to 100x leap
    (metric leap, 50%+ subtraction, or total systematization/proof).
  - Optionally, **at most one** scope-change option across the entire round,
    satisfying "Pay for every addition" in `SKILL.md`.

For each option, state in plain words the concrete mechanism, a falsifiable
target (a real number such as 10x smaller payload or under 1.5s, or a
universal quantifier such as 0 disk writes or 100% of transitions, never an
invented multiplier where no metric exists), what assumption it breaks, and
its sharpest realistic risk (never a toy risk). Recommend one single option
(never "A with B"). If the conventional baseline honestly wins, recommend it
and say why.
