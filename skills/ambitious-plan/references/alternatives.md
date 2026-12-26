# Finding non-obvious options for the key choice

Read this file before drafting the key choice options. Adapted from
`move-37` by DannyMac180 (github.com/DannyMac180/skills, MIT): escape the
obvious high-prior answers, search orthogonal structural axes, and keep only
options that genuinely beat the baseline.

Run steps 1 to 6 in your own reasoning. The user sees only the conventional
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

## 2. Separate outcome from mechanism, then set the target at 100x

State the real outcome in one sentence, from the purpose the request states
or the user gave in the rounds, without naming the user's proposed mechanism
("customers get the answer without writing in", not "answer support tickets
faster"; "the team ships on Friday with no release meeting", not "shorten
the release checklist").

Then name what that outcome counts (results reached, failures, cost or hours
per result, days to the first signal) and write what 100x of it would be: a
hundred times as many, a hundredth as much, or zero. Count the outcome
itself, never an activity that only feeds it: when the outcome is a rate
that cannot grow 100x, count its failures or its cost instead.
Where nothing can be counted, write the version in which the original
problem no longer exists. Ask what would have to be true for that to hold.
No tuning of the usual mechanism gets there, which is the point: the answer
names the kind of mechanism to search for in step 4.

## 3. Name and ban the high-prior set

List three or four answers an experienced practitioner would give first,
including polite 2x upgrades of the user's idea (for example, "cache the
dependencies and run the tests in parallel" on a slow test suite, or "send a
reminder the day before" on a poorly attended event). Exhaustively fuzzing or
proving every input class is not high-prior; a single happy-path or
spot-check test is. None of your ambitious options may simply repackage one
of these high-prior answers.

## 4. Search five orthogonal structural axes, then start fresh

Generate one concrete candidate per axis, each in its extreme form first
(all, none, 100x, nobody in the loop) and aimed at the 100x statement from
step 2. Tone a candidate down only when step 5 would kill the extreme form.

1. **Timing and feedback loop:** move work to another lifecycle stage (build
   time, write time, before the sale, after the fact) or compress the
   validation loop 10x (sell the workshop before writing it; put five rough
   working versions in front of real users this week and keep one).
2. **Elimination / representation swap:** delete the fragile layer or change
   the medium so the hard problem disappears (make every change reversible
   in one minute and delete the staging environment; generate the status
   page from the tracker and delete the weekly meeting).
3. **Control / agency inversion:** flip who initiates, holds state, or reviews
   (pull instead of push, self-serve instead of handoff, automated checks for
   routine work reserving human judgment for high-risk decisions).
4. **Contract / boundary dissolution:** change the rule, promise, or interface
   so the expensive requirement stops existing (promise an instant refund
   instead of building the dispute flow; sell the result, not the hours).
5. **Cross-domain transplant:** borrow a battle-tested mechanism from another
   field (double-entry ledgers, aviation checklists, property-based fuzzing,
   differential shadow replay, 5-user usability funnels).

Then ask the fresh-start question, the usual source of the long shot. Set
aside the deliverable the request names and everything already built,
promised or done out of habit. Someone competent takes over today with only
the purpose and the real limits: where do they start, what do they
deliberately never make, and what do the people served put up with today
that they would get rid of? Write the candidate as what they would do in
place of the requested deliverable. Handing the same work to software, an AI
or a hired specialist is not a fresh start: the work and every decision in
it stay as they were.

## 5. Kill weak candidates, keep risky ones

Drop any candidate that is:

- **In the high-prior set or merely 2x:** competent senior work masquerading
  as 10x.
- **Low on the ladder:** name what the candidate changes against the
  baseline. The tool or the effort (the same work done faster or with more
  care) usually gives about 2x. The process (the same work, all of it still
  done toward the same result, only reordered, split or run in parallel)
  about 5x. The check (how anyone knows the result is right, or how early
  they find out) about 10x. A decision (what is made or promised, for whom,
  who initiates or decides it, or whether it needs to exist at all) is
  where 100x comes from. Moving a test or a commitment earlier so that
  unneeded work is never done changes the check or a decision, not the
  process. A candidate that changes only the tool or the process is not an
  option even when its number is large: fold it into the baseline, as the
  usual approach done well. One that changes only the check may stay as an
  ordinary option and is never the long shot.
- **Under the bar:** even if it worked completely, it would be worth less
  than 10x on what the purpose cares about.
- **Baseline plus:** the usual approach with an extra attached, unless the
  extra is the one paid scope change and clears the bar by itself.
- **Number without a path:** its mechanism has no plausible arithmetic or
  causal route to the multiplier it claims, or the multiplier sits on an
  activity count instead of the outcome the purpose names.
- **Not mutually exclusive:** if two options can be mashed into "A with B",
  sharpen their boundary or merge them before presenting.
- **Impossible or untestable:** needs biology, physics or a third party to
  move faster than it can, has no test that could show it failing, or puts a
  multiplier on something nobody can count.
- **Unpaid scope bloat:** adds a new deliverable without satisfying "Pay for
  every addition" in `SKILL.md`.

Risk alone never kills. A candidate that will probably fall short stays as
long as some test can show it failing early, because a partial result on a
100x target usually beats full success on a safe one. How cheap that test is
governs the recommendation in step 7, not survival here.

## 6. Do the sum before you recommend

Most users accept the recommendation, and a whole plan is then built on it.
So for the option you are about to recommend, do one sum: if it worked
completely, how much of what the purpose counts would come back in a month?
That is how often the thing it handles really happens, times what each one
costs today, or its share of the whole delay or loss. Take the count from
anything you can read now (the files, the version history, a log, a connected
tool, a public page) and not from how the request describes the problem,
because a request often names a small leak while the data shows a big one
beside it.

- **It clears the bar:** put the sum in the option in one line, with where the
  count came from.
- **It is small against the purpose** (three refunds a month, one late order
  in twenty): the option is out, however elegant. The same count usually shows
  where the gain really is. Go back to step 4 aimed there, recommend the
  boldest option whose sum holds, and tell the user in one sentence what the
  count showed. Never fall back to a smaller version of the fallen option, or
  to the baseline because it is safe.
- **Nobody can count it now:** a missing number is not a number against it.
  Keep the option as bold as it was and make that count what its cheapest test
  measures.

## 7. What enters the key choice

Before writing the options, check every survivor against Step 3's high-prior
set and discard any option that repeats or merely polishes a banned answer.
If fewer than two survive, or no survivor changes a decision, go back to
step 4 and search once more; never fill the gap with a tame option. If no
survivor changes a decision after that second search, the long shot is the
survivor with the largest upside. If one still survives alone, present it
beside the baseline as the only option. If none does, recommend the
baseline and say why.

Inside the key choice question, present in plain words:

- **The conventional baseline** (one concise line showing the default path
  being challenged).
- **Two or three mutually exclusive options**, each worth at least 10x if it
  works:
  - At least **one** option must come from **Elimination / representation
    swap** or **Contract / boundary dissolution** (outside the baseline's
    mechanism family, never a minor upgrade of it).
  - Exactly **one** is the long shot: the survivor with the largest upside
    (100x on the counted outcome, or the original problem gone), by a route
    an experienced practitioner would not list among their first answers
    yet can defend once it is explained. It changes a decision (step 5's
    ladder), not only the tool, the process or the check. The other options
    may reach 100x
    too and are never toned down to make room for it. Present it as
    seriously as the others.
  - Optionally, **at most one** scope-change option across the entire round,
    satisfying "Pay for every addition" in `SKILL.md`.

For each option, state in plain words the concrete mechanism, a falsifiable
target (a real number such as a hundredth of the failures or under 1.5s, or a
universal quantifier such as 0 disk writes or 100% of transitions, never a
multiplier on something nobody can count), what assumption it breaks, its
sharpest realistic risk (never a toy risk), and the cheapest test that would
show early whether it fails.

Recommend one single option (never "A with B"): the one with the largest
upside among those whose cheapest test really is cheap (about a day, or a
small sum). When the long shot has such a test, recommend the long shot; the
partial-win floor asked in the last round covers the fall. When no option
has a test that cheap, recommend the one with the largest upside and say
what its cheapest test costs. Never recommend an option because it is the
safest. Recommend the conventional baseline only when no candidate survived
step 5, and say why.
