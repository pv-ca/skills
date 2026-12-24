# click-to-fix

Mend what looks wrong on a page by clicking on it, with nothing to explain.

## What it does

It opens your page on your own computer. You click on what looks wrong, or on "Something is off, I can't say where".
A minute or two later you see two versions of that spot, on the whole page and at real size, and pick one. Again,
until you say it looks good.

Every step can be taken back, a click made by mistake can be undone before the agent is called, and "neither" is an
answer. There is a field for a note, and nobody has to use it. Before you see them, a program opens both versions on a
computer and on a phone, and refuses one that breaks something, does nothing, or changes another part of the page.

## When to reach for it

- A page "looks off" and you cannot say why.
- You know where it is wrong, but not what to ask for.
- You would rather choose than describe.

When you already know the exact change ("make the button blue"), just ask for it.

## It's working if

- `node session.mjs serve page.html` prints an address that opens your page with a bar below it.
- A click on the page brings two versions of that spot, and nothing else on the page moves.
- Going back brings the page as it was, and your file with it.

## Example

The unedited log of a real session is in [example.md](example.md).

## Limits and setup

Node 18 or newer and any Chromium (Chrome, Edge, Brave, Chromium, or `CHROME_PATH`). Nothing to install. It answers
only this computer, on 127.0.0.1. Made and tested on Linux; not tested on Windows or on a Mac.

The program sees what is broken, not what is ugly. In a test with 70 bad versions made on purpose, it let 15 through;
the agent also looks at the pictures, and you have the last word. It refused 2 of 53 good ones.

The tests (`node --test tests/click-to-fix/session.test.mjs`, from a clone of the collection) take about 5 minutes.

Based on `refine-taste` by Julien Thibeaut, MIT: see [THIRD-PARTY.md](THIRD-PARTY.md).
