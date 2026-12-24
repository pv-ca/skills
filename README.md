# Skills

These are the agent skills I made and use every day. I write them for my own work, and when one keeps earning its place, it goes here.

They're small on purpose. Read one, change what doesn't fit you, make it yours.

## The skills

- **[expert](skills/expert/)**: put `/expert` at the end of a task and you get it back the way someone really good at that job would ask for it. Deeper, not bigger. ([see an example](skills/expert/example.md))
- **[expert-plan](skills/expert-plan/)**: when the task still has open decisions, put `/expert-plan` at the end. It asks you numbered questions in rounds, each with a recommended answer, then writes the plan to an expert's standard and starts the work.
- **[gemini-web](skills/gemini-web/)**: consult your own logged-in Gemini web session from your coding agent (text, clean files, images, short videos, Tasks, and Deep Research) on a separate quota, with offline guards and temporary chats by default. ([see an example](skills/gemini-web/example.md))
- **[extract-taste](skills/extract-taste/)**: point at a website and get your own page with its look. A program compares the two on a computer and on a phone and refuses the page until nothing differs outside a list you get to read. Based on the skill of the same name by Julien Thibeaut. ([see an example](skills/extract-taste/example.md))
- **[refine-taste](skills/refine-taste/)**: click what looks wrong on a page, see two versions of that spot, pick one. Nothing to explain, and every step can be taken back. Based on the skill of the same name by Julien Thibeaut. ([see an example](skills/refine-taste/example.md))

Each skill comes with a real output I didn't touch, and a few tests I run before changing it.

## Install

The easiest way is to ask your agent:

```text
Install the skills from https://github.com/pv-ca/skills, following the Install section of its README.
```

Or with the [`skills` CLI](https://github.com/vercel-labs/skills), which works with most agents:

```bash
npx skills add pv-ca/skills
```

Just one: `npx skills add pv-ca/skills --skill expert`. To update: `npx skills update`.

No Node? On Claude Code:

```bash
git clone https://github.com/pv-ca/skills ~/src/pv-ca-skills && ~/src/pv-ca-skills/scripts/link-skills.sh
```

## Something wrong?

Open an issue and tell me what you typed, what the skill did, and what you expected. That's the most useful thing you can send me.

## License

[MIT](LICENSE)
