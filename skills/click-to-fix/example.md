# Example: the page of a bakery, accepted in five clicks

Input, run on 2026-12-23: a page in Portuguese for an invented bakery, "Casa do Pão", given with

```bash
node session.mjs serve index.html
```

The clicks were made by a script that played the person: it knew only what the screen shows. An agent made the versions.
What each line means: `off` is "Something is off, I can't say where"; `offer` is the two versions, with what each one
does; `pick` is the choice; `point` is a click on a piece; `accept` is "Looks good".

In English, the first offer reads "More room above 'Today's bread'" and "A line between the button and the bread"; the
second, "The box of the corn bread like the other two" and "The three breads with no box around them".

Output, the unedited log of the session (`.refine/index.html/log.jsonl`):

```json
{"type":"off","when":"2026-12-23T15:19:54.501Z"}
{"type":"offer","labels":["Mais espaço antes de “Os pães de hoje”","Uma linha separando o botão dos pães"],"spot":{"key":"h2|Os pães de hoje|1","path":"body > section:nth-child(3) > h2:nth-child(1)","words":"Os pães de hoje","y":519,"width":1440,"height":900,"phone":false},"when":"2026-12-23T15:20:42.516Z"}
{"type":"pick","n":1,"when":"2026-12-23T15:22:36.559Z"}
{"type":"point","key":"h3|Milho|1","path":"body > section:nth-child(3) > div:nth-child(3) > article:nth-child(3) > h3:nth-child(1)","words":"Milho","y":751,"width":1440,"height":839,"when":"2026-12-23T15:25:46.600Z"}
{"type":"offer","labels":["O quadro do Milho igual aos outros dois","Os três pães sem quadro em volta"],"spot":{"type":"point","key":"h3|Milho|1","path":"body > section:nth-child(3) > div:nth-child(3) > article:nth-child(3) > h3:nth-child(1)","words":"Milho","y":751,"width":1440,"height":839,"when":"2026-12-23T15:25:46.600Z","phone":false},"when":"2026-12-23T15:27:02.610Z"}
{"type":"pick","n":1,"when":"2026-12-23T15:31:39.865Z"}
{"type":"accept","when":"2026-12-23T15:31:45.260Z"}
```
