# site-lookalike

Make your own page with the look of a website you like, and know exactly what is not the same.

## What it does

You give a link and say what your page is about. The agent measures the site, writes a page by hand, and a program
opens both, on a computer and on a phone, and compares the place, size, colours, corners, letters and pixels of
everything. The page is refused until no difference is left outside a list, and you get that list. Only then do your
own words and free letters go in, and a second program checks that nothing else changed and that the words fit.

The source's logo, photos, words and paid letters never reach your page: pictures become neutral blocks of the same
place and size, waiting for yours.

It can also turn an image, a video, an app or a site into a canvas of its taste in real code: palette, letters, type
scale and key elements.

## When to reach for it

- "Make my page look like this one", with a link.
- You are not a designer, and do not want to be the one who finds what is off.
- You want the colours, sizes and letters of a reference as values you can use.

Do not use it to publish a copy of somebody's page. A page too close to a brand's can bring legal trouble: before it
goes public it should carry your own words, pictures and marks.

## It's working if

- `node compare.mjs <page> <the same page> <folder>` ends with "No difference outside the list".
- Change one colour in a copy and it is refused, with the name and place of what changed.
- A site that answers an error or a check for robots stops the capture with a reason, and nothing is written.
- No cookie banner is ever accepted.

## Example

The unedited report of a real page is in [example.md](example.md).

## Limits and setup

Node 18 or newer and any Chromium (Chrome, Edge, Brave, Chromium, or `CHROME_PATH`). Nothing to install. Made and
tested on Linux; not tested on Windows, on a Mac, or on pages behind a login.

A page takes an agent about 10 to 70 minutes. Earlier versions of the program were tried on twelve sites. Seven ended
with no difference outside the list. One refused the program. Two change by themselves on every visit, so no page can be
the same as them: the skill now finds that out first and tells you. The last two failed mostly over a fault in the
program that has since been mended, and were not made again. The published version was then tried on one new site,
and passed: it is the example. A page that does not pass can still be handed over as alike, never as identical.

The tests (`node --test tests/site-lookalike/compare.test.mjs`, and the same for `capture` and `handover`, from a clone of the
collection) take from 4 to 11 minutes each.
Run one file at a time.

Based on `extract-taste` by Julien Thibeaut, MIT: see [THIRD-PARTY.md](THIRD-PARTY.md).
