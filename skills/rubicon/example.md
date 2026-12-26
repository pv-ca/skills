# rubicon: full example

One real run on Claude Sonnet (2026-12-26), unedited, in an empty folder: it had no code to look at, so it says what it could not check. The message does not type `/rubicon`; asking for a council was enough.

Input:

```text
We're two developers with a 9-year-old PHP app that brings in all our revenue. One of us wants to rewrite it in Go over six months, the other wants to keep fixing it piece by piece. We keep going around in circles. Have a council debate it and give us one answer.
```

Output:

**Decision:** Don't rewrite it all in Go. Keep the PHP app and improve it piece by piece, but with a plan. First move it to a supported PHP version. Then put tests around the code that handles money. After that, replace a part with Go only if it has a measured problem PHP can't solve.

**Why:**
- A full rewrite means about 12 developer-months (two people, six months) in which the app that pays you gets no new features, and you must still patch it. Rewrites like this usually run over the estimate. That is my own estimate, not a measured figure for your code.
- Nine years of code holds rules nobody remembers: odd payment cases, customer exceptions, bug fixes. A rewrite drops some of them, and customers find out first.
- You two have argued in circles because "rewrite" and "fix" are both vague. Fixing in order of cost and risk gives you something to measure, and it settles the argument with data.

**Best argument against:** Fixing piece by piece can drag on for years and leave a codebase that is never clean. It loses because a rewrite carries the same risk, plus a six-month stretch in which nothing improves for customers.

**Changes my mind:** If moving to a supported PHP version takes more than about two months of one person's time, the code is worse than I assume, and replacing it part by part in Go becomes the cheaper path.

**First step:** This week, find out which PHP version you run. PHP 7.x has had no security fixes since November 2022, so if you're on it, that is your first job. Then list the five things that hurt most, with a rough cost of each in hours per month.

**Confidence:** Medium. I couldn't see your code, PHP version, test coverage or what actually hurts, and I haven't checked current PHP release dates today.
