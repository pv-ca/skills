---
name: ux-critique
description: Critique any interface that can be opened and used (site, web system, phone app, desktop program, lesson, prototype) by looking at it cold and then using it with hard data, and report the defects that hurt people, each one reproduced, worst first. Use when asked to critique, review or judge a screen, page, app or flow, to say whether it is ready to build or ship, or to list the flows a product should have and does not. Not for code review, for copy alone, or for designing a screen from nothing (ux-plan).
---

# UX critique

A screen fails people standing still (it opens on the wrong thing, lacks what the work needs, shows what it should not) or in use (a stale total, a lost way back, a promise the code does not keep). Reading the source blinds you to the first kind, and only looking misses the second. So two reviewers work at the same time: one who never sees the source looks, walks and reads as a newcomer, and you, with the source open, attack.

Write the report in the user's language. Leave the product's files as they are unless asked to fix them.

When the question is what the product **lacks** ("what is missing", "which flows should exist"), read [`references/missing.md`](references/missing.md) and do that instead of the steps below. When both are asked, do both, and give the missing flows a section of their own.

## 1. Start the first look

Before opening anything, make sure this is the version people will get: compare the copy with the branch that ships, and write the version in the report.

Settle who uses this, the two or three things they come for most, and the most expensive mistake they could make. Take it from the request and the product's documents and infer the rest; it decides what counts as harm later. Make a work folder outside the product.

Then start another agent at once, with a fresh context, before reading anything else, and go on without waiting: "Read `<skill-dir>/references/first-look.md` and do what it says for `<address or file>`. It is <what it is>, used by <who> to <what they come for>. Playwright: `--from <dir>`. Work folder: `<work>/first-look`. Report in <language>." Do not tell it what you suspect.

If you cannot start another agent, do that look yourself now, before the source.

Read in [`references/kinds.md`](references/kinds.md) the section for what this is (a tool for a job, a page for deciding, a phone app, a desktop program, something else): it says what to look for and how to drive what is not a web page.

## 2. Map what can change

Start with the whole. Open `checks.md` in the work folder with a heading `## Areas` and, under it, one line for each area with its flows and the sizes or apps it exists in, `- Notes: find, write, move, share, trash (web, phone app) ->`. Take them from the navigation, the menus inside each screen and the routes in the source, not from memory. All of what was asked is in scope, and a request that names the product means every area of it. When that is too much for one pass, give areas to other agents, each with these same steps, and join the lists at the end; choosing the ones that look important is how a whole area goes unseen without anyone noticing.

Read the source with one purpose, to know where to attack. Without it, list the same from the screen. List:

- **state**: everything that changes what is shown (tab, filter, search, sort, selection, open panel, page, mode, draft, theme, width, URL, stored values);
- **actions**: each control, what its handler changes, and what the server does with it when that code is available;
- **numbers and caps**: each count, total, progress and badge, with the records and statuses its code includes, and each `slice`, page size and "show N";
- **promises**: each sentence that says something happens, happened, will be kept, undone, sent or deleted, and each name that implies it (sync, send, automatic, reactivate).

Then write the checks in the same file, under `## Checks`, before going to the screen: one line per check, for every area, written for this screen and ending in an open arrow, `- open a person, change tab: the panel follows ->`. What you saw goes after the arrow. Checks that share a setup can share a line if each part is named. When the screen has a plan with its own checks (`ux-plan` leaves them), start from those. It holds at least:

- one line per pair of states where one of them is an open view, a selection, a mode, a draft or a notice;
- one line per action for each of: done twice, done after another one, undone, and its numbers recounted;
- one line per cap ("four requests where three are shown") and one per kind of hard data in attack 5;
- one line per promise, and one per door and exit of each view;
- one line each for opening the same data days later, saving that fails and saved data that cannot be read, when the browser or phone keeps the data.

A suspicion from the source is a hypothesis until the screen shows it, and a check passes on evidence too, not because nothing looked wrong.

## 3. Use it

Start with the measurements, so attention stays on use (Playwright is needed; `--from` is any project that has it):

```bash
node <skill-dir>/scripts/probe.cjs <url or file> --from <dir> --out <work folder>
```

Then do each main task from start to end, on every size it is used in, through the visible controls, and then a second time without reloading: people do it all day, and the second run starts from what the first one left behind. Preparing data by script is fine; performing the person's action by calling the app's own functions is not, because it skips the defect.

Then attack. These six apply to almost any screen:

1. **Stale state.** With each piece of state active, change each of the others. After every change, does everything on the screen still speak about the same thing? The pairs from your map are the list to go through. A mode (review, edit, selection, offline) counts: leave it by every exit, start the main task again, and see whether it is really off.
2. **Order.** Do the second thing before the first, the same thing twice quickly, two different things in a row and then undo. What came back, which one, to what place and with what values? Try each action on a record in every status, above all those where it should be impossible (already paid, cancelled, closed, deleted). Change each field and switch of a saved record, back as well as forth, and look at what else moved: its copies, the periods before and after, the totals.
3. **Recount.** Before touching anything, compare each count, total and badge with the records and with what its label claims: is something pending, cancelled or still to come counted as done or received? Compute them again after every action that changes data.
4. **The way back.** Enter each view by every door it has, leave by every exit including the browser's Back, and check place, filter, scroll and focus. Reload in the middle and compare every number with what it said before.
5. **Amount and data.** 0, 1, each cap plus one, hundreds; a seven-word name, a 30-letter word without spaces, a name that starts with an emoji, two identical names, an empty field, two empty fields, zero, cents, a very large value. Scroll to the middle and do the main task from there.
6. **Promises.** For each promise in your map, make it happen and check the data. Is it still true for the last item, after the deadline, when refused?

Read in [`references/attacks.md`](references/attacks.md) only the sections for what this screen has: search, table or list, form, file upload, detail panel, delete and undo, notices, dates and money, bulk selection, what leaves the screen, network, roles, phone, keyboard and screen reader, questions and exercises. The keyboard one applies to everything.

`require('<skill-dir>/scripts/probe.cjs')` gives you `run(target, attacks, { from, out })`, where each attack is `[name, 'desktop' | 'phone', async (page, look) => result]` and `out` is the work folder. Every attack gets its own fresh page, they run side by side, and one that breaks does not stop the others. Batch many small ones in one call, and reach the page's own data through `await page.evaluate(...)`.

`run` also looks at the state each attack ends in, and `await look('step 2')` looks at any state on the way. A look measures the state, takes a picture, copies its words to `texts.txt` and reports only what is new; clicks that change nothing, focus that gets lost and views the browser's Back cannot leave are reported by themselves. So send an attack through every view, window, form, error and result on both sizes, if only to look: a state nobody visited is where the small defects stay. `open(target, size, { from })` returns `{ page, log, close }` for a longer walk by hand.

For the hard data, put the bad records where the screen gets its data (a copy of the file, the intercepted response, the browser's storage) and send the same walk through every view that shows a record. When something surprises you, follow it, because defects cluster.

The same module sets up what people meet and reviewers rarely do: `back(page, control)` opens something and uses the browser's Back; `later(page, 100)` reopens the same data a hundred days on; `failStorage(page)` and `spoilStorage(page)` make saving fail and saved data unreadable, for a product that keeps data in the browser.

## 4. Close the list

```bash
node <skill-dir>/scripts/probe.cjs --pending <work folder>
```

It refuses a file without the list of areas, adds to `checks.md` one line for each kind of thing it measured and prints every line that still has nothing after its arrow. Write there what you saw, and run what was never run: a list of good ideas nobody tried is the most common way a critique misses its worst defect. For a measured line, look at the item in its picture: the script is right about the number and knows nothing about whether it matters. An area gets its result only after its flows were used from start to end. Go on when it says that nothing is pending; what cannot be checked here gets that as its result.

## 5. Join, prove and rank

Wait for the first look and read all of `first-look.md`. Put its defects and yours in one list, and give each of its lines a fate: a finding, part of another, or not real and why. What it says about being lost, about words and about what is missing outranks your opinion, because you know too much by now.

Repeat each finding you have not seen twice from a fresh page, waiting for the screen to settle first: late rendering read as a bug is the most common false alarm, next to calling a normal convention a defect. Keep it only if you saw it again and can say how. What you could only read in the code (a server rule, a queue) goes in marked as read, not seen. Merge findings with one cause. Before recommending that something be removed or simplified, look for the reason it exists. Prefer a fix that removes the step or makes the mistake impossible; a confirmation helps someone who clicked the wrong thing, never someone who misunderstood what it does. In a prototype, a control that only announces what it would do is not a finding; a promise that could not be kept with what the product knows (a reminder for a bill with no due date) is.

When a finding depends on a rule of the business you could not confirm, keep it and name the rule; the reader knows the answer.

- **Severe**: the person is stopped or misled, or loses data, money or another person's trust.
- **Medium**: the person stops, guesses or repeats work.
- **Light**: polish.

Frequency breaks ties: a small cost paid fifty times a day outranks a rare one. If more than a third of the list came out severe, rank again: when everything is urgent, the reader cannot choose.

## 6. Report

The reader is often a founder, not a designer: they have to be able to act on the top in one read and find everything else further down. Short means few words per finding, never fewer findings. One you proved and left out to save space is a defect that ships. Use this shape, with no scores, method names, invented personas, praise or code beyond what a fix needs:

1. **Verdict**, in one or two sentences: can the person do what they came for, is it ready to build or ship, what to fix first. Hold it back only for what loses data, money or trust, or leaves the person worse off than the way they do it today. Under it, one line with the areas used and, by name, each one that was not or only in part: whoever asked for the whole product takes silence as "seen and fine".
2. **Findings**, severe then medium, numbered, about 50 words each: a title that says what happens to the person; how to see it (the shortest steps); the fix, as a decision and not as "consider".
3. **Light ones**, all of them, one line each: where, what happens to whom, the fix. Two defects that need two fixes are two lines; one defect in ten places is one line that names them, each place checked. For every line say to yourself what the person cannot do, gets wrong or does twice because of it, and drop the line that has no answer. These rarely have one: two ways to the same action, a decoration that repeats what the words beside it say, an ellipsis on an unusually long name that one tap shows whole, reopening on the default view, a correct sentence you would have written differently, a look you find generic.
4. **One step to remove**, in up to three sentences: the point where the person repeats work or waits most, the change that would make that step disappear using data the product already has (or name the new data), and what rule or edge case it could break. Leave it out when nothing honest qualifies.
5. **Not checked**, in one line: what only the server, a real phone or real people can tell, and what stayed without a result.

Before handing it over, go through both lists once more, `checks.md` and `first-look.md`: every line that failed is in the report or has a reason not to be.

After the report, offer in one sentence to fix the three worst findings and measure them again. On a yes, fix only those, repeat the steps that showed each one, and report before and after.
