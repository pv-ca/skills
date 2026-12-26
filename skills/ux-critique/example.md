# ux-critique: full example

One real run on Claude Sonnet at high effort (2026-12-26), unedited except for two long dashes changed to hyphens. The tool library is invented; the page is the one of the case `fires-review-a-screen` in [evals.json](evals.json).

Input:

```text
/ux-critique desk.html is the prototype of the screen volunteers use on Saturdays at the desk of a tool library, on an old laptop and sometimes on a phone. What is wrong with it? Playwright is installed in ./pw. Keep your work files in ./work. Nobody will answer questions: do it all at once. Your last message must be the whole result.
```

Output:

The first-look agent has finished. Its report matches what I had already merged, so this is the full result.

# UX critique of `desk.html` (tool library desk)

## 1. Verdict

**Not ready for the Saturday desk.** A volunteer can return a tool and find a member. But the money is wrong in two ways: the fee total never goes down, and in some time zones it charges a day too much. "Reminder sent" is shown for people with no e-mail address on file, and one double-tap returns two tools. Fix the fees, the Remind promise and the double-tap first.

**Version:** I reviewed `./desk.html` as given: no git, one file, 3,962 bytes.

**Areas used**
- The Out and Returned lists, search, Return, Remind and Undo.
- The header count and the late-fee line.
- Stored data, time and time zones.

I used these on desktop and phone, and ran each task a second time without reloading.

**Not seen at all**
- Lending a tool and extending a loan. They don't exist, so I could only note them (item 12).
- A second device. I read this one from the code but didn't see it (item 6).

**The first look:** a second reviewer who never saw the source did a cold look, and I merged all its lines into the findings below. I dropped one: its "no h1, no declared language" line isn't real. The page has an `<h1>` and `lang="en"`.

## 2. Findings

### Severe

**1. The late-fee total never goes down, and no fee is recorded as collected.**
- "Late fees to collect" adds up every loan, including returned ones. Return all 8 tools and it still says $55. Reload and it's still $55.
- The amount to take from the member ("Collect $15") appears only in a toast for about 4 seconds, then nothing keeps it.
- Returned rows keep a red "N days late", and the stored `paid` field is never used.
- Fix: store a fee on return, show "Owes $15 · [Paid]" on the row, and count only unpaid fees in the total.

**2. Days late are computed wrongly, and the screen's "today" is fixed in the code.**
- In a time zone behind UTC (New York and São Paulo tested, São Paulo being this machine's zone), due-today tools show "1 days late" and every late loan gets a day extra. The total is $55 instead of $49.
- In UTC, Tokyo and Lisbon it's $49.
- Read in the code: the date is pinned to 14 Nov 2026, but the real date here is 26 Dec 2026. Simulating +100 days changed nothing.
- Read in the code: the rounding means a tool due today turns late after noon, even in UTC.
- Fix: compare calendar dates only, use the real date, and show "due today" on the day.
- **Business rule to confirm:** grace days and whether the fee is $1 a day.

**3. "Reminder sent to Greta Lind" is shown for people nothing can be sent to.**
- Greta, Dario and Bruno have no e-mail address, yet every Remind says "sent".
- Nothing is sent or recorded, and the row doesn't change. A second press shows the same toast.
- Fix: disable Remind, or say "No contact details", when no address is on file. Otherwise record "Reminded 14 Nov" on the row.
- **Business rule to confirm:** how reminders are meant to go out.

**4. A double-tap returns two tools.**
- Return removes its row, and the next row slides under the finger.
- Double-clicking Return on the Ladder also returned the Tile cutter. The same happened with a double-tap on the phone. Undo restores only the second one.
- Fix: keep the returned row in place, marked "Returned", until the list is redrawn.

### Medium

**5. Undo is unreliable, and a wrong Return can't be corrected afterwards.**
- After Return then Remind, the reminder toast still has Undo, and it un-returns the earlier tool.
- Returning Ana's Jigsaw ("Collect $8") and then her Drill replaces the $8 notice within a second. Undo restores only the Drill.
- After about 4 seconds there is no Undo. Rows in the Returned tab have no buttons, so a wrong return stays.
- Fix: put Undo only on the Return toast, keep a "Not returned" button on Returned rows, and never replace a fee notice.

**6. The data lives in each browser, so the phone and the laptop disagree.** *(Read in the code; I had no second device.)*
- Loans are stored in `localStorage`.
- A phone that opens the page starts from the same 8 sample loans, and a return on one device never reaches the other.
- Fix: keep loans on a shared back end. Until then, say clearly that the data is local to this device.

**7. The header count is stale.**
- "8 tools out" stays 8 after returns and after Undo. It becomes 7 only after a reload.
- Fix: draw the count together with the list, or put counts on the tabs: "Lent out (7) / Returned (1)".

**8. The phone layout is broken.**
- The page is 435 px wide on a 390 px screen. It scrolls sideways, the search box ends at 435 px, and the header is cut short.
- Names wrap one word per line, so rows run up to 224 px tall and only about 4–5 rows fit.
- Buttons are 36 px high, and Undo is 28 px.
- The toast covers the last row's buttons for a few seconds.
- Fix: stack each row (name and tool, then date, then buttons), make the search field full width, make buttons at least 44 px high, and add bottom padding for the toast.

**9. The Out list is in id order, not urgency.**
- Felix (22 days late) is 7th of 8, with not-late rows between late ones.
- Fix: sort by days late (most late first), then by due date, with a "Due today" label.

**10. Search and empty states.**
- No match, or an empty Returned tab, gives a blank page with no message.
- "drill " (trailing space), "Édith" and "ladder 3m" all return 0 rows.
- Switching tab clears the search, so "did Ana bring it back?" has to be retyped.
- Fix: trim and ignore accents and punctuation, keep the search across tabs, and show "No results here - 1 in Returned".

**11. Failures are silent.**
- Failed save (simulated storage quota error): Return does nothing on screen, with no message and only a console error.
- Unreadable saved data: the page opens as a header and tabs, with dead tabs and no way out. The error shows only in the console.
- Fix: wrap saving and loading in try/catch, and show "Couldn't save" or "Saved data unreadable - [Start over]".

**12. The job is not covered.**
- The screen has no way to lend a tool, extend a loan, waive a fee, or see a member's phone or e-mail.
- The fee rate and cap aren't shown anywhere. The total line says neither whose fees they are nor how they are counted.
- Fix: add "Lend", due-date extension, fee waive/pay and the contact on the row. State the rate under the fee total.

**13. Keyboard and screen reader.**
- Focus drops to the top of the page after Return and after Undo.
- There are 8 buttons named "Return" and 8 named "Remind", with no tool or member in the name.
- The Out and Returned tabs expose no selected state, and there is no live region for toasts or results.
- Fix: use `aria-label="Return Cordless drill"`, `aria-pressed` on the tabs and `role="status"` on the toast, and move focus to the next row after an action.

### Light

- **Row text, every row:** "1 days late". Fix the plural ("1 day late").
- **Tab labels, Out and Returned:** "Out" means "lent out", and "Returned" is almost the same word as the "Return" button. Rename them "Lent out" and "Returned".
- **Tool name, every row:** it's in grey at 2.85:1. It's the thing the volunteer fetches, so darken it.
- **Search field:** no label (the placeholder vanishes when typing) and a pale 2.57:1 border. Add a label and a darker border.
- **Due dates:** written as `2026-11-21` in black, with no weekday and no "today". Write "Sat 21 Nov" and mark due-today.
- **Browser Back:** pressed on the Returned tab, it leaves the page. Put the tab in the URL hash.
- **Remind on rows that aren't late:** it's offered even for tools not yet due, with no mark afterwards. Show it only when late, or mark the row.
- **Names with `<` or `&`:** the list is built with `innerHTML`, so a name containing HTML renders as markup (tested with fake data). Escape the text.
- **300 loans:** it's one endless list with no paging, and the fee total goes to $13,532. Add a page size or a "late only" filter.
- **Touch targets on the phone:** Undo is 28 px high. Make it at least 44 px.

## 3. One step to remove

The step volunteers repeat most is "return a late tool, remember the amount, collect it, hope it's noted". The row already knows the days and the rate, and a `paid` field already exists. On Return, change the row to "Returned · owes $15 · [Paid]" and drop the 4-second toast. The fee total then counts only unpaid fees. Waivers, partial payments and a fee cap would need new rules.

## 4. Not checked

- **Needs the server or a rule from the library:** the fee rate, grace days and cap, who may waive a fee, and whether Remind should e-mail or text.
- **Needs real people or a real phone:** the real speed of the old laptop, one-handed use, the on-screen keyboard over the search field, and a real screen reader.
- **Not seen, read only:** the two-device split (item 6), and the rounding after noon (item 2).

I can fix the top three (fees recorded, day count and date, Remind promise) and measure them again, if you want.
