# ux-plan: full example

One real run on Claude Sonnet at high effort (2026-12-26), unedited. The tool library is invented; its files are the ones of the case `fires-plan-a-screen` in [evals.json](evals.json).

Input:

```text
/ux-plan Plan the screen the volunteer uses to take a tool back. The code, the records and the messages from members are in this folder. Nobody will answer questions: do it all at once. Your last message must be the whole result.
```

Output:

# Plan: the volunteer takes a tool back (desk)

The sweep found 56 loans (50 returned) and 8 member messages. I checked this page with the skill's `sweep.py check` program, and it answered OK: every item is settled and nothing was left out. I did not run the app. The `store` module that `app.py` imports is not in the folder, so what it saves is marked **assumed** where it matters.

Hand-over (56 loans) is a slightly commoner act on this desk page than return (50). It is a different screen. This plan touches it only where a return leaves something for the next hand-over.

## 1. What changes in the request, and what the owner decides

The request is a screen to "take a tool back". Today that is a Return button and a Note box. Behind the button the server does four things:
- It adds a late fee (1 per day, no ceiling).
- It blocks the member at 20.
- It dates the return today, whatever the real day.
- It sets the tool to "available", whatever its state.

The volunteer sees none of it. So this screen also shows the fee, the block and the condition before saving, and says what to tell the member after.

Where the request does not fit the product, and what replaces it:
- **Notes do the work of missing fields.** Of 11 notes, 7 are missing or broken parts, 2 are cash payments ("paid 6 in cash"), 1 is "returned by the neighbour" and 1 is "dirty". They become three fields: Condition, Fee choice, Came back on. Note stays for the rest.
- **"Do not lend" in a note does nothing.** The hedge trimmer noted "broken switch, do not lend" on 7 Nov. It was followed by 3 more hedge trimmer loans (5, 56, 24; the records do not say whether it is the same unit). Message 8 shows a member blamed for a broken switch. Condition now decides the tool's status.
- **Late returns come from the missing extension.** 22 of 50 returns were late, and 4 of 8 messages are about getting more days. Extend exists on the server for the coordinator only, who comes once a month, and it has no button. It moves onto the Out row.

Owner decides (recommendation first):
1. Volunteers may waive a late fee, any amount, with a reason. It is recorded with their name and listed for the coordinator at each visit. Today nobody can waive.
2. Volunteers may extend a loan while nobody is waiting, counted from the old due date, and it is recorded.
3. Paying at the desk lifts the block as soon as what is owed is under 20, automatically. Nothing in the code lifts it today (assumed).
4. A tool marked lost adds no fee by itself; the coordinator decides the charge. With no ceiling, the 6 loans still open (28 to 84 days late today) would cost 28 to 84 each, M13 alone 140 for two.
5. Missing or broken parts carry no automatic charge; the coordinator decides. No rule exists today.

## 2. What is seen first, the main act, what happens after

The desk keeps its two lists, "To pick up" and "Out". A search box on top, "Member or tool", filters both. Out is ordered most late first, then due today, then by due date. Today all 6 open loans are late, so the list opens with them.

Each Out row shows: member · full tool name · "due 5 Dec · 21 days late · fee 21" (on time: "due 5 Dec", or "due today"). The name wraps and is never cut: one steamer is 46 letters long, and "Cordless drill" and "Cordless drill 2" are different tools. Buttons: Return, Extend 7 days, More (Problem, Not coming back).

**Main act, Return** (50 of 56 loans reached it; 28 of those 50 were on time).
- On an on-time row it is one tap, no confirmation, saved at once.
- On a late row, or after Problem, it opens the panel below the row (3.1).

After saving, the row moves to "Returned today" under Out. That list holds every volunteer's returns of the day, newest first. The line reads "Returned 14:05 · Ladder 3 m · M12 · Undo", with what to tell the member:
- "Returned. Nothing owed."
- or "Returned. M12 owes 21 and is blocked from reserving until 2 is paid."
- plus, when others are open: "M07 still has 1 tool out: Pipe wrench, due 5 Dec."
- plus "Email sent to M12." or "No email on file: tell M12 now." 21 of 56 loans have no email, so for them the volunteer is the only messenger. The email says the date, the fee, what is owed and whether they are blocked.

## 3. Each act, with its limits and exact messages

**3.1 Return panel** ("Return Ladder 3 m from M12"). Nothing is saved before "Confirm return"; Cancel closes it.
- **"Came back on"**: today by default. Any earlier day since it went out is allowed (a tool left at the desk, "returned by the neighbour"); a future day never is.
  - Under the field: "Changing the date changes the fee."
  - Before it went out: "That is before it went out (28 Nov)."
  - A date other than today is recorded with the volunteer's name and shown to the coordinator.
  - The six open loans are all 28 days or more late. This field is how a tool that actually came back long ago is closed without charging it.
- **Condition**: "All back, works" (default), "Something missing" (asks "What is missing"), "Broken, do not lend" (asks "What is broken").
  - Missing or broken takes the tool off the shelf at once (stop: it cannot be reserved; the site says "This tool is out of service for now.").
  - The coordinator is emailed the same hour, not at the monthly visit.
  - A reservation already waiting for that tool (assumed possible, since Extend checks for one) is flagged on the line: "M04 had reserved it: tell them."
  - The confirmation names the loss: "Charger marked missing. Cordless drill is off the shelf until someone marks it complete."
- **Fee**, only when above 0, one choice. It is preselected as "Add 21 to what M12 owes", which is what the server does today. The other two:
  - "Collected 21 in cash": the amount is editable, and any remainder is added to what is owed.
  - "Waive the fee" (exception): asks the reason, "Asked for more days, nobody answered" or "Other, write it".
  - Fees are never taken from the deposit; no code does that.
- **Block line**, shown before confirming when owed plus fee reaches 20: "M12 will owe 21 and be blocked from reserving (limit 20). Collect at least 2 to avoid the block." When the fee alone reaches 20 (7 of the 22 late returns were 21 days late), it adds: "This fee alone is enough to block. Check the date it really came back."
- **Note**, free text. Then "Confirm return".

**3.2 Extend 7 days** saves at once and shows "Due 5 Dec → 12 Dec." On a late loan it shows "Due 5 Dec → 12 Dec. Still 14 days late: fee 14." Extending a late loan lowers its fee, so it is recorded like a waiver. When someone waits, the button is grey with the reason (stop): "Can't extend: M04 is waiting for this tool since 2 Dec."

**3.3 Undo** sits on the Returned line for 15 minutes (assumed number).
- It reopens the loan, puts the tool back to out, removes the fee and lifts a block that this return caused.
- If an email already went, a correction email follows.
- Afterwards only the coordinator can reopen a loan (to build).
- This is why on-time returns need no confirmation.

**3.4 Not coming back** (More), for a tool that will not return. It asks: "Mark Pressure washer from M15 as lost? It leaves Out, no fee is added, M15 is blocked until the coordinator settles it, and the coordinator is told." Nothing else is asked.

**3.5 The next hand-over** shows, on that tool's To pick up line, "Check before handing over: charger missing when last returned." It stays until someone marks the tool fixed. This is what answers the member who was blamed for a broken switch.

## 4. What each person sees, can do, is told

- **Volunteer at the desk:** everything above, plus "Back in service" on each line of a new list, "Off the shelf" (tool, reason, since when, who; any volunteer, recorded). They are told by the screen what to say to the member, never left to remember it.
- **Coordinator:** also Extend and reopening. At each visit a page lists waived fees, back-dated returns, undone returns, unpaid fees and lost tools, oldest first, each with the volunteer's name (to build). Broken tools arrive by email the same hour.
- **Member at the desk:** hears the fee and the block before they leave. They see the same text in My tools (assumed it can show what is owed; its code is not in the folder).
- **Member who is not there** (a neighbour drops the tool): gets the email, or with none sees it in My tools. The Returned line says "No email on file: tell M12 now." so the next volunteer who sees them says it.
- **Next borrower:** gets a tool that is complete, or sees "This tool is out of service for now."
- **Second volunteer on the same loan:** sees "Already returned today at 14:05 by Ana. Nothing more to do." instead of an error page, and no second fee. On another day it reads "Already returned on 21 Nov by Ana."
- **Member waiting for the tool:** Extend is greyed for the one holding it, as in 3.2.

## 5. What fails, expires or arrives late

- **The save fails or gets no answer.** The button reads "Saving…" and is off. Then: "Not saved. Nothing was changed. Try again." The panel stays filled. Trying again never charges twice: the server finishes the charge, the block and the close in one step (to build). Today the fee is added before the loan is closed, so two tabs can both charge.
- **Signed out mid-shift:** "You are signed out. Sign in again; nothing was saved." Typed text is kept.
- **Email fails.** The Returned line reads "Email not sent. Tell M12 now." with Send again.
- **A reservation nobody picked up** (48 hours) is deleted every hour and the member is never told (message 5). On the same page:
  - each To pick up line shows "pick up by Sat 14:00";
  - when it lapses it stays 2 days as "Expired 3 h ago · M04 · Orbital sander · Email sent" (or "No email: not told"), with Hand over anyway.
  - This is outside the return act, but it is the same desk.
- **Unpaid fees, waivers and off-shelf tools** wait for the coordinator on the monthly page, never only in someone's head.
- **Tool status.** The tool's status after return is saved with the loan and the member in one step. This is assumed: today only the member is saved explicitly.

## 6. Where these apply

- **Order:** Out as in 2; Returned today newest first; Off the shelf oldest first.
- **Empty:**
  - Out: "Nothing is out. Every tool is back."
  - No match: "No loan matches 'drill'. The tool may be on the shelf; check To pick up."
  - List not loaded: "The list did not load. Try again." No old data is shown as current.
  - Returned today is hidden when empty.
- **Extremes:** fees show in full (84); dates before the loan are refused; long names wrap; a long note grows its box.
- **Reload and return:** a panel with typed text survives a reload on that device until saved. Returned lines come from the server. After any act the volunteer stays at the same place in the list with the same search.
- **Phone** (assumed the desk may use one): rows stack, buttons are full width, the panel fills the screen with Confirm fixed at the bottom.
- **Keyboard and reader:**
  - Opening the panel puts focus on "Came back on"; Esc closes it.
  - After saving, focus goes to the Returned line, read as "Returned: Ladder 3 m from M12".
  - After an error, focus goes to the message.
  - After Undo, focus goes to the restored row.
- **Moved for people used to today:** the Note box leaves every row and lives in the panel. Plain returns no longer ask for one.

## 7. To build, and the first slice

**To build:**
- The server accepts a return date and computes the fee preview.
- Payments, waivers and back-dates are recorded with name and reason.
- Return in one step, safe to repeat.
- Undo and the coordinator's reopen.
- Condition and the off-shelf status, and the Off the shelf list.
- Return, expiry and broken-tool emails.
- The Extend button and role change.
- Not coming back, and the coordinator page.
- Pick-up deadlines and expired lines.
- My tools showing what is owed (assumed).

**First slice, shippable alone:**
- the fee shown on the row;
- the panel with date, fee choice and block line;
- the Returned line with what to tell the member;
- Undo;
- "Already returned" instead of the error;
- the one-step save.

This ends the silent charging and blocking. Next comes Condition with off-shelf and its list, then Extend and emails, then Not coming back and the coordinator page.

## 8. Checks

1. An on-time row returns in one tap and lands in Returned today with Undo.
2. A late row shows days late and the fee before anything is tapped.
3. Return on a late row opens the panel and saves nothing until "Confirm return".
4. When owed plus fee reaches 20, the panel says so and how much to collect before confirming.
5. "Waive the fee" will not confirm without a reason, and the fee is not added.
6. A Broken return makes the tool unreservable and lists it under Off the shelf.
7. A second tap or tab on a returned loan shows "Already returned" and what is owed does not change.
8. The Returned line says whether the email went, or "No email on file: tell M12 now."
9. The 46-letter steamer name reads in full at phone width, and the two drills stay distinguishable.
10. Extend is grey with the waiting member's name when someone waits.

Only real people can settle:
- whether volunteers read the three fee choices without help;
- whether one-tap return feels safe;
- whether waiving is used fairly;
- whether members read the emails.
