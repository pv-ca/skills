<div align="center">

<img src="docs/branding/skills-banner.jpg" alt="The word skills in huge white brush handwriting on flat blue. At the end of the last letter, a tiny figure in a yellow coat and a black hat is still pushing the brush." width="100%">

[expert](#expert) · [expert-plan](#expert-plan) · [rubicon](#rubicon) · [site-lookalike](#site-lookalike) · [click-to-fix](#click-to-fix) · [gemini-web](#gemini-web)

</div>

Skills I made for my coding agent and use every day. They plan a task the way an expert would, argue a hard decision and commit to an answer, give your page the look of a site you like, and fix what looks wrong when you click on it.

```bash
npx skills add pv-ca/skills
```

That works with [most agents](https://github.com/vercel-labs/skills). [Other ways to install](#install) are at the end.

## The skills

### expert

Put `/expert` at the end of a task. It comes back the way someone really good at that job would ask for it: deeper, not bigger.

> **You write:** I want to add a cache to my web app's product search endpoint because it feels slow. `/expert`
>
> **It rewrites, among other things:**
> - Treat "feels slow" as a hypothesis. […] Measure first.
> - Decide the staleness budget and the invalidation rule before writing code.
> - Likely failure: the cache goes in, the hit rate is low […] and p95 barely moves.

[How it works](skills/expert/) · [The whole answer](skills/expert/example.md)

### expert-plan

For a task that still has open decisions. `/expert-plan` asks numbered questions in rounds, each with a recommended answer and what it changes. Then it writes the plan and starts the work.

<img src="docs/expert-plan/how-it-works.png" alt="How expert-plan goes from numbered questions to a plan" width="560">

[How it works](skills/expert-plan/) · [A whole conversation](skills/expert-plan/example.md)

### rubicon

For a decision that is hard to undo: a contract, a price, a hire, an architecture. `/rubicon` argues the options against each other, checks the facts they rest on, and answers in one page: what to do, the best argument against it, and the one fact that would change the answer.

> **You write:** We're two developers with a 9-year-old PHP app that brings in all our revenue. One of us wants to rewrite it in Go over six months, the other wants to keep fixing it piece by piece. […] Have a council debate it and give us one answer.
>
> **It answers, among other things:** Don't rewrite it all in Go. Keep the PHP app and improve it piece by piece, but with a plan.

[How it works](skills/rubicon/) · [A whole answer](skills/rubicon/example.md)

### site-lookalike

Point at a website and get your own page with its look. A program compares the two, on a computer and on a phone, and refuses the page until nothing differs outside a list you get to read.

<img src="docs/site-lookalike/example.png" alt="Three screens of an invented water-meter page made with the look of plausible.io: the opening, the prices and the phone version" width="100%">

It brings no logo, picture or text from the site. A page too close to a brand can still be a legal problem, so change it before you publish.

[How it works](skills/site-lookalike/) · [The report of this page](skills/site-lookalike/example.md) · Based on `extract-taste` by [Julien Thibeaut](https://github.com/ibelick/skills)

### click-to-fix

Click what looks wrong on a page, see two versions of that spot, pick one. Nothing to explain, and every step can be taken back. (In this example a script played the person.)

<img src="docs/click-to-fix/before-after.png" alt="A bakery page before and after two rounds: a title that was stuck to the button now has room, and a card that did not match now does" width="100%">

[How it works](skills/click-to-fix/) · [The log of this page](skills/click-to-fix/example.md) · Based on `refine-taste` by [Julien Thibeaut](https://github.com/ibelick/skills)

### gemini-web

Ask your own logged-in Gemini from your coding agent: questions, files, images, short videos and Tasks. It has its own quota, and chats are temporary by default.

```bash
python3 skills/gemini-web/scripts/gemini_web.py --model helio --effort medium \
  --prompt "In three short bullets, say when a mutex is the right tool and when a semaphore is."
```

[How it works](skills/gemini-web/) · [The answer](skills/gemini-web/example.md)

## Install

All of them, or just one:

```bash
npx skills add pv-ca/skills
npx skills add pv-ca/skills --skill expert
```

To update: `npx skills update`.

You can also ask your agent:

```text
Install the skills from https://github.com/pv-ca/skills, following the Install section of its README.
```

No Node? On Claude Code:

```bash
git clone https://github.com/pv-ca/skills ~/src/pv-ca-skills && ~/src/pv-ca-skills/scripts/link-skills.sh
```

`site-lookalike` and `click-to-fix` need Node 18 or newer and Chrome or another Chromium browser; so far they were tested only on Linux. `gemini-web` needs Python and a browser where you are logged in to Gemini.

## Make them yours

They're small on purpose. Read one, change what doesn't fit you. Each comes with a real example and a few tests I run before changing it. What changed is in the [changelog](CHANGELOG.md).

Something wrong? Open an issue and tell me what you typed, what the skill did, and what you expected. That's the most useful thing you can send me.

[MIT](LICENSE)
