# String art

Turns a photo of someone you love into a portrait made from one thread wound around nails, then helps you build it on a real
board. The planner is written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. Photos never leave the device.

**Open it:** double-click `Open string art.cmd`. It needs [Bun](https://bun.sh) and no internet. The page is http://127.0.0.1:4180.

## What it does
- **Choose a photo or use the camera.** It finds the face, frames it and shows a finished portrait about a second later.
- **Which one is them?** Close up, further back, or fine thread.
- **More like them.** Rub the eyes or the smile for more thread. Move the photo, change the number of lines or the contrast.
- **Hide someone behind them.** Blue thread shows one person. In blue light, yellow thread shows another.
- **Give it.** A film of the thread winding, a picture, or a link that unwraps itself.
- **Make it for real.** Shopping list, a nail template to print, then one nail at a time in large numbers or read aloud. It plans for
  the board you really made, and helps when you lose your place, make a mistake or run out of thread.

## Not proven yet
- **Nobody has wound one of these in real thread.** A real board will probably look darker than the preview.
- **The hidden person has only been seen on screen.** In our recognition test the hidden face was matched 19 times out of 35, and the
  front face 28. Expect some pairs of photos to fail.
- Not tried on a real phone, in Safari or in Firefox. Tested in hidden Chrome at five screen sizes.
- "Looks better than other string art apps" is our opinion. Show friends two portraits without saying which is ours.

## Work on it
| Command | What it does |
| --- | --- |
| `bun run serve` | Builds `dist/` and serves it on this computer |
| `bun test` | Runs the tests |
| `bunx tsc --noEmit` | Checks the types |
| `bash blood/build.sh` | Builds the planner in WSL Ubuntu (Blood 0.0.28 and clang) |
| `bun bench/opening.ts` | Winds the portrait on the first screen again, after a change to the planner |
| `node tools/bench.ts`, `bun tools/bench.ts`, `bun tools/bench.ts chrome` | Measures speed |

`DECISIONS.md` says what was chosen and why, `DESIGN.md` how it looks, and `council/` holds the research and the critics' reports.

## Speed
Milliseconds for one whole portrait, middle of 24 runs, on an i7-14650HX that was also doing other work. All three planners give
exactly the same lines.

| Portrait | | Blood | TypeScript | C with SIMD |
| --- | --- | --- | --- | --- |
| One person, 4,000 lines | Chrome 159 | 85 | 98 | 50 |
| | Node 22 | 75 | 101 | 43 |
| | Bun 1.3 | 118 | 97 | 65 |
| Two people, 8,000 lines | Chrome 159 | 362 | 395 | 187 |
| | Node 22 | 321 | 440 | 194 |
| | Bun 1.3 | 474 | 364 | 279 |

Blood beats TypeScript by 9 to 15% in Chrome and by about 36% in Node. It loses by about 20 to 30% in Bun. C is 1.7 to 1.9 times faster than Blood.
In Chrome a portrait is planned again about 16 times a second while a slider moves. Phones are untested; with the processor slowed 4 times, a 3,000-line portrait took 325 ms.

## Putting it online
`dist/` is plain files, so any static host works.
- **Turn on compression for `.wasm`, `.task` and `.tflite`.** Then a first visit downloads about 9 MB, 5.3 MB of it before the first portrait.
- **Send the headers in `dist/_headers`.** Cloudflare Pages and Netlify read that file. Other hosts need them set by hand, because
  they are what stops the photo workers from connecting anywhere.
- **The photos in `council/lab/` are not in the app or in git.** Each has its own licence, listed in `council/lab/prep/photos/SOURCES.md`.
  Show the author and licence beside any you use, and do not advertise with children or living public figures.
- There is no licence file and no final name yet.
