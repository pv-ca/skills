---
name: ux-plan
description: Decide what a screen has to do before anyone draws or codes it: sweep the code and records for what the request leaves out (refusals, deadlines, losses, other people, odd records) and deliver one page of decisions. Use when starting or redesigning a screen, page or form, or a few screens one person goes through in one sitting, or when asked to plan or specify an interface. Not for a path with waiting, messages or other people in the middle (ux-journey), for critiquing a screen that works (ux-critique) or for visual styling.
---

# UX plan

A request says what its author remembers. What hurts people is usually elsewhere: a rule the server enforces, something that fails an hour later, a record nobody thought about. A program lists those; you settle each one; the page carries only the decisions.

Write in the user's language. Ask only what the product cannot answer and would change the plan. Keep working files in your work folder, not in the product.

## 1. Sweep the product

Read the request, the server and today's screen (use it, do not just read it). Then list what the code and the records hold:

```bash
python3 <this skill>/scripts/sweep.py list FILES_OR_FOLDERS > items.txt
```

Pass what stands behind this screen (its page, the server code it calls, its records), not a whole repository. The items come numbered: **R** what the server refuses or limits, **C** what expires, waits or happens after the answer, **L** what is deleted, ended or changes state, **D** empty, extreme and repeated values, **S** states every screen has. Read them all, in full. The program goes by pattern, so add what it could not see, with your own numbers:

- **A, acts:** everything anyone can do from here, including prints, exports and links that lead here, each with its count in the records. The commonest is the main act, even when the request never mentions it.
- **P, people:** what each role may do; then those who are not the one tapping: who shares the record, who receives the result, who works on paper, who changes the same thing at the same time.
- **X, the rest:** rules the program missed, the same thing in two places, notes typed into the wrong field because the right one does not exist.

**With no product yet**, make the list by hand from the documents, from how people do the task today (paper, spreadsheet, messages) and from two or three products known for it, used or read about now, never recalled.

## 2. Decide

- Set the request against the list. For what does not fit (a rule, a missing field, an ability the product lacks), decide what replaces it and tell the owner so; never swap it silently. What only the owner can decide goes to them with your recommendation.
- The case that prompted the request and the common case both need a path, and the common one gets the shorter. An act that is rare but urgent when it comes (cancel, undo, get back in) still has to be found at once.
- For each refusal or limit, find the moment it matters: usually before the person promises something to someone, not after the server says no. Then choose the way out: **stop** (never allowed, and what to do instead), **later** (accept it now, mark what is missing, and say where the gap comes back and to whom) or **exception** (someone may pass, and it is recorded). Do not turn into required what the server and the records live without: that blocks the person who has a good reason.
- For each act, ask who else has to know that it happened, and where they see it. What waits for another person shows in the list, unopened: who answered, who has not, since when, until when.
- For whatever fails or expires later, decide how it comes back to someone's eyes.
- For each mistake, take the strongest answer that is affordable: remove the step, make it impossible, make it reversible, and only then warn. Confirm only what has no way back, naming the object and the effect.
- Every act of today stays, moves or goes. For what goes, find out why it was there.
- When a real choice is open, compare two or three versions that differ in one named thing, pick one and say what would change your mind.

## 3. Write the page

Only decisions. A decision says what the screen shows, does, prevents or says, at which moment and to whom, so that nobody has to ask. "Handle printing errors" is a topic; "if the label does not print, the parcel returns to the top of the list with the reason and Print again" is a decision.

1. What changes in the request, and what the owner still has to decide.
2. What is seen first, the main act, and what happens after it.
3. Each act, with its limits and exact messages at the moment they matter.
4. What each person sees, can do, and is told while waiting for someone else.
5. What fails, expires or arrives late.
6. Where they apply: default order, each kind of empty, extreme values, what survives a reload or a failed save, where the person returns to, what changes on the phone, what moved for people used to today's screen.
7. What does not exist and has to be built, and the first slice worth shipping alone.
8. Five to ten checks that pass or fail on this screen (`ux-critique` starts from them), and what only a test with real people can settle.

A number enters only inside the decision it justifies. Background, products consulted and measurements stay out. Join decisions about the same part in one line, and spend the space on more of them.

Every rule, number and ability the page states as existing must be one you saw in the product; the rest is marked "to build" or "assumed".

## 4. Settle every item

Write `settled.txt`, one line per item, with the words of the page that settle it or the reason it stays out (a range of more than three is accepted only for what stays out):

```
R12 stop "shows how many renewals are left before the clerk picks a date"
R13 later "without the document, the card stays under Missing until it arrives"
D6-D9 out: internal fields nobody sees here
A1 renew by phone x212 tells the driver "Renew is a button on every card"
A2 write a note x? tells nobody "Note opens under the name"
P3 the driver "prints the delivery slip from the card"
```

```bash
python3 <this skill>/scripts/sweep.py check items.txt settled.txt PLAN.md [--words LIMIT]
```

`x212` is how many times the records show the act (`x?` when they cannot say); `tells` names who has to know.

An item is settled when those words say what the person sees or can do at that point, not when they touch the subject. Where they do not, the page is missing a decision: write it. Items in which someone loses money, data or access, or is misled, enter even if something else has to leave; to make room, cut explanation, never a decision. The plan is ready when the program answers OK and every line it shows as left out still looks right to you.
