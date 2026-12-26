# Attacks by what the screen has

Read only the sections that apply. Each line is something to do in the browser and, after the colon, what it exposes.

## Search and filters
- Search without accents, by last name only, with letters swapped, with and without punctuation (documents, phones), with a space at the end: "nothing found" for something that exists.
- Search for something that lives in another tab or outside the active filter: does the screen say where it is?
- Filter, then act on a result so that it no longer matches: where did it go, and does the count follow?
- Clear the search by keyboard, by button and by deleting the text: all three should leave the same state.

- Search by the other word people use for the same thing.

## Table or list
- Provoke each kind of empty separately (first use, no match, last item removed, no permission, load failed): one text for all of them misleads, and each needs its own way out ("clear filters", "try again").
- Open each menu and tooltip on the last row, near the edges and inside areas that scroll: options cut off.
- Change page, sort or filter from the bottom of the list: does the view return to where the new content starts?
- Scroll to the middle: are search, headers and main action still within reach?
- Click the checkbox, menu and link inside a clickable row, and select text by dragging: none of them should open the row.
- Act on the first, last and only item; sort by a column with ties, blanks and accents.
- Render every status that exists in the code at the same time: raw codes, missing colours, widths that jump.
- Use the real share of pending or late items: when most rows carry a badge, nothing stands out.

## Form
- Submit empty, then with only the last field wrong: the rule was visible before submitting, and the message sits next to its field, says what to do and keeps what was typed.
- Leave a second field wrong while fixing the first; with two forms on screen, submit the second.
- Paste data as it arrives in real life (spaces, +55, decimal comma, emoji, text from a spreadsheet) and compare what was typed with what was saved: silent cuts and wrong conversions.
- Close with unsaved changes (Esc, outside click, back button). Reopen for another record: leftovers from the previous one.

- Press Enter in a text field: which button ran? The browser takes the first submit button, and it may be Refuse or Remove.
- Where rows can be added, create three with different values, remove the middle one, break the last one and save: values, labels and the error still match their row?
- Change a select with the arrow keys: nothing should load, move or save before the person has finished choosing.
- Read each `type="number"`: a code, document or amount loses its leading zero or comma there, and the mouse wheel changes it.
- In fields about another person, the browser offers the data of whoever is logged in (read `autocomplete`; seen only in a real browser profile).
- Save without touching any prefilled value: would someone who read nothing be content with what was stored, sent and shown to others?
- In every amount, quantity and date, enter a well-formed absurd value (a hundred times the usual, year 2062, an end before the start): does anything show it back, formatted, or warn before it counts?
- For each required field, find an honest case that does not have it. If the only way forward is to invent data, it is a finding.
- For each condition that can refuse at the end (limit, permission, missing record), does the person learn it before doing the work?

## File upload
- Choose file A, then file B from another folder; remove one and choose the same again; send a valid one together with one too large: nothing may vanish in silence, and one error may not take the others down.
- Accepted types and size are written before the choice. On a phone, both a new photo and a saved file must be possible (read `accept` and `capture`).

## Detail panel or modal
- Open A, then B; open A, change A in the list; open A, remove A: does the panel show the present A?
- Open from each entry point and close by each exit. On a phone, use the system back button too.
- Long content: is the main action still visible, and does the page behind stay still?

## Delete, cancel and undo
- Undo after a second action, after changing tab or filter, after the notice is gone: right item, right position, all fields and side effects (payments, slots, counts)?
- Follow undo and delete into the server: when the request leaves, whether undo can be refused (limit, conflict), what is erased after a deadline. Replacing a confirmation with undo is safe only when the way back is guaranteed.
- Compare the dangerous confirmation with the routine ones: if they look alike, people will click through both. It should name the object, the effect and whether it can be reversed, and its button should say the action, not "OK" or "Yes".
- If the product keeps backups or can export and import: create data from a first, empty visit, restore the oldest copy it offers, and compare. Is anything lost, and does the message say so? Repeat with a full copy.

## Notices and feedback
- After each action, compare the visible part of the screen before and after, without scrolling. If the change is out of sight, the person clicks again.
- Fire three in a row, on the phone too: what do they cover, do they replace each other's undo, do they leave? One with an action or an error has to wait for the person.
- Check the data behind each "saved", "sent" or switch: does it show the result or only that the click happened?
- After creating or sending something, is there a direct way to open it, and to undo or correct it?
- Slow each action down: does it show that it is working, without the layout jumping under the finger? Does a disabled control say why?

## Dates and money
- Today, past, end of month, 31 days, midnight, a time zone behind UTC (`toISOString`, `new Date('YYYY-MM-DD')`): one day off.
- Two events at the same time, one that ends when the other starts, one moved onto itself: false or missing conflicts.
- Zero, cents, thousands, partial payment, payment above what is due, discount to zero: rounding, float leftovers, "paid" while something is owed.
- Read every label with 0, 1 and many.

## Bulk selection
- Select, then change filter, page or tab, and run the action: were the hidden ones affected, and did the screen say so?
- Mix items the action applies to with items it does not: the result should say how many of each and which failed.
- After the action: is the selection cleared, is "all" still ticked?

## What leaves the screen
- Open the file, print, export, message or e-mail it produces, made from the hard data: cut names, lost leading zeros, a total that differs from the screen.
- Read each notification and subject alone, as on a locked phone seen by a colleague: it says what to do and shows nothing private.
- For each automatic reminder, find what should stop it (done, disputed, cancelled, person gone) and check that it does.

## Network and server
- Slow the route and click twice; let the first request fail after the second succeeds: duplicates, or an old answer over a new one.
- Force 500, 422, 403, offline and an expired session in the middle of typing: the text must survive, and the message must say what to do now, with no raw code and a way to try again.
- Reload and open the address in a clean tab after filtering or opening a record.

## Roles
- Follow the task to whoever receives it (customer, colleague, manager): did it arrive, under what name, and can that person act on it?
- Each alert reaches someone who can act on it there. When someone changes role or leaves, who still sees, receives or approves?
- Repeat as the least privileged role; change the id in the address, only with test accounts.

## Phone
- For each column, button and hint that vanishes at 390 px, find where it went. Hover-only actions and keyboard shortcuts have no equivalent there.
- Fixed bars over the last item, the on-screen keyboard over the field or the button (only a real phone confirms this).
- On anything dragged or swiped (slider, carousel, drawer), drag by touch, scroll across it and let go outside: stuck drags, a page that no longer scrolls, controls that answer only to a mouse.

- Repeat the main task with the text at 200%.

## Keyboard and screen reader
- Open each window or panel: did focus go into it, does Tab stay inside, does Esc close it, does focus return to where it was?
- In each error state, read from the page itself: is the error tied to its field (`aria-describedby`, `aria-invalid`), next to it and announced? Are results and notices announced (`role="status"`, `aria-live`)?
- Look for clickable `div` and `span` that are not buttons or links, images that inform without a text alternative, and a Tab order that differs from the visual one.
- Do the main task without a mouse, Enter included: after choosing an option, not only after typing, does it do what the main button does?
- Turn each picture of a result, error or status grey: can you still tell right from wrong and on from off?
- Esc closes only the top layer; Enter does not fire twice.

## Questions, exercises and answers checked by the product
- Give every wrong option or kind of wrong answer: does the explanation speak about that mistake, or about another one?
- Give each right answer in the other ways a person would write it (with and without the short form, accents, capital letters, punctuation, the words already printed around the field). On a phone, does the field let the keyboard correct what will be checked letter by letter?
- After a refusal, try again: what is left of the last attempt, and does it have to be taken apart by hand?
