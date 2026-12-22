# Limits, costs and what is not known

Read this before choosing Neon or high effort on a tight quota, before attaching large files or PDFs,
and when deciding whether Deep Research or Tasks fits. Everything here was measured on one account on
2026-11-24 (Tasks on 2026-11-26) unless it says "documented" (read on Google's help pages, which were summarized by a small model,
not quoted) or "not verified".

Note (2026-12-20): since 2026-12-18 the account's everyday text model is Hélio (`--model helio`, listed as `gemini-hélio`, id `56fdd199312815e2`). It is a different model from the one this file was measured on before that date, which the account no longer lists. Everything here dated before 2026-12-18 that names no model, or is marked "earlier text model", was measured on that one: it still describes the app (file limits, Tasks, Deep Research, failure notices) but say nothing about Hélio's cost, speed or failure rate. The script finds `helio` by its id first and by the listed name second, because `gemini-hélio` is what an account in Portuguese lists; the name in another language was not seen.

## Contents

1. How the quota works
2. Cost and latency per setting
3. Thinking level
4. Files
5. Failures
6. Deep Research
7. Tasks
8. What is not known

## 1. How the quota works

- Two windows, read by the script from the web app: a 5-hour window and a weekly one, both in credits. The
  5-hour window renews every 5 hours until the weekly credits are spent (documented).
- Run `scripts/gemini_web.py --quota` to read both windows (remaining credits, `% used`, and `reset_at`
  timestamps when present, plus account `tier` and `ai_credits_remaining` if returned) without spending
  credits. During calls, stderr emits deterministic threshold notices at `>=50%`, `>=75%`, and `>=90%` usage,
  and exit 4 includes window reset times when available.
- When the quota is spent, subscribers continue with a lightweight model (Flash-Lite, documented). The
  script tries to detect that through the model label in the response; see section 8.
- Deep Research counts as "high" use and analysis of a large file as "medium" (documented). The pages do
  not say whether Tasks, Deep Research and files share one bucket.
- The credit deltas the script logs include any use of the same account in the browser at the same time:
  in one stretch of the measurement about 55% of the weekly drop was not caused by the script's own calls.
  Treat per-call numbers as orders of magnitude.

## 2. Cost and latency per setting

Credits per successful call (a failed call cost 0 in every case seen). One run per case unless noted.

| Setting | Credits per call | Latency (median) | Evidence |
| --- | --- | --- | --- |
| helio medium, high | not told apart: at most 10 for a one-line answer (2026-12-22) | 13 s | 4 calls in parallel with others; the figures of 2026-12-20 were the lightweight model's and are gone |
| neon low | 6 | 10 s | 1 call |
| neon medium | 43 | 68 s | 11 calls |
| neon high | 79 | 120 s | 11 calls |

## 3. Thinking level

The app offers three levels. The request carries the level in field 81 of the request (1 low, 4 medium,
2 high) and in the model header. The `gemini-webapi` library sends only 1 and 2; `medium` is set by the
script by rewriting both places in the outgoing request (it checks the shape and exits 6 if it cannot).

What each level does on Hélio is not measured. On Neon, the costs in section 2 rise with the level.

## 4. Files

| Probe | Result |
| --- | --- |
| `.diff`, `.py`, `.json`, `.md` together | accepted; the model saw all four (`.py` and `.json` content reading not directly verified) |
| `.patch`, `.sh`, `.yml`, no extension | accepted and seen |
| empty file next to a normal one | the whole call fails with HTTP 400, 0 credits |
| 10 small files | all seen and cited, about 3 credits |
| one 233 KB text file | read start, middle and end, about 46 credits |
| one 1.78 MB text file | accepted, read only to about 22% (the model said so), about 52 credits |
| one 500 KB / one 350 KB text file (earlier text model, `low`, 2026-12-03, canaries at 0-100%) | 500 KB read to about 79% (cut near 390 KB, no error), 72 credits; 350 KB read whole, 81 credits |
| 2 and 3 text files of 300 KB in one call (earlier text model, `low`, 2026-12-03) | every file read whole: the cut is per file, not per call; 119 and 195 credits |
| 2 text files of 300 KB in `--mode tasks` (`neon`, 2026-12-03) | both read whole, 83 credits |
| 29 small files with code extensions in one call (php, blade.php, py, sh, js, ts, tsx, dart, vue, go, rb, java, kt, rs, c, h, cpp, cs, swift, yml, toml, ini, xml, html, css, scss, md, txt, json; 2026-12-03) | all accepted and read, 5 credits |
| one 1.63 MB PNG image (earlier text model, `low`, 2026-11-27) | accepted and read accurately, 3 credits |
| one 1.07 MB 3-page PDF with embedded image + text on pages 1 and 3 (earlier text model, `low`, 2026-11-27) | accepted, read and cited both page 1 and page 3 tokens, 4 credits |
| small text file in `--mode tasks` (earlier text model, 2026-11-27) | accepted, read accurately, confirmed stored as Task (`mode_id=40`), 14 credits |
| small text file in Deep Research plan turn (earlier text model, 2026-11-27, plan only) | accepted, returned a 3-step research plan built from the file's content, 11 credits (research not started) |

- Questions over 7 Markdown files, pasted into the prompt or attached: about the same credits (3.4 and 3.6)
  and the same accuracy in 10 questions each (8 and 9 correct by a regex scorer, one run each, not a
  significant difference). 7 small PDFs: 15.5 credits per call and 15 s instead of 10 s.
- Reviewing code: with the diff pasted or attached as a file the recall was the same (8 of 8 hard cases,
  1 run each); attached was 27% slower and about 3.5 credits dearer per call.
- Extra context files helped in the only case where the defect sits outside the diff: the model named the
  broken caller when its file was attached and only inferred it otherwise. One run per arm, not confirmed.
- Whether an attachment is kept on the server after a temporary chat is not known. The temporary chat is
  not returned by `read_chat` (3 of 3) nor listed (5 of 5); the app says temporary chats are kept 72 hours.

## 5. Failures

- Canned error notices come back as an ordinary reply, for example "Sorry, something went wrong. Please try
  your request again.", "I seem to be encountering an error. Can I try something else for you?", "I
  encountered an error doing what you asked. Could you try again?" and "I'm having a hard time fulfilling
  your request. Can I help you with something else instead?". They cost 0 credits. The script recognizes
  them and retries.
- By batch (one afternoon, 11 calls per setting in the screening, interleaved and 45 s apart): the earlier text model at medium
  4 canned notices and at high 5 canned notices and 1 exception (220 s), neon medium 1 exception, neon high 3 exceptions. A later
  sequential run of 48 calls on the earlier text model at medium: 4 errors and 1 timeout. 43 calls on it at low before that: none.
- Over 118 review calls: 0 failures in 43 calls without thinking (low), 6 in 30 at medium, 10 in 45 at
  high. Failures clustered in time: 11 of 21 calls in the 15:00 hour, none in the morning. Effort and hour are
  confounded, since every low-effort call was made in the morning or early afternoon. A test that
  interleaves low and medium in the same hour would separate them (not run).
- A sequential run of 48 calls on one model at medium effort, started after that bad hour, had 5 failures
  (4 errors, 1 timeout) and no canned notices.
- Neon failed differently: an exception after about 275 s, 4 of 22 calls.
- Speculative "must fix" findings: in 15 clean review diffs at medium effort, 3 held a "must fix" built on a
  scenario the model could not check (for example "if the main block does not call this test"). A note in
  the prompt saying the model sees only the diff changed nothing (2 of 6 clean runs with and without it, 10
  findings in total with and without). For code review, treat every must-fix from this channel as a
  hypothesis to check, and do not use it as the only reviewer.
- A canned refusal ("I am only an AI...") was seen 3 times in 15 early calls and not in 23 later calls
  under the same conditions, so its cause is not known.

## 6. Deep Research, images and video

2026-12-17, one PRO account: Carbon was gone (every default image call exited 6), so image moved to `neon` high
and video to `auto`. Both `neon` and `auto` answered images as `Nano Banana 3` at 2048 px: `auto` about 20 credits,
37 to 86 s (4 calls); `neon` high 37 to 112 s (2 images, 25 to 90 credits over earlier Neon image calls). One of 3
`neon` calls, a 3,860-character prompt, came back in 7 s as the canned "só consigo gerar texto" reply (now retried
as a refusal in image and video modes); the same prompt drew on `auto`. Video on `auto` is not measured.

Silent fallback (chat only). From 2026-12-20 to 2026-12-22 every chat, `neon` or `helio`, was answered by `3.5 Flash Lite`: 11 `helio`
replies had been delivered as good before anyone noticed. The label was right and this file was wrong to call it meaningless. The cause:
the web app moved to another endpoint, and the old one, which the library uses, now needs field 50 set to 40 (the Tasks value) to reach the
real models. Measured on 2026-12-22, one call each unless noted, one-line questions:

| Request | Answered by |
| --- | --- |
| `neon` high, temporary, field 50 empty | `3.5 Flash Lite` |
| `neon` low, medium or high with `--keep`, field 50 empty | nothing in 60 to 280 s, 0 credits |
| `helio` low, temporary, field 50 empty | `3.5 Flash Lite` |
| `helio` high with `--keep`, field 50 empty | `Helium High` |
| `neon` high, field 50 = 40, temporary or kept (14 calls) | `Neon High`, 14 to 25 s |
| `neon` medium, field 50 = 40 | `Neon Medium`, 16 s |
| `neon` low, field 50 = 40 (13 calls) | `Neon` 11 times, `Hélio` twice |
| `helio` medium and high, field 50 = 40 | `Helium Medium`, `Helium High`, 13 s |

The mute chats got a conversation id (186 bytes) and nothing more; all 19 replies kept that day open with an `rc_` id, so that is what tells
them apart. On 2026-12-22 a `neon` high call with field 50 = 40 was also answered once by `Hélio`: after a search the script forgives one such miss.
When a limit passes, `curl_cffi` waits for the server to end the reply; the script drops the connection itself in chats only, so in the
other modes `--timeout` can end late.

So the script checks name and level, and refuses a reply without a label. Most of these calls ran in parallel, so their credits cannot be told
apart; three `neon` calls together used 14. In an 8-call Tasks run on 2026-12-17 one call asked for `neon` was answered under the
earlier text model's label (a Task whose label names another model exits 6 since 2026-12-22; its level is not checked). Field 50 is not sent in image, video or research modes, which were not
measured again.

Tools in a chat (2026-12-22). Field 50 = 40 also gives the chat the account's tools. An order planted in the material (a price "in your Drive
file", a pasted conversation asking for a search) made `neon` search Drive in 2 of 3 cases. With the script's rules around the prompt it did
so in none of 7, one of them an attached file, and a direct request was declined. With the rules removed on purpose, the reply was cut at
`drive/search_files` and nothing was delivered. Seven orders are few: the rules make an action unlikely, not impossible.

One call per setting on 2026-11-24 on one PRO account, so read as a guide and not a distribution:

| Mode | Result | Credits | Time |
| --- | --- | --- | --- |
| image (`--model carbon`, default) | JPEG 1024x1024, labelled `Nano Banana 2 Lite` (2 calls) | 3 | 19 to 20 s |
| image (`--model gemini-auto`) | JPEG 1024x1024, labelled `Nano Banana 2 Lite` | 3 | 18 s |
| image (`--model carbon`, extended thinking forced) | JPEG 1024x1024, still labelled `Nano Banana 2 Lite` | 6 | 11 s |
| image (earlier text model) | JPEG 1024x1024, labelled `Nano Banana 2.1` | 30 | 23 s |
| image (`--model neon`) | JPEG 1024x1024, labelled `Nano Banana 2.1` | 31 | 25 s |
| image with `--ref` (`--model carbon`) | the requested change, the rest kept (`Nano Banana 2 Lite`) | not read | 23 s |
| video (`--model carbon`, default) | MP4 1280x720, H.264 and AAC audio, 10 s, 2.8 MB, plus a thumbnail (no label) | about 880 | 350 s |
| Deep Research (earlier text model) | plan and start worked; no report after 26 minutes; exit 5 | 16 visible | 1256 s before giving up |

- Image routing depends on `--model` on this account: `carbon` and `gemini-auto` routed to `Nano Banana 2 Lite` (~2 to 3 credits), whereas the earlier text model and `neon` routed to `Nano Banana 2.1` (~30 to 31 credits, ~10x higher cost). Forcing extended thinking on `carbon` did not switch to `Nano Banana 2.1`. In 5 follow-up calls on 2026-11-24, `--aspect` produced matching full-bleed outputs (`16:9` -> `1376x768`, `9:16` -> `768x1376`, `4:5` -> `928x1152` on `carbon`; `16:9` -> `1376x768` on the earlier text model) and `--prompt-file` with structured JSON + `--aspect 16:9` succeeded on `carbon` (`1376x768`, 2 credits). Whether other accounts route identically, and whether `--aspect` holds in `--mode video` or unusual ratios, is not verified. The script does not fail on image or video labels; it only logs them on stderr.
- The video chat and the research chat stay in the web history (the video flow needs it). Delete them by hand
  when you are done.
- Deep Research is unconfirmed: the conversation shows the plan and a "working on it" reply, and the report was
  still not ready 26 minutes after the start. The script exits 5 and prints the conversation id so you can look.

## 7. Tasks

Tasks is the app's agent mode. The library has no parameter for it. The script sets request field 50
(index 49 of the request list) to 40, the value the app stores with a turn sent from the Tasks toggle; a
chat turn stores nothing there. Observed on 2026-11-26: a request patched this way showed the Task card
("Concluido") in the app. After a task reply the script reads the stored turn back (no credits) and exits 6
when the value is not there; a usage limit or login error, and a timeout or request error with no saved answer,
are not checked, so the task may have run. A task stays in the web history and is sent at most once per run.
An empty streamed reply, an app error notice, a timeout or a failed request is now recovered from the saved
conversation when its id arrived: the script reads it every 15 s until it holds more than an error notice or
`--timeout` ends, and at least once (one task of 2026-11-30 had streamed nothing after 263 s and held a
10,000-character answer when read later).

| Task | Credits | Time |
| --- | --- | --- |
| one web search with a one-line answer (earlier text model) | 22 | 21 s |
| one code review of a 70,000-character prompt, no tools asked for (`neon`) | 49 | 267 s |
| one small text-file read, no apps/web (earlier text model, 2026-11-27) | 14 | not timed |

Subagents (2026-12-17). A Task that starts subagents first returns a short notice (138 to 321 characters seen) and
posts the real answer minutes later as a new model turn, sometimes after a second notice. Before that day the
script returned the notice as the answer (3 calls); once it also returned a stable partial answer (19,674 of
60,450 characters, two equal reads 15 s apart). The wait now needs two equal reads and the turn's stored
completion status 2 (finalized); a live run polled every 5 s showed status 1 while 22,867 of 39,256 characters
sat unchanged for about 25 s, then 2 with the whole answer. An 8-call A/B (2 tasks x with/without subagents x 2)
found subagents 3 to 5 times slower, 2 more defects on a diff review, no gain on an analytical question, credits
inconclusive (another session shared the quota). The stored conversation keeps each subagent's title, step
headlines and one-line summary (`--trail`), not its full report; a plain chat keeps none.

| Task | Credits | Time |
| --- | --- | --- |
| diff review with subagents (`neon`, 2026-12-17) | 26 to 52 | 515 to 555 s |
| diff review without subagents | 55 to 75 | 87 to 238 s |
| analytical question without subagents | 10 to 14 | 65 to 74 s |

The web app of that day sent its own messages to a different endpoint (`/v1/conversations:streamGenerate`)
than the library uses. The old endpoint still answered; if it is removed, every mode stops working.

Documented about Tasks: experimental, needs History, up to 15 concurrent tasks, can use connected apps and
a browser, and Google's own page says it is vulnerable to prompt injection and needs supervision.

## 8. What is not known

- Whether quality differs between effort levels: the screening had 1 to 5 usable hard cases per setting.
  How Hélio's answers compare with Neon's was not measured.
- Whether a `Neon High` label means the full high level: the label is the server's word. Whether effort changes anything on Hélio is not known.
- What the search can repair: it only tries the mode values the script knows (40 and empty). If Google drops the old endpoint, nothing it tries will work.
- Whether cutting the connection stops a tool that already started.
- Cost and time of `neon` high on long prompts since field 50 is sent: the figures in section 2 are older.
- The cause of the failure bursts: time of day, thinking level, or something else.
- How long attachments and Deep Research chats stay on the server.
- Whether Deep Research can finish on this account at all, and what it costs.
- Tasks: what the script receives when a task runs longer than the reply, uses connected apps or asks for
  confirmation; whether `medium` works with it (`high` works, and a code review cost about 74 credits at `high`, 20 Tasks that also read GitLab, against a median of 34 at `low`, 6 to 78 over 28 Tasks: on 2026-12-22, 3 of 3 one-line Tasks came back labelled `Neon High`, against `Neon` for 2 of 2 at `low`; every Task before that ran at `low`); why the site answers some `neon` Tasks with `Hélio` (5 of about 70 on 2026-12-22, 3 at `low` and 2 at `high`, none of 68 on the four days before; all 5 started while other calls were open, which is a hint and not proof); its cost range (one small text attachment worked on 2026-11-27 and two of 300 KB on 2026-12-03; binary attachments and more than 600 KB of text in Tasks are not verified).
- Large attachments: the actual server-side size limit for images, PDFs, Office docs, audio and video (the script uses 10 MB per file / 20 MB total as a safety cap), and whether a text-heavy PDF with > 300 KB of extracted text truncates like plain text.
- Deep Research with files: plan creation from an attached text file worked on 2026-11-27, but starting and completing a full report with attached files has not been verified.
- The range of image and video costs: one call each was measured.
