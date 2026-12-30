# Speed: which method, and how fast

**Round 2 changed the photo recipe and fixed the faces that failed. Read [Round 2: likeness](#round-2-likeness) first.** Timings and board tests below still stand.

Labels: **measured** = I ran it (commands at the end). **Sourced** = link. **Guess** = my judgement.

## The short version

- **Wind greedily from the current nail, but score each line by how much it really improves the picture**, using a true model of dark thread. Skip lines that cannot win. This is live: 24 to 41 new portraits a second in Chrome while dragging.
- **Cleverer searches barely help.** Swapping lines for 32 rounds or optimising all lines at once cut the face error by only 1 to 3% and took 30 to 57 times longer. I could barely tell the pictures apart.
- **The picture you feed in matters far more than the search.** In order: crop close to the face, count face errors more, raise local contrast, use thinner thread.
- **Blood helps a little, not everywhere.** Our best Blood beats TypeScript by about 1.35 times in Node but only 1.14 times in real Chrome, loses to it in Bun, and in Node and Chrome is 1.7 to 1.9 times slower than C with SIMD.
- **Real boards cost nothing extra.** Uneven nails, wrong count, measured thread and lines already wound all fit the same data layout.

## Round 2: likeness

### The short version

- **Smiles, eyes and expression now survive, and the X is gone.** The cure was the picture we ask for, not the search.
- **It passes the test against String Art App, by my eye.** Ours is clearer on the astronaut's smile and teeth, and has more tone in Mona Lisa's face and hair.
- **30 of 31 faces scored closer to the person than with the round 1 recipe.** 25 of those were new, varied photos with the face found automatically. The one that got worse is a man with a heavy dark beard and glasses.
- **One portrait takes about 30 to 35 ms in C with SIMD (Node).** A slower 85 to 105 ms version exists, but the judges could not tell it was better, so use the fast one for dragging and for the final result.
- **Finer thread is the next real gain.** 0.12 mm looks smoother and scores higher, but needs over 5,000 lines instead of 3,000.

### Pictures

In `council/lab/speed/pictures/round2/`:

| File | Shows |
|---|---|
| `before-after.png` | Six faces: photo, round 1, now, light on dark, finer thread. **Look at this first** |
| `against-rival.png` | String Art App, our fast version, our slow version, at equal size |
| `varied-faces.png` | 25 new faces: photo, round 1, now, light on dark |
| `hard-faces-beards.png` | The hardest faces and the attempts to fix them |
| `ceiling-and-finer-thread.png`, `dark-board-levels.png`, `why-the-x.png` | How I got there; made with earlier versions of the recipe |

The small picture in each corner is the view from about 3 m.

### Why faces broke

Thread can only darken. Round 1 asked for nearly white skin with dark eyes, but a line that darkens an eye must also cross the cheek. Those few lone lines made the X and hid the smile.

The fix is to ask for an even mid-grey weave everywhere, then make features by leaving threads out (teeth, whites of the eyes) or adding them (pupils, lips). No single line stands out any more.

### The recipe

`T` is the grey photo, stretched to use its full range, with the background replaced by flat grey (0.45). `blur(n)` is a soft blur of the picture's width divided by `n`. Solve at 256 px.

| | Black on light | Light on dark |
|---|---|---|
| Base grey | 0.52 | 0.66 |
| Broad light and shade | 0.20 x blur(16) | 0.20 x blur(16) |
| Shapes (nose, cheeks, lips) | 0.90 x (T - blur(28)) | 0.60 x (T - blur(28)) |
| Fine lines (eyelids, teeth) | 0.70 x (T - blur(90)) | 0.45 x (T - blur(90)) |
| Limit on brightening | Scaled by T / 0.8, between 0.25 and 1 | None |
| Lines | **3,000**; 2,000 is weaker but recognisable | Stops itself, usually 2,100 to 2,900 |
| Stop rule | At 3,000, or when no line helps | When no line helps |

- **What counts most:** background 10, face up to 30, eyes and mouth up to 80.
- **Letting black on light run on** past 3,000 lines (it stops at about 2,700 to 3,800) did not raise the score.
- **Light on dark needs no new solver**, only a different table from thread to brightness.

### Results (measured)

240 nails, 50 cm ring, 0.2 mm thread unless noted. The score comes from FaceNet, a face recognition model: 1 means "same person". It is noisy, so trust large gaps and your eyes.

| Version | First 6 faces | 25 new faces |
|---|---|---|
| Round 1 recipe | 0.47 | 0.46 |
| **Black on light, fast** | **0.77** | **0.73** |
| Black on light, with swapping | 0.78 | 0.72 |
| Black on light, 2,000 lines, with swapping | 0.73 | 0.71 |
| 0.12 mm thread, 300 nails, with swapping | 0.81 | 0.75 |
| Light on dark, with swapping | 0.67 | 0.64 |

The gain over round 1 includes the flat background and the new weights, not only the tones. I tuned the recipe on the first six. I then chose the brightening limit after seeing all 31, so the 25 are not a fully blind test.

**Against String Art App**, two photos, same judge: theirs 0.78, ours 0.81 fast and 0.80 with swapping. That gap is too small to prove anything alone. Theirs is a screenshot of its own drawing, so the thread is not drawn the same way. My verdict rests on looking. **A few other people should compare them blind.**

### Time per portrait

Middle of 48 solves, 3,000 lines, C with SIMD, 256 px. Photo preparation is not included.

| | Node | Bun |
|---|---|---|
| **Black on light, fast** | **30 to 35 ms** | 44 to 50 ms |
| Two swap rounds, extra | 54 to 68 ms | 77 to 89 ms |
| Light on dark, fast | 31 to 33 ms | 50 ms |
| 0.12 mm thread, 300 nails, fast | about 63 ms | not run |

- I did not time this version in Chrome, Blood or TypeScript. Swapping exists only in C.
- The fast version keeps round 1's best property: a shorter portrait is just the start of the list. Swapping loses it.
- Swapped results still join into one continuous thread, checked on six photos, with about 118 one-nail hops along the rim.

### What did not help

| Tried | Result |
|---|---|
| Swapping, 2 rounds | Solver error down about 2.5%; no reliable gain in likeness |
| Swapping, 200 rounds | 6.4 seconds, barely better than 2 rounds |
| Punishing "too dark" more | 2 and 4 times the price were worse on Mona Lisa |
| Judging error at several blur sizes | 5 to 13 seconds on the graphics card, no better than the right recipe |
| A learned image judge (LPIPS) to set the target | Low contrast, lower scores |
| Even more local contrast | Harsh |

### Faces that still fail

- **Dark beards.** Lips inside a beard become a false white mouth (`kohli`, `sethupathi`). The brightening limit only softens it. `sethupathi` is the one face that scored below round 1 (0.46 against 0.64).
- **Faces turned to the side**, most of all with a beard: Douglass has blotchy eyes and cheek.
- **Glasses with a strong smile** (`nandita`, `questlove`): the frame and the eyes tangle.
- **Light on dark** can leave eyes like holes (Douglass) and gaps between teeth (Ride). It scored higher on only 3 of 31 faces, so offer it as a choice, not the default.

### How far from the ceiling

If every line could have any strength instead of all or nothing, the best I reached was **0.94** on Jemison, Ride and the astronaut. Real whole lines now reach about **0.78 to 0.80** on the same three. Most of what is left is the grain of the thread itself, so finer thread closes it and cleverer searching does not. The 0.94 is the best I found, not a proven limit.

### Which versions to offer

My judgement, not a user test. These differ enough to be a real choice:

1. **Black on light**, close crop. The default.
2. **Light on dark**, same crop.
3. **Black on light, wider crop**, with hair and shoulders. Round 1 found that crop changes the picture most.
4. **Fine thread** (0.12 mm, 300 nails), labelled as the longer build.

Small changes in contrast look nearly the same side by side. Make that a slider.

### What Two Faces needs from the solver

Not built. This is reasoning, using the critic's advice of blue thread for the visible person and yellow for the hidden one.

- **Two targets**, one per person, and two darkness maps: one as seen in plain brightness, one through blue light.
- **Each thread colour darkens both maps by its own amount.** Blue mostly darkens the plain view; yellow mostly darkens the blue-light view. Measure these on real thread, because duller thread leaks.
- **A gain picture per map.** A line's worth is the sum over both, for each colour.
- **Two current nails**, one per thread. Each step takes the best line of either colour.
- Expect two to three times the work, so roughly 70 to 100 ms (guess).
- If thread order on the board matters (yellow over blue), this simple model is not enough. Test that first.

### Run round 2 again

From `council/lab/speed` in Git Bash. It needs an NVIDIA card, WSL with clang, and the `.venv` folder.

```bash
export BOARD=510.2 BG=.45; P=".venv/Scripts/python -W ignore"
$P src/auto.py ../prep/photos                 # finds faces in new photos
$P src/lines.py jemison,ride,astro,mona2      # makes the targets (8 = light board, 5 = dark board)
echo "g8 256 240 3000 lazy we 8 16 .2 0" | bash src/go.sh "jemisonR rideR astroR mona2R"
echo "nd 256 240 5000 lazy we 5 16 .2 2 .3" | DARK=1 bash src/go.sh "jemisonR rideR astroR mona2R"
$P src/judge.py jemisonR,rideR,astroR,mona2R g8,nd
node src/release.ts jemison,ride,astro,mona2 8   # times it and checks the single thread
```

The new photos and their licences are in `lab/prep/photos/SOURCES.md`. Some need credit, so check before showing them in public.

## The recommended method

1. **Prepare the picture.** Crop to the face, grey, stretch the tones, add local contrast. The tone recipe is in Round 2; the first one, which left skin near white, caused the stray lines across faces.
2. **Model the thread as solid.** Darkness adds up as threads cross; the light that gets through is `exp(-darkness)`, turned into perceived lightness with the usual 2.2 curve.
3. **Keep a "gain picture":** for each pixel, how much better the portrait gets if one more thread crosses it. A line's worth is the sum of gains under it. Face pixels count up to 4.8 times as much as background.
4. **From the current nail, take the line worth most.** Lay it, refresh the pixels it crossed, and repeat. Stop when nothing helps: the app never adds lines that hurt.
5. **Skip lines that cannot win.** Remember each line's last known worth. Laying thread nearly always lowers it, so an old value below the current best can be ignored. That is about 11 times fewer sums, and the result was the same or within 0.1% on all five photos.

Why this and not swapping: the output is already one continuous thread, and any shorter version is just the start of the list. So a "number of lines" slider needs no solving at all.

### Data layout

| Table | Type | Size at 192 px, 240 nails |
|---|---|---|
| Gain picture, stored twice (by columns and by rows) | i16 | 147 KB (fixed 256 KB in the prototype) |
| Target, weight | u8 | 37 KB each |
| Darkness, 1/1024 steps | u16 | 74 KB |
| Darkness to lightness | i32 | 33 KB |
| Line geometry: start, steps, position, slope, length factor | 5 x i32 | about 500 KB |
| Last known worth, nail by nail | i32 | 230 KB |

- Two copies of the gain picture let every line read a pixel and its neighbour side by side, whichever way it runs.
- Everything is an integer, so Blood, C and TypeScript agree exactly.
- Solve at **192 px**. 128, 192, 256 and 384 px scored about the same.

## Which method looks best (measured)

Five public-domain portraits, 288 nails, 0.2 mm thread, 612 mm board, up to 3,000 lines. Pictures were drawn by a separate renderer with solid thread at 0.17 mm a pixel, then blurred as if seen from about 3 m. Errors are percentages, averaged over the five; lower is better. "Likeness" is SSIM; higher is better.

**Same plain photo for each method:**

| Method | Error | Face error | Likeness |
|---|---|---|---|
| Usual hobby method (darkest line, subtract a constant), at its best setting | 6.41 | 5.98 | 0.702 |
| True-error greedy, 256 px | 5.70 | 5.60 | 0.737 |
| Add and remove lines freely, 32 rounds, 256 px | 5.62 | 5.45 | 0.754 |
| All lines at once by gradient descent, then 16 swap rounds, 192 px | 5.65 | 5.45 | 0.751 |

**Same prepared photo (face weight and local contrast), with time in native C on this PC:**

| Method | Error | Face error | Likeness | Time |
|---|---|---|---|---|
| **Recommended greedy** | 7.14 | 6.18 | 0.678 | **39 ms** |
| Swapping, 32 rounds | 7.16 | 6.09 | 0.689 | 1,196 ms |
| All at once, then 24 swap rounds | 7.20 | 6.14 | 0.686 | 2,232 ms |
| Recommended greedy, 0.12 mm thread, about 4,900 lines | 6.70 | 5.66 | 0.736 | 70 ms |

**Where the score and the eye disagree.** The second table has worse errors than the first, yet I prefer those pictures. Error is measured against the plain photo, so added contrast counts as a mistake. By eye it brings out eyes, nose and mouth that the plain version washes out. In a few places it is too harsh, so it should be a slider. This is one person's look, not a user test.

### What moves the picture

| Lever | Effect |
|---|---|
| Crop close to the face | The biggest change by eye (`compare-crops.png`) |
| Face counts more | Face error down 9 to 19% on three photos |
| Local contrast | Clearer features by eye, worse score |
| Thinner thread, more lines | Clearly smoother, but about 65% more winding |
| More nails (200 to 360) | Small and mixed |
| Swapping or whole-set search | Face error down 1 to 3%; overall error barely moves |

### Pictures

In `council/lab/speed/pictures/`:

- `compare-methods.png`: five photos, six versions. Look at this first.
- `compare-crops.png`: loose against tight crop.
- `compare-targets.png`, `compare-settings.png`: contrast, weights, nails and line counts.
- `first-look.png`: the first round, before the photo preparation was added.

## Timings (measured)

i7-14650HX, middle of 40 full solves over five photos, in milliseconds. All versions gave identical lines and darkness.

| Job | Engine | TypeScript | Blood, plain | Blood, masked | Blood, raw pointers | C | C with SIMD |
|---|---|---|---|---|---|---|---|
| 288 nails, 3,000 lines | Node 22 | 59.3 | 60.9 | 51.5 | **43.1** | 36.2 | **25.1** |
| 240 nails, 2,000 lines | Node 22 | 33.2 | 34.3 | 29.1 | **24.7** | 20.2 | **14.3** |
| 288 nails, 3,000 lines | Bun 1.3 | **49.2** | 62.9 | 62.1 | 63.8 | 45.7 | **35.3** |
| 240 nails, 2,000 lines | Bun 1.3 | **28.7** | 36.9 | 36.3 | 37.0 | 26.2 | **20.3** |
| 240 nails, 2,000 lines | Chrome 159 | 32.6 | 36.2 | not run | 28.5 | not run | **15.0** |

**Where Blood loses**

- Plain Blood is no faster than TypeScript in any engine. Bounds checks and 64-bit positions are the likely causes.
- Masking each index to a length checked once is safe and gains about 15% in Node. Raw pointers in the scoring loop gain about 28%, but give up Blood's memory safety there.
- Hand-written SIMD made Blood **slower**. It has the multiply-and-add (`i16x8.madd`), but I found no way to load one 32-bit pair into a chosen lane, which is what makes the C version fast.
- Safari uses the same JavaScript engine family as Bun, so TypeScript may win there too (guess, not tested).

## Can it be live? Yes

**Chrome drag test (measured):** 240 nails, 2,000 lines, 192 px, a new photo sent on every screen refresh for 4 seconds, solved and drawn at 700 px in one worker.

| Engine | New portraits a second | Input to picture | Late page frames |
|---|---|---|---|
| Blood, raw pointers | 28 | 36 ms | 0 of 660 |
| C with SIMD | 41 | 24 ms | 0 of 661 |
| TypeScript | 24 | 42 ms | 0 of 662 |

The test swapped between five photos already prepared. Cropping and preparing the photo on each frame is extra and was not timed.

| What the user changes | Work needed | Cost with Blood |
|---|---|---|
| Number of lines | Show fewer from the same list | Drawing only, about 4 ms |
| Crop, contrast, face weight, thread thickness | Full solve | about 25 to 30 ms, plus drawing |
| Nails moved or recounted | New geometry, then full solve | about 3 ms more |

**Flicker:** zooming 1% per frame kept 54% of the lines, but the blurred picture changed less than the photo itself did (1.13 against 1.49). For very slow drags (0.1% per frame) it changed more than the photo (0.74 against 0.26), so expect some shimmer in the threads. I measured this but did not watch it move.

### What each idea needs from the page

| Idea | Verdict |
|---|---|
| One worker that always takes the newest input | **Do this.** Needs nothing special |
| Several workers, one variation each | Good for "pick one of four". No shared memory needed |
| Many threads on one portrait | No. Each line depends on the last, about 13 microseconds apart. Also needs two security headers (COOP and COEP), and Blood 0.0.28 is single-threaded in WebAssembly |
| SIMD | Worth 1.4 times in C under Node; not reachable from Blood today |
| WebGPU | Not for this solver: thousands of tiny dependent steps (guess, not built). Chrome did offer a GPU here. Fine for drawing |
| Coarse first, then fine | Not needed on a PC. 128 px takes about 70% of the time, so keep it for slow phones |
| Warm start | Not needed on a PC, and it would lose the simple one-thread order |

## Planning for the board a person really made (measured)

It handles all of it. Nail positions are plain x, y pairs, thickness is one number, and lines already wound are laid down before solving. 510 mm board, 0.2 mm thread, 240 nails, up to 2,000 lines, five photos. These errors come from the solver's own model, so compare rows, not with the tables above.

| Situation | Old plan | Replanned | Solve |
|---|---|---|---|
| Perfect board | 11.60 | | 27.5 ms |
| Nails up to 2 mm off in each direction | 11.89 | 11.70 | 25.8 ms |
| Gaps 3% short | 17.51 | **11.77** | 26.1 ms |
| 237 nails, not 240 | 13.92 | **11.61** | 28.0 ms |
| Thread is 0.3 mm | 13.72 | **10.90**, stops near line 1,710 | 25.1 ms |
| 400 lines wound 7 nails off | | 12.19 | 21.3 ms |
| 1,000 lines wound 7 nails off | | 13.35 | 13.5 ms |
| Square frame | | 11.96 | 26.4 ms |

This agrees with maker's result. Replanning is quick enough to run after every wound line.

## Other approaches I looked at

| Source | What it does | Why not |
|---|---|---|
| [Birsak et al. 2018](https://www.peterwonka.net/Publications/pdfs/2018.EG.Birsak.StringArt.pdf) | Adds and removes lines, then finds one thread path. 256 pins; most results took 1.5 to 4.4 hours in MATLAB | I built its add/remove idea in fast form. Gain too small. Its importance map is worth copying, and is our face weight |
| [MöbiuString](https://arxiv.org/html/2611.33918), 2026 | Gradient descent with learned image losses, in colour | 7 to 11 minutes on a top GPU, plus nearly 3 minutes of setup |
| [string-art-studio](https://github.com/atomAltera/string-art-studio) | Greedy least squares, Rust in WebAssembly, in a worker | Closest to ours. So speed and method alone will not set us apart |
| [Radon transform tools](https://github.com/ThetaMogwai/String-Art-Generator) | Treats lines as a CT scan in reverse | Not tested. It is another way to find good lines, and the search is not what limits us |

I read the Birsak paper's text; the others through page summaries. I did not test learned (neural) losses. Round 2 did, and they did not help.

If lines are chosen freely, making them one thread is almost free: joining odd nails along the rim took about 125 to 145 one-nail hops, hidden at the edge.

## Main risks

1. **Some faces come out badly.** Round 2 fixed Mae Jemison's lost smile and the X. Beards and faces turned to the side are still the weak spot.
2. **The app needs a face finder.** Round 2 used Google's, and it found the face in all 25 new photos.
3. **Phones are untested.** A guess is 3 to 5 times slower, so roughly 100 to 150 ms a portrait.
4. **The thread model is unproven on a real board.** It ignores shadows, slack and nail width.
5. **Growing WebAssembly memory cuts off older views of it.** This broke my own test. Reserve memory up front, or use one engine per nail count.
6. **Blood is the slower choice today.** If Blood is a goal, ship the raw-pointer version with TypeScript as the fallback. If speed is the goal, C with SIMD wins.

## Not checked

- Any phone, Safari or Firefox; a GPU solver; neural losses; a wound board.
- Chrome ran hidden with an empty profile. I relied on the lead's note that this is allowed, plus the owner's "no limitations" for the council.

## Run it again

From `council/lab/speed` in Git Bash:

| What | Command |
|---|---|
| Prepare photos (needs numpy, Pillow, scipy) | `python src/prep.py "$(cygpath -m "$PWD")"` |
| Method tables | `bash run.sh < exp1.txt` and `bash run.sh < exp5.txt` |
| Contrast, weights, nails, lazy check, crops | `exp2.txt`, `exp3.txt`, `exp4.txt` the same way; `PHOTOS="jemisonT rideT" bash run.sh < exp6.txt` |
| Build the WebAssembly in WSL | `bash src/wasm.sh` |
| Engine timings and agreement check | `ROUNDS=40 node src/bench.ts`, `ROUNDS=40 bun src/bench.ts` |
| Real boards and flicker | `node src/board.ts` |
| Hidden Chrome test | `bun src/browser.ts` |

Experiments 2 and 3 were run on Lincoln, Jemison and Ride only (`PHOTOS="lincoln jemison ride"`). Blood versions are in `blood`, `blood-mask`, `blood-raw`, `blood-simd` and `blood-raw-simd`.

Photos, all marked public domain on Wikimedia Commons: [Lincoln](https://commons.wikimedia.org/wiki/File:Abraham_Lincoln_O-77_matte_collodion_print.jpg), [Douglass](https://commons.wikimedia.org/wiki/File:Frederick_Douglass_(circa_1879).jpg), [Jemison](https://commons.wikimedia.org/wiki/File:Mae_Carol_Jemison.jpg), [Mona Lisa](https://commons.wikimedia.org/wiki/File:Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg), [Ride](https://commons.wikimedia.org/wiki/File:Sally_Ride_(1984).jpg).
