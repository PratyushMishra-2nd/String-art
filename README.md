<div align="center">

# String Art

**Turn a photo of someone you love into one unbroken thread, then build it for real.**

3,800 straight lines. One black thread. No drawing. The planner is written in [Blood](https://github.com/anomalyco/blood).

<img src="docs/img/wind.webp" width="900" alt="A photo of the painting Girl with a Pearl Earring is chosen, and a single black thread winds between nails until her face appears">

### [▶ Try it with a photo](https://pratyushmishra-2nd.github.io/String-art/)

Your photo never leaves your device. No account, no upload. The first portrait downloads about 7 MB.

</div>

## Then hide someone behind them

<img src="docs/img/two.webp" width="900" alt="The girl drawn in blue and yellow thread. The light turns blue, and Abraham Lincoln appears in her place">

One ring, two people. In daylight you see the girl. Under a blue light, **Abraham Lincoln** looks back at you.

There is no trick picture underneath. Blue thread nearly disappears in blue light and yellow thread turns dark, so the planner winds both faces into the same ring at once: 300 nails and up to 8,000 lines.

## See it on a wall

<img src="docs/img/wall.webp" width="900" alt="The finished ring hangs on a plaster wall. A lamp moves across it and the shadows of the rim and nails swing round. The lamp turns blue, and Abraham Lincoln appears">

**Your pointer is the lamp.** Move it and the shadows of every nail and every thread move too. Scroll in until you can see single threads, or step back across the room. Then switch to the blue lamp.

Every thread is drawn at its real thickness, piled up in the order you would wind it. This one needs a laptop or a larger screen.

## Then build it for real

| | |
| --- | --- |
| <img src="docs/img/build.webp" width="440" alt="The winding screen. A huge number 19 is the next nail, and the half finished face is on the right"> | <img src="docs/img/template.webp" width="440" alt="The template screen. Six numbered pages cover the ring"> |
| **One nail at a time.** The next nail is large enough to read from a metre away, or it is read aloud | **Print, tape, hammer.** A true-size template marks and numbers every nail |

It is made for real hands and real mistakes:

- **It plans for the board you really made.** Wrong number of nails, uneven gaps, thicker thread? It plans again.
- **You can't lose your place.** Two nail numbers find it. So does a printed sheet, a saved file, or a square code.
- **The thread snapped, or you hit the wrong nail?** There is a button for that.

## What else is in it

- **About a second** from choosing a photo to a finished portrait, already framed on the face.
- **Rub the eyes or the smile** and they get more thread, while you watch.
- **Three versions:** close up, further back, and fine thread.
- **Give it away:** a film of the thread winding, a picture, or a link that unwraps itself.
- **Private by design:** the page is blocked from connecting anywhere else, and the build screens keep working offline.

## Run it yourself

You need [Bun](https://bun.sh).

```sh
git clone https://github.com/PratyushMishra-2nd/String-art.git
cd String-art
bun run serve
```

Then open http://127.0.0.1:4180. On Windows you can double-click `Open string art.cmd` instead.

## Why Blood

Every line is a choice. With 240 nails there are 28,680 possible lines, and the planner weighs the free ones that leave the current nail, thousands of times in a row. That is the part written in Blood, compiled to a 21 KB WebAssembly file.

The same planner exists three times: in Blood, in C and in TypeScript. **All three give exactly the same lines**, so the race is fair.

| Portrait | | Blood | TypeScript | C with SIMD |
| --- | --- | --- | --- | --- |
| One person, 4,000 lines | Chrome 159 | 85 | 98 | 50 |
| | Node 22 | 75 | 101 | 43 |
| | Bun 1.3 | 118 | 97 | 65 |
| Two people, 8,000 lines | Chrome 159 | 362 | 395 | 187 |
| | Node 22 | 321 | 440 | 194 |
| | Bun 1.3 | 474 | 364 | 279 |

Milliseconds for a whole portrait. Lower is better.

**Honest result:** Blood beats TypeScript by 9 to 15% in Chrome and by about 36% in Node. It loses by 20 to 30% in Bun. C with SIMD is still 1.7 to 1.9 times faster than Blood.

<details>
<summary>How this was measured</summary>

- Run it yourself: `node tools/bench.ts`, `bun tools/bench.ts`, or `bun tools/bench.ts chrome`.
- Middle of 24 runs on an Intel i7-14650HX laptop that was also doing other work. Your numbers will differ.
- Blood 0.0.28. C is clang with `-O3 -msimd128`. Both are WebAssembly.
- While a slider moves, Chrome plans a new portrait about 16 times a second.
- Phones are not measured. With the processor slowed 4 times, a 3,000-line portrait took 325 ms.

</details>

### What it looks like

This real code asks one question for one pixel: would another thread here make the picture better?

```rust
/// Error change at one pixel if one more thread of darkness `a` crossed it. Positive is better.
@inline(always) fn gain(target: [u8], care: [u8], dark: [u16], lut: [i32], p: u64, a: i32) -> i16 {
    let d: i32 = dark[p & 65535].to_i32()
    let q = d + a
    if q > 8191 { q = 8191 }
    if d > 8191 { d = 8191 }
    let t: i32 = target[p & 65535].to_i32() * 16
    let x = lut[d.to_u64() & 8191] - t
    let y = lut[q.to_u64() & 8191] - t
    let v = (((x * x - y * y) >> 6) * care[p & 65535].to_i32()) >> 4
    if v > 32767 { v = 32767 }
    if v < -32767 { v = -32767 }
    v.to_i16()
}
```

`care` is where you rubbed. All of it is in [`blood/thread.blood`](blood/thread.blood).

## Not proven yet

- **Nobody has wound one of these in real thread.** A real board will probably look darker than the screen.
- **The hidden person has only been seen on screen.** In our recognition test the hidden face was matched 19 times out of 35, and the front face 28. Some pairs will not work.
- It has not been tried on a real phone, in Safari or in Firefox.

If you build one, please open an issue with a photo of it.

## Work on it

| Command | What it does |
| --- | --- |
| `bun run serve` | builds `dist/` and serves it on this computer |
| `bun test` | runs 141 tests, in about a minute |
| `bash blood/build.sh` | builds the planner on Linux or WSL, with Blood 0.0.28 and clang |
| `bash blood/air/build.sh` | builds the sculpture's planner the same way |
| `bun bench/opening.ts` | winds the portrait on the first screen again |

The compiled `.wasm` is committed, so you only need Blood to change the planner.

| Where | What |
| --- | --- |
| `blood/`, `src/engine/` | the planner in Blood, its TypeScript twin, and the worker |
| `src/photo/` | finds the face and prepares the photo |
| `src/open.ts`, `src/floor.ts` | the screens, and the white line that leads through them |
| `src/make/` | everything for building it on a real board |
| `src/wall/` | the portrait as a lit object on a wall, in plain WebGL2 |
| `src/air.html`, `src/air/`, `blood/air/` | the 3D sculpture: thread in a ball of hoops that becomes a face from one spot. Open `/air.html` after `bun run serve` |
| `src/build.html`, `src/air/guide.ts`, `build.ts`, `along.ts` | how to build the sculpture for real: the cutting file, the winding list, and winding it nail by nail. Nobody has built one yet |
| `DECISIONS.md`, `council/` | what was chosen and why, with the critics' reports |

<details>
<summary>Putting it online</summary>

`dist/` is plain files, so any static host works.

- Turn on compression for `.wasm`, `.task` and `.tflite`. A first visit is then about 9 MB, 5.3 MB of it before the first portrait.
- Send the headers in `dist/_headers`. Cloudflare Pages and Netlify read that file. Elsewhere, set them by hand: they stop the photo workers from connecting anywhere.

</details>

## Credits

- Paintings and photos on this page: *Girl with a Pearl Earring* by Johannes Vermeer, *Mona Lisa* by Leonardo da Vinci, and Abraham Lincoln by Alexander Gardner. All public domain.
- People in the 3D sculpture (`src/air/first.json`, `src/air/step.json`): the [*Mona Lisa*](https://commons.wikimedia.org/wiki/File:Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg) by Leonardo da Vinci, [Abraham Lincoln](https://commons.wikimedia.org/wiki/File:Abraham_Lincoln_O-77_matte_collodion_print.jpg) by Alexander Gardner, and the astronaut [Mae Jemison](https://commons.wikimedia.org/wiki/File:Mae_Carol_Jemison.jpg), photo by NASA. All public domain. Each of our copies was compared with the picture on that page, dot by dot, and is the same. The girl who grows up is Marie Curie: [at 16](https://commons.wikimedia.org/wiki/File:Marie_Sklodowska_16_years_old.jpg) in 1883, [about 1900](https://commons.wikimedia.org/wiki/File:Marie_Curie,_portrait,_1900.jpg), and [about 1920](https://commons.wikimedia.org/wiki/File:Marie_Curie_c1920.jpg) by Henri Manuel, all public domain. Only the thread made from them is in this project (`src/air/grow.json`). `src/air/sample.png` holds the first three as small grey pictures with their outlines, so that they can be wound again in another shape. NASA does not endorse this project.
- Face finding: [MediaPipe](https://github.com/google-ai-edge/mediapipe) by Google, Apache 2.0, with its usage reporting removed. See `src/photo/models/NOTICE.txt`.
- Letters: [Anek Latin](https://github.com/EkType/Anek), SIL Open Font License.
