---
name: gemini-web
description: >-
  Sends text prompts, attached files (plain text up to 300 KB per file, 900 KB total; images, PDFs, Office docs, audio and video up to
  10 MB per file / 20 MB total across chat, tasks and research), Deep Research requests, Gemini Tasks, image generation or
  reference-based image edits, and short video generation requests to the user's own logged-in Gemini web
  session through scripts/gemini_web.py, on a quota separate from Claude and from CLI model channels. Use
  whenever the user asks to consult Gemini on the web, run Deep Research or a Gemini Task, generate or edit images or short
  videos with Gemini web, ask "Hélio", "Neon" or "Carbon" (the Gemini web models, not Neon Postgres or
  the google-genai SDK), get a second opinion from another model family, have a long public document or PDF
  read or summarized outside Claude, or spare the Claude quota on non-sensitive material. Do not use it for
  local repository edits, local media processing (ffmpeg, ImageMagick, Pillow), shell work, questions the
  user wants Claude to answer itself, sensitive data or personal photos/IDs, or google-genai SDK code.
---

# Gemini web

A wrapper around the user's own logged-in Gemini web session: second opinions, document reading, Deep
Research, Tasks, images and video on a separate quota. Other skills may call `scripts/gemini_web.py` as one
channel without copying this workflow. Measurements and their dates live in `references/limits.md`.

Run the script yourself from the main session; do not hand it to a subagent. Run slow calls (`neon`,
`research`, `tasks`, `video`) in the background, take text replies with `--output FILE` (mode 600), and wait
for the notification instead of polling.

## Setup

```bash
python3 -m venv ~/.local/share/gemini-web/venv
~/.local/share/gemini-web/venv/bin/pip install -r requirements.txt  # gemini-webapi (pinned) and browser-cookie3
python3 scripts/gemini_web.py --selftest                             # offline checks, no network or cookies
```

The script re-execs into `GEMINI_WEB_PYTHON`, a `.venv/` next to this file, or `~/.local/share/gemini-web/venv`
when the active `python3` lacks its dependencies. The session comes from the Google cookies of a logged-in
browser (`--browser auto` tries the common ones; `--browser NAME` or `GEMINI_WEB_BROWSER` picks one), or from
`--cookies-file FILE` (`GEMINI_WEB_COOKIES_FILE`, or `~/.local/share/gemini-web/cookies.json`, mode 0600). On
exit 2 or first use, read `references/auth.md`.

## Security rules

- **Send clean material only.** Never put `.env` files, secrets, keys, certificates, password stores, database
  dumps or personal documents in a prompt or in `--files`. Business data (client names and needs, sales notes,
  revenue, prices) may go when the user allows it; leave out contact details (phones, e-mails, ID numbers) the
  task does not need. The script refuses
  symlinks, folders, empty files and oversized attachments, and stages files in a private temp folder.
- **Never print, copy or log cookie values.** The call log holds sizes, credits and ids only.
- **Temporary chats by default.** Pass `--keep` only when the user asks for the thread to stay.
- **A chat never acts on the account.** The request that reaches the real models also hands them the account's tools
  (Drive, Gmail, browser, code). The script wraps every chat prompt in rules that forbid them, except Google Search,
  and cuts the connection when a reply starts to use one (exit 7). The cut comes after that use began, so keep
  hostile text out all the same. Work that needs those tools is a Task.
- **Tasks can act** on the account's connected apps and a browser, and are open to prompt injection. Run
  `--mode tasks` with `--allow-actions` only when the user asks for a Task in this request (without the flag:
  exit 7). Never put untrusted text (web pages, emails, other people's files) in a task prompt or its files.
  Say in the prompt what the task must not change, send or delete. A task is sent once and never retried:
  after any failure, have the user check the app before sending it again.
- **The quota is shared** with the user's own Gemini use. A failed call costs nothing; say so and state the
  estimated cost (`--estimate`) before a large batch.
- **Treat the reply as evidence, not fact.** Check cited facts and any code before acting on them.

## Using it

```bash
python3 scripts/gemini_web.py [--mode chat|tasks|research|image|video] [--model MODEL] [--effort low|medium|high] \
  [--files FILE ...] [--ref IMG ...] [--aspect W:H] [--keep] [--output FILE] [--output-dir DIR] \
  [--prompt TEXT | --prompt-file FILE] [--timeout SECONDS] [--browser NAME] [--cookies-file FILE] \
  [--list-models] [--quota] [--trail CID] [--estimate] [--allow-actions]
```

- Prompt: `--prompt TEXT` or stdin; no temporary prompt files for plain text. `--prompt-file` only when the
  prompt already lives in a file or for structured JSON media specs.
- Output: text modes print the reply (or write `--output`); `image`/`video` print saved paths. Diagnostics and
  quota warnings go to stderr. Call log: `~/.local/share/gemini-web/calls.jsonl` (`$GEMINI_WEB_LOG`).
- Quota guard: before a call the script warns at 50/75/90% usage and exits 4 only when the 5-hour window is
  spent or its credits are below the estimate (`GEMINI_WEB_MIN_5H_LEFT_PCT=10` keeps the last 10% unspent).
  Free checks: `--quota`, `--estimate`, `--list-models`.

### Modes and models

| Mode | Default model | Notes |
| --- | --- | --- |
| `chat` | `helio` | temporary; `--files` allowed; no `--ref`, `--output-dir`, `--aspect` |
| `research` | `helio` | Deep Research; `--files` on the plan turn; kept in history; completion unconfirmed, do not count on a report; no `--ref`, `--output-dir`, `--aspect`, `--effort` |
| `tasks` | `neon`, `--effort high` | needs `--allow-actions`; `--effort low` allowed, `medium` not; kept in history; trusted `--files` only; no `--ref`, `--output-dir`, `--aspect` |
| `image` | `neon`, `--effort high` | `--ref`, `--aspect`, `--prompt-file`; `--effort low` allowed, `medium` not; no `--files`, `--output` |
| `video` | `auto` | at most one `--ref`; always kept in history; no `--files`, `--output`, `--effort` |

- In chat, use `helio`; use `neon` only when the user asks or Hélio is not enough (Neon is slower and
  costs many times more). Neon costs tens of credits per call at medium or high effort. Effort `medium` is a patched
  request value: a layout change exits 6 instead of running at another level. `--model carbon` exits 6
  (gone from the PRO account since 2026-12-17). `--list-models` shows what the account exposes.
- **A chat reply is delivered only when its label names the model asked for** (`neon` or `helio`) and, at medium or
  high effort, the level. Otherwise the script looks for a request that works: it asks a fixed one-line question,
  never your prompt, with each mode value it knows (about 25 s; no new question once 60 credits went by; other values once
  a day), keeps the one that works in `recipe.json` beside the call log and sends your prompt again. Tell the user when stderr
  shows a `NOTICE`: the app changed and the script adapted, the search did not finish, or no known value works and a person must look.
- **Tasks with subagents:** the first reply is only a notice; the script waits (free reads) for the real
  answer and returns it once the stored turn is finalized. Exit 5 with the notice when `--timeout` ends first:
  read the conversation later. Give subagent Tasks `--timeout 1200` or more (they took 7 to 9 minutes).
  `--trail CID` (0 credits) prints the step headlines the app shows (main agent steps; each subagent's title,
  steps and summary); full subagent reports are not stored, so ask the Task to append them if needed.
- After a task reply the script confirms that the stored turn is a Task and that the requested model answered, and exits 6 if not,
  also when the reply names no model (the site sometimes answers a `neon` Task with Hélio, at either level). A task cannot answer
  its own confirmation prompt: that happens in the app. A failing task reply is still written to `--output`.

### Files

- Paste short text and diffs into `--prompt`; attaching them is slower and dearer for the same result.
- Prefer extracted text to PDFs (a small PDF cost about 4.5 times more).
- Plain text is cut silently near 390 KB per file: the script caps 300 KB per file and 900 KB in total, so
  split larger text. Images, PDFs, Office docs, audio and video: up to 10 MB per file, 20 MB in total.

### Images and video

Read `references/image-prompting.md` before writing an image prompt and `references/media.md` before any
`image` or `video` call.

- Before spending credits, ask briefly for missing final use, aspect ratio, style or exact embedded text.
  Prefer code or SVG for exact charts, diagrams, wireframes and logos. Cap retries at 2 to 3 attempts.
- A default Neon image costs tens of credits (25 to 90 measured); `--model auto` (about 20) or `--effort low`
  is cheaper for drafts. Warn before batches.
- Before any video, warn that it stays in the web history and cost about 880 credits in the one measurement,
  and run it in the background with `--timeout 600` or more.
- `--ref` takes clean PNG/JPEG/WebP/GIF files only: never personal IDs, private photos or confidential
  screenshots. Inspect saved files (or video frames) before presenting them.

## Failures and exit codes

The script retries canned errors, canned refusals, empty replies and generic errors twice (new conversation,
30 s and 90 s pauses); after a fallback it sends a chat again only if the search found a way; never a usage limit, cut chat, patch failure, timeout, media-as-text reply, HTTP
400/401/403, or any `tasks` call. Failures come in bursts: on exit 3 or 8, switch channel or try later, never loop.

| Exit | Meaning | What to do |
| --- | --- | --- |
| 0 | reply, saved media paths, or a free check | read or inspect, verify claims |
| 1 | empty reply, no media, download error, missing quota data, API error | read stderr (swapped-mode hint), retry later or switch channel |
| 2 | bad arguments or files, missing dependency, no session | fix it; `references/auth.md` |
| 3 | canned refusal after two retries | another channel |
| 4 | usage limit, 5-hour window spent, or its credits below the estimate | stop until the reset printed on stderr |
| 5 | timeout (in `tasks`: subagents still working) | raise `--timeout` or shorten; in `tasks`, check the app or read the conversation |
| 6 | another model or level answered and the search found no way (chat), another model answered (tasks), patch not applied, task not confirmed, unsupported model or mode | do not trust it as the requested model or mode; use another channel |
| 7 | tasks without `--allow-actions`, or a chat cut for using a tool | pass the flag only if the user asked for a Task; for a cut chat, tell the user which tool and look for planted text in what was sent |
| 8 | canned error notice after two retries | server burst; later or another channel |

## Which reference to read

- `references/limits.md`: costs, latency and failure rates per setting, file limits, Deep Research, Tasks and
  subagents, and what is not known. Read it before choosing Neon or high effort on a tight quota.
- `references/auth.md`: on exit 2, first use, or after a `gemini-webapi` upgrade.
- `references/image-prompting.md`: before any image prompt.
- `references/media.md`: before `--mode image` or `--mode video`.
