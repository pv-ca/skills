# Maintaining this repository

Rules for adding or changing a skill. `scripts/check.py` enforces every rule marked (checked). CI runs it, and its tests, on each push. Run `python3 scripts/check.py` before committing.

## Layout

One folder per skill, flat: `skills/<name>/`. The folder name equals the frontmatter `name` (checked). Names are unique (checked).

Every skill is published unless it is a draft. A published skill needs no `metadata`. A draft marks itself in the frontmatter, not in its path, so publishing it never breaks a link:

```yaml
metadata:
  internal: true        # drafts only; hides the skill from `npx skills add`
```

`metadata.internal` is how the `skills` CLI hides a skill (see [ADR 0001](.agents/adr/0001-skills-cli-not-plugin.md) for the test; [ADR 0002](.agents/adr/0002-no-status-field.md) for why there is no status field). A skill without it is held to everything below, so a forgotten draft fails the check unless it is already complete.

## A published skill has

- `SKILL.md`, under 500 lines (checked). Detail the agent reads only sometimes goes in files beside it.
- `README.md` with the sections `## What it does`, `## When to reach for it`, `## It's working if` (checked), plus an `## Example` that quotes `example.md`.
- `example.md`: one real output, unedited, with the input that produced it. Never write an example by hand.
- `evals.json`: at least one `fires` case and one `silent` case, each with `id`, `message`, `expect` and `judge` (checked). Messages are neutral: no personal data, no private projects.
- `agents/openai.yaml` with `interface.display_name` and `interface.short_description`, for the Codex picker (checked).
- A link from the top-level `README.md` as `skills/<name>/` (checked), under a heading that says what kind of work it serves.

A skill's programs may have tests. Those stay in `tests/<name>/`, not in the skill folder, so nobody installs them.

A draft needs only `SKILL.md`, and must not be linked from the top-level `README.md` (checked).

## Writing a skill

- Model-invoked is the default: the description says what it does and what should fire it. A skill that only a person should start sets `disable-model-invocation: true` in the frontmatter and `policy: { allow_implicit_invocation: false }` in `agents/openai.yaml`, and its description is one plain line.
- The description has at most 1,024 characters, the limit of the [format](https://agentskills.io/specification) (checked). Aim for under 500: every agent that has the skill reads it in every conversation. Say what the skill does, then when to use it, then what it is not for.
- A skill that a person types in the middle of a message must stay model-invoked, or the model will not recognise the tag.
- To use another skill, say to call the Skill tool with its name, one call per skill. Never link into another skill's folder.
- A skill that starts a subagent says to start it with a fresh context.
- Nothing may depend on the maintainer's machine, accounts or private projects (absolute home paths are checked).
- No em dashes in any file (checked). Rewrite the sentence; never swap the character blindly.

## Changing a skill

1. Run its evals before the change: `python3 scripts/eval.py <name>`. Note the result.
2. Change it.
3. Run the evals again and judge each `result.md` against its `judge` line. A case that passed before and fails now blocks the change.
4. If the output changed in a way a user would see, regenerate `example.md` from a real run.
5. Add a line under `## Unreleased` in `CHANGELOG.md`: what a user would notice, in one or two sentences, and the eval result in a few words. Measurements, reviews and reasons go in the commit message.

`expert-plan` carries its own copy of the `expert` method (the nine lines, provenance, the verb and the field). The copy works in both directions: when either skill changes that shared part, decide whether the other needs the same change, make it there too when it does (with that skill's own evals before and after), and say which in the `CHANGELOG.md` line. Parts that exist in only one skill, such as the rounds of `expert-plan`, need no such check. `ambitious-plan` carries its own standalone copy of the interview and plan structure with the ambition layer on top; when `expert-plan` changes its shared interview or plan rules, decide the same for `ambitious-plan`.

## Publishing and retiring

- Publish a draft: remove `metadata`, add the files a published skill has, link it from the README.
- Retire: delete the folder and its README link, and say in `CHANGELOG.md` what replaces it. Git keeps the history.

## Releases

A release moves the `## Unreleased` lines under a version heading and tags `vX.Y.Z`: minor for a new or changed skill, patch for fixes, major when a skill is removed or renamed.

## Local install

`scripts/link-skills.sh` links every skill, drafts included, into `~/.claude/skills/` (or `$CLAUDE_SKILLS_DIR`). It refuses to replace anything that is not already a link into this repository.
