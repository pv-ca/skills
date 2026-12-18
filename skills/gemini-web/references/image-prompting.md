# Writing image prompts for Gemini web

Read before writing any `--mode image` prompt. Compiled 2026-12-17 from Google's own guides (sources at the end); `[G]` marks a term Google's pages use, the rest is standard film and photo vocabulary. Lines marked `(not verified)` come from general knowledge, not a source read.

## Principles (Google)

- **Brief an artist, not a search box.** Write full sentences that describe the scene; keyword lists ("tag soup") do worse. Describe the thing instead of naming a category (G1, G4).
- **Say what the image is for.** Purpose and audience change the result: "a minimalist wordmark for frosted glass packaging" beats "a logo" (G1, G7).
- **Ask for an image in the first words** ("Generate an image of", "Create", "Draw"), or the model may answer in text (G6, G7). The script adds this frame to plain prompts; keep the request explicit anyway.
- **Order:** subject, action, location, composition, style and specs (G2, G3). For a photoreal shot: "A photorealistic [shot] of [subject] in [setting]. [Light]. Shot from a [angle] with a [lens]." (G1). For complex scenes, describe background, then midground, then foreground (G1, G7).
- **Phrase exclusions positively:** "an empty, deserted street", not "no cars" (G1, G7). Keep "no X" for short exclusions such as "no logos, no watermarks, no extra text" (G2).
- **Edit, do not regenerate.** One short change per turn, then a keep clause: "Change the mug to matte black. Keep everything else exactly the same." (G1, G2, G3). Branch from a sharp master, 1 or 2 edits deep; long edit chains lose quality (G2).
- **Text in the image:** quote the exact string and give font style, colour (HEX works) and placement: `"FEIRA DE CERÂMICA" in bold terracotta sans-serif, top third` (G3, G7). Text you do not specify gets invented filler (G2). Keep strings short; check pt-BR spelling, since Portuguese is not on Google's best-supported list (G1).
- **Aspect ratio:** pass `--aspect W:H` and say it in prose ("9:16 vertical poster", "21:9 cinematic wide") (G3).
- **References (`--ref`):** label each one's role: "Use image 1 for the character's face, image 2 for the palette" (G2, G3). For a consistent character, lock identity ("facial features must match image 1"), change only pose, expression or angle, one image at a time (G4, G5).
- **Grounding:** newer models can use Search for current or factual visuals; still check the facts in infographics (G2, G3).
- **Styles:** the app's `@style` presets (for example the account's `ns3` style) cannot be chosen through this script; describe the style in words instead.

## Vocabulary the model understands

Use the precise term, not a description of it. Portuguese film terms in parentheses.

- **Shot size (plano):** extreme wide or establishing (plano geral); wide shot [G]; full shot (plano inteiro); medium wide, knees up; cowboy shot, mid-thigh (plano americano); medium shot, waist up (plano médio); medium close-up, chest up; close-up [G] (primeiro plano); extreme close-up [G] (primeiríssimo plano / plano detalhe); macro shot [G]; insert or detail shot.
- **Framing:** single, two-shot, over-the-shoulder (OTS), point of view (POV), portrait [G].
- **Angle:** eye level (neutral); low angle [G] (contra-plongée: power); high angle (plongée: vulnerability); overhead, bird's-eye, top-down [G]; aerial [G]; worm's-eye, from below [G]; Dutch tilt (unease); elevated 45-degree [G].
- **Camera height:** ground, knee, hip, shoulder, eye level, overhead.
- **Lens:** 10 to 24 mm ultra-wide (exaggerated depth, edge distortion) [G]; 24 to 35 mm wide, environmental ("24mm low-angle wide" [G]); 50 mm normal perspective; 85 to 135 mm portrait, background compression ("85mm shallow-depth close-up" [G]); 60 to 105 mm macro [G]; 100 to 400 mm telephoto, strong compression [G]; fisheye [G]; tilt-shift (miniature look).
- **Focus:** shallow depth of field, "f/1.8" [G]; bokeh [G]; soft focus [G]; deep focus, everything sharp; rack focus; motion blur [G]; sharp focus [G].
- **Light:** key, fill, back or rim light; three-point, "three-point softbox setup" [G]; high-key or low-key; hard or soft, diffused [G]; motivated light, practicals ("lit only by the amber lamp" [G]); natural window light [G]; golden hour [G], blue hour, overcast [G]; Rembrandt (lit triangle under the eye on the shadow side); chiaroscuro; silhouette; colour temperature, warm or cold [G].
- **Composition:** subject "in the left third", "clean space on the right for copy", negative space [G]; rule of thirds, leading lines, symmetry, frame within a frame, foreground layering (not verified).
- **Film and grade:** "medium-format 6x7 film", "warm 400-speed colour negative" [G]; black and white, polaroid, film noir, duotone naming both colours [G]; "cinematic grade with muted teal tones" [G]; HDR [G].
- **Material and texture:** "made of", "in the shape of" [G]; matte, brushed steel, soft velvet [G]; "visible skin pores", "natural fabric weave" [G]. Asking for small imperfections avoids the plastic studio look (G2).

## Decupagem: a shot list becomes prompts

Decupagem breaks a scene into shots, each with camera position, movement, lens and what is in frame. The model takes no shot table, so turn each planned shot into one prompt that states shot size, angle, height, lens, focus, light and blocking, with a fixed `--aspect`. Generate shot by shot, with the identity lock and keep clause above, so the sequence stays consistent. (The table-to-prompt conversion is our method, not a Google instruction.)

## Failures and fixes

- **Garbled or small text:** quote it, keep it short, fix it in an edit turn, or add it later in a layout tool (G3, G5).
- **Untouched areas drift during an edit:** add the keep clause; name the area (G2).
- **Plastic-looking people:** describe skin texture, vary the pose, name the light bounce; avoid "airbrushed, HDR, CGI sheen, stock-photo pose" (G2).
- **Phantom lights or logos:** name every light source and add "no logos, no extra text" (G2).
- **Hands and counts** (not in Google's pages; our fix): state the count and arrangement ("three cups in a row, left to right: ..."; "both hands visible, relaxed, five fingers each"), or frame the hands out.
- **Text reply instead of an image:** on 2026-12-17 a 3,860-character prompt on Neon came back as "só consigo gerar texto" while `auto` drew it. Shorten the prompt or split it into an image and edit turns before switching model.

## Template

> Create a [medium or style] image for [purpose and audience]. [Shot size], [angle] from [camera height], [lens mm], [focus]. [Subject with concrete attributes, material, texture] [action] in [setting: background, then midground, then foreground]. Light: [key source and direction, quality, time of day, colour temperature]. Composition: [placement, space for copy]. Look: [film stock, grade, palette HEX]. Text: "[EXACT TEXT]" in [font style], [colour], [placement]. [Aspect ratio]. Avoid: [short list].

A JSON brief through `--prompt-file` works too: the script frames it, and the model reads it as text (Google documents no JSON format).

## Sources

- G1 https://aistudio.google.com/docs/image-generation
- G2 https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana
- G3 https://blog.google/products/gemini/prompting-tips-nano-banana-pro/
- G4 https://dev.to/googleai/nano-banana-pro-prompting-guide-strategies-1h9n
- G5 https://blog.google/products/gemini/image-generation-prompting-tips/
- G6 https://support.google.com/gemini/answer/14286560
- G7 https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/capabilities/gemini-image-generation-best-practices
- Film vocabulary: StudioBinder guides to camera shots and lighting; Wikipedia "Rembrandt lighting" and "Decupagem".
