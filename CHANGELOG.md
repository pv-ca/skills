# Changelog

Changes a user would notice. Versions are git tags. The longer notes written until 2026-12-23, with every measurement, are in [this older copy](https://github.com/pv-ca/skills/blob/d323c42/CHANGELOG.md).

## Unreleased

- `ux-critique`: new. It uses a screen or a product with awkward data and reports what hurts people, worst first, each finding reproduced; it also lists the flows a product should have and does not. In a blind test on four screens it scored 474 points and plain Claude 335. Not shown yet: that it beats plain Claude at finding missing flows (they tied).
- `ux-plan`: new. It sweeps the code and records behind a screen for what the request leaves out and writes one page of decisions. In a blind test on four cases it scored 858 and plain Claude 641.5.
- `ux-journey`: new. It redesigns a whole path across screens, messages and people, and cuts the new chores. In a blind test on three cases it scored 77.5 and plain Claude 64. Not shown yet: that a path it designed works better with real people.
- `rubicon`: new. A council for a decision that is hard to undo: it argues the options against each other, checks the facts they rest on, and gives one verdict of up to 350 words. Evals on Claude Sonnet: 5 of 5; the debate answers had 316 to 412 words. Not shown yet: that the debate adds something beyond checking the facts.
- `ambitious-plan` (draft): before it recommends an option, it now counts how much that option would give back if it worked, shows you the sum, and drops the option when the sum is small. Evals on Claude Sonnet: 15 of 16, the same as before the change.
- `gemini-web`: a Task that says in Portuguese that it will answer later ("assim que retornarem, sigo com...") is no longer delivered as the final answer; the script waits for the real one. Self-test passes; evals on Claude Sonnet: 6 of 6, as before.

## 1.1.0 (2026-12-23)

- `site-lookalike`: new. Point at a website and get your own page with its look: a program refuses the page until nothing differs outside a list you get to read, on a computer and on a phone. Based on `extract-taste` by Julien Thibeaut (MIT). It was here for a few hours under that name. Not shown yet: that people accept its pages without asking for a correction, that it does better than the original, or that it works on Windows, on a Mac or behind a login.
- `click-to-fix`: new. Click what looks wrong on a page, see two versions of that spot, pick one; every step can be taken back. Based on `refine-taste` by Julien Thibeaut (MIT). It was here for a few hours under that name. Not shown yet: that it does better than the original.
- `expert-plan`: new. Rounds of numbered questions, each with a recommended answer and what it changes; then the plan, and the work starts. Each number asks for one decision.
- `gemini-web`: new. Your own logged-in Gemini web session from your coding agent: chat, files, images, short videos, Tasks and Deep Research (whose completion is not confirmed).
  - A chat or a Task is delivered only when the model you asked for answered. The script looks for a request that works by itself when the app changes.
  - A chat never uses your connected apps. A Task can, so it needs `--allow-actions` and is sent only once.
  - It stops only when the 5-hour window is spent or too short for the call, and says when it resets.
  - Plain text goes up to 300 KB per file and 900 KB in total, because the app cuts longer files without saying so.
- `expert`: the deliverable is restated as what it must accomplish before the field is named, and the external check includes one the session can run itself.
- All: shorter descriptions, so they take less of the agent's memory. The one of `gemini-web` was over the 1,024-character limit of the format. Evals on Claude Sonnet: 26 of 26, as before the change.
- `ambitious-plan`: a draft, hidden from the installer.
- For maintainers: `scripts/check.py` refuses a description over the limit, tests of a skill's programs live in `tests/<name>/`, and `scripts/eval.py` takes files, settings and an effort level per case.

## 1.0.0 (2026-11-15)

- `expert`: rewrite a task the way a top professional in its field would ask for it. Moved here from `pv-ca/expert`. Evals: 4/4 passed on Claude Sonnet (2026-11-15).
