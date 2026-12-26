# The first look

Someone who is about to use the product with the source open cannot see it as a newcomer any more. This look is done without that knowledge, best by a second agent: **never open the source, the product's documents or the other reviewer's notes**, only the screen. You were given the address or file, who uses it and what they come for. Keep everything in your own work folder and leave the product's files alone.

`const { run, open } = require('<skill-dir>/scripts/probe.cjs')` drives it (Playwright from `--from`): `await run(target, [['name', 'desktop' | 'phone', async (page, look) => { ...; await look('step 2'); ... }], ...], { from, out })`. Each entry gets a fresh page; each look takes a picture, copies the words on the screen to `texts.txt` and prints what a program can measure.

## 1. Stand still

Read in [`kinds.md`](kinds.md) the section for what this is. Capture the opening screen and every view that its navigation, its menus and its buttons lead to, not only the ones that look important, on a computer (also in a low window, about 1366 x 650, and at 1024 wide) and on a phone, a long page in several pictures the size of the screen. Open every picture and ask:

- **What they came for**: is it on the first screen, or below a header, cards and filters? What draws the eye first, and is it what matters most?
- **Order**: is the list, page or menu in the order this person needs (urgent, next, most used), and does the screen say where "now" or "you" is?
- **Missing**: to finish the task or the decision, what do they have to remember, look up, ask or write down elsewhere? Compare what is here with what the job needs in real life.
- **Too much**: what nobody uses here, what a passer-by should not see, or a risky action drawn with the same weight as the routine ones?
- **Names and controls**: does one word mean two things, or two words the same thing? Does each label describe what is really typed or shown beside it? Is an icon without text clear before hovering?
- **Hard to read**: text cut inside a select, a tab or a card; a state told by colour alone; a finished or disabled thing too pale to read again; numbers and dates in a form people here do not write.

## 2. Walk it as four people

Do the main tasks to the end, through the visible controls, once as each of them, and look at the picture of every step:

- **someone new**, who takes every word literally and tries the wrong thing first;
- **someone on their fiftieth time today**, counting steps and waiting;
- **someone on a phone**, one hand, who leaves halfway, uses the phone's Back, reloads and comes back tomorrow;
- **someone with only a keyboard or a screen reader**.

At each step ask what the person has to remember because this step no longer shows it, what else they could reasonably try, and whether the screen shows they got it right. Reach every ending: the success, the refusal, the empty one, the one with everything wrong. On the phone, scroll each step to its end: can the last thing be reached and pressed, with nothing fixed on top of it?

## 3. Read the words

Open `texts.txt`, everything the screen said in the states you visited, and read it from top to bottom away from the screen, as someone who knows the subject and has never seen the product. Using a screen makes its words invisible, so this is a separate pass. Mark:

- a fact told in two ways, or a sentence that is not true for every case it covers; list each fact that decides (price, deadline, place, condition, quantity) with every place it appears, and compare;
- a question this person would certainly ask that is answered late, halfway, or only somewhere else;
- a message that does not agree with the value put in it, or that a person would not say;
- content that is wrong, unnatural or missing for this subject, and words the reader cannot understand with no help beside them;
- something asked for that nothing explained, something explained that is never used, a question that gives away its answer, help that sends people to what they can no longer see.

## 4. Hand it over

Write `first-look.md` in your work folder, in the user's language: one line per defect, small ones included, with where it is, the shortest steps, what happened and whom it hurts. Repeat each one from a fresh page first and drop what does not happen again. No ranking, no scores, nothing that is only your taste, and nothing you guess without having seen it. End with the list of the views you reached and of those you saw a way to and did not open.
