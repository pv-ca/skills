# ux-journey: full example

One real run on Claude Sonnet at high effort (2026-12-26), unedited. The tool library is invented; its files are the ones of the case `fires-people-get-lost` in [evals.json](evals.json).

Input:

```text
/ux-journey path.md tells how a member borrows a tool from our library today. Too many reservations are never picked up. Redesign the path. Nobody will answer questions: do it all at once. Your last message must be the whole result.
```

Output:

# Reservations that get picked up

## 1. What changes

A reservation now lasts until the desk closes on the next Saturday, not 48 hours. Today the 48 hours end on Tuesday or Wednesday for a Sunday or Monday reservation, days before anyone can collect. The member also gets a text message with the day, because today the only message is an e-mail. Last season's list points the same way: members without e-mail lost 19 of 22 reservations, members with e-mail 5 of 38. The message is the first thing to fix, the date the second (the list has no reservation days).

Volunteers do the same seven acts as before, in the same order, and the coordinator stops reading scattered notes. Nobody is asked to reply to anything.

## 2. The new path

1. **Member reserves on the site, as today.** The site still refuses when the deposit is unpaid, the member is blocked or has 3 tools, and now counts held tools in those 3. If the record has no mobile number, the confirmation page asks for it once. The reservation stands even if the member skips the number.
2. **The product holds the tool until Saturday 12:30**, the first Saturday more than one hour ahead (data: the time of the reservation). The desk is open 9 to 12; the half hour serves whoever is in line at 12:00. If the member does not come, at 12:30 the hold ends by itself: the tool is back on the list and the member can reserve again, with no fee and no mark.
3. **The product sends message 1 at once** (data: member, tool, Saturday's date): by text to the mobile number, and by e-mail too where there is an address.
4. **On Friday at 18:00 the product sends message 2** for every hold still open.
5. **Saturday, the member comes.** The volunteer finds the tool and taps pickup on the desk list, as today, and says the rules aloud, as today. The desk screen now shows the return day and the late fee, so every volunteer says the same two things.
6. **Pickup sends message 3** (data: due date, 7 days after pickup).
7. **On the Friday at 18:00 before the due day the product sends message 4.** If the tool is still out on Monday at 18:00, message 5.
8. **The member brings it back; the volunteer takes it and checks it as today.** The return screen gets one more tick, "Missing or broken", beside the note field. A volunteer who finds something ticks it and types the line they used to write or say. Without the tick the tool counts as complete and goes back to the list. With the tick the tool is shut for reservations. Fee and block are computed as today.
9. **The coordinator's page lists ticked returns** with tool, member, phone and the volunteer's line. She phones and buys as today, then marks the tool fixed. A ticked tool stays shut for reservations until she marks it fixed. Nothing else waits for her.

## 3. Groups and cases that go another way

- **Phone but no e-mail:** messages 1 to 5 arrive by text. **E-mail but no phone number:** the same five by e-mail.
- **Neither:** the page after reserving and My tools show the day and the hour. The hold to Saturday already helps them.
- **Sunday and Monday reservations:** the hold now covers the whole week. The cost is a tool shut to other members until Saturday. Two limits: held tools count in the 3, and messages 1 and 2 tell the member how to cancel.
- **Members who run late:** while the tool is out the site shows it as out, so nobody reserves it by mistake. Message 4 says that after Saturday each day costs 1. The fee, the block at 20 and extensions by the coordinator do not change.
- **Volunteers who do not check:** nothing changes for them.
- **Deposit unpaid or account blocked:** the site refuses as today and nothing is sent.

## 4. The messages

The product fills the tool name and the date. Text and e-mail carry the same words.

1. "Your [tool] is waiting for you on Saturday [date]. The desk is open from 9 to 12. If you can't come, cancel it in My tools on the site so someone else can have it."
2. "Reminder: tomorrow, Saturday, from 9 to 12, your [tool] is waiting at the library. If you can't come, cancel it in My tools on the site."
3. "You took [tool]. Bring it back on Saturday [date], from 9 to 12. Each day after that costs 1; the fee pays for repairs."
4. "Tomorrow, Saturday, is the day to bring back [tool], from 9 to 12. If the job isn't finished, bring it when it is: each day after Saturday costs 1."
5. "[Tool] was due last Saturday. The fee is 1 per day until you bring it back. The desk opens on Saturday, from 9 to 12."

## 5. What exists, what to build, what holds

- **Exists:** the reservation form and its checks, the hold with an end time, the reservation e-mail, the hourly job, the desk list, the pickup and return buttons, the late fee and the block.
- **To build:** the Saturday 12:30 end of the hold; text messages with the Friday and Monday schedules; the mobile number on the confirmation page; cancel in My tools; held tools counted in the 3; keeping a record of each expired hold instead of deleting it; the "Missing or broken" tick and the shut status; the coordinator's list.
- **Holds until answered:**
  - *Does the member record already have a mobile number?* Assume yes for most. If not, the confirmation page asks, as in step 1. Count the records with a number.
  - *What does a text message cost?* Assume about 230 a season (60 reservations, two messages each; 36 loans, three each, plus any late notices). If the coordinator finds that too dear, texts 1 and 2 go first and 3 to 5 go by e-mail and on the desk screen. Read the provider's price list.
  - *Does a held tool still show as available to other members?* Assume it does not. If it does, set its status to held in the same step as the hold. Read `db.hold` and try it on the test site.
  - *On which days were the 24 lost reservations made?* Assume Sunday and Monday, as the account says. If many were Thursday or Friday, the missing message matters more than the date, and texts go first. Count in the reservation table, totals only.

## 6. What to do first

Tomorrow: change the end of the hold to Saturday 12:30 and keep a record of each expired hold, with the day it was made. Both are small changes and nobody on the desk notices. On the first Friday, the builder (not a volunteer) sends message 2 by hand, from the list of open holds, to the members without e-mail. When the texts are built, replace the hand-sending.

The number that should move: reservations never picked up, split by with and without e-mail, from 24 of 60 (19 of 22 without e-mail) toward the 5 of 38 that members with e-mail already reach. If members without e-mail still lose more than half after eight Saturdays, the message alone is not the cause: look at the reservation days again.

---

The checker answered OK, but it only proves the tables are filled and the quotes exist. It doesn't prove the design is good. I treated it as a floor and read its count as each person would.

- **Counts:** 3 of today's steps go, 12 stay, and no person gets a new chore.
- **Per person:** member 5 acts to 3, volunteer 7 to 7, coordinator 3 to 2. These come from my own tables, not from measurements.
- **Extra figures:** the 19 of 22 and 5 of 38 splits are my counts from `holds.csv`, not figures from `path.md`. The messages and the Saturday 12:30 end time are my design choices, not facts from your files.
- **Remaining risk:** a tool held for a no-show stays shut to other members for up to six days. Counting held tools in the limit of 3 and the cancel link limit this, but they do not remove it.
- **Files:** the account with the totals, the tables and the proposal are in `work/` (`account.md`, `tables.txt`, `proposal.md`).
