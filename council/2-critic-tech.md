# Critic: the engine and the numbers

Labels: **measured** = I ran it. **Sourced** = link. **Guess** = my judgement. Scripts are in `council/lab/critic-tech/`; run them from there. The `.ts` ones need Bun, the `.py` ones `../speed/.venv/Scripts/python`. I deleted the bulky drawings, so run `pictures.ts faces out/pics` before any scoring script, and `ship.mjs` before `rival.py`.

## Verdict

**Build the app on this engine for black thread on a light board. Fix finding 1 first; it is a few lines.** The solver is sound: I found no crash and no way to make the raw pointers leave their arrays.

**Two features are not ready to be promised:** the dark board and the hidden face in Two Faces. The faults are in the pictures, not the code.

`board.ts` and `tone.ts` changed at 02:27 while I was testing. All picture scores below are for the version after that change. A copy with hashes is in `frozen/`.

## Findings, worst first

### 1. One bad wish locks the engine for good
- **What happens:** if a wish cannot be copied to the worker, `postMessage` throws after `busy` has been set. That wish fails, or hangs if it was queued. Every later wish then hangs with no error.
- **Reproduce:** `bun door.ts`, lines "wish that cannot be copied", "queued behind a solve" and "photo buffer already transferred away".
- **Who meets it:** nobody through today's screens, as far as I read them. It takes one stray function in a wish, or one photo buffer handed to another worker.
- **Fix:** in `go()` in `src/engine/index.ts`, catch the throw, fail that job, clear `busy` and start the next. Add a test.

### 2. The dark board loses people and their smiles, and the newest recipe made it worse
35 people, drawn by my own renderer. "Recognised" means a face recogniser (FaceNet) picks the right person out of the 35.

| Version | Recognised | Smiles halved or gone, of 21 |
|---|---|---|
| Black on light | 33 | 5 |
| Dark board, recipe before 02:27 | 22 | 15 |
| **Dark board, recipe now** | **13** | **15** |
| Dark board now, 0.12 mm thread, 300 nails | 23 | 11 |

- A second recogniser gives 23, 12, 9 and 13, so it also puts the new recipe last.
- Smiles are read by Google's face tool. A picture where it finds no face counts as a lost smile, so its counts are a little harsh.
- By eye (`pictures/dark-sheet.png`), eyes become holes and faces look older and harsher. The old recipe is paler but kinder. This breaks pass mark 2.
- **Reproduce:** `more.ts dark 0` to `4`, `olddark.ts 0` to `3`, `deadend.ts`, then `darkscore.py`.
- **Who meets it:** everyone. It is the second of the four versions offered.
- **Fix:** put the old recipe back for now, and try it with fine thread (I did not test that pair). Until it passes, don't offer dark as an equal choice.

### 3. Two Faces: the hidden person is not recognisable

| Weight of the hidden face | Front person recognised, daylight | Hidden person recognised, blue light |
|---|---|---|
| 0.5 (now) | 26 of 35 | **4 of 35** |
| 1 (my test) | 16 of 35 | 15 of 35 |

- Pure chance is 1 of 35. The second recogniser gives 17 and 1 now, 7 and 6 at equal weight.
- The front person's dark eyes and brows turn bright in blue light, so they leave white blanks on the hidden face (`pictures/two-sheet.png`).
- With duller thread and a leaky blue light (my guess at real values), the hidden face fades further: 1 of 35.
- The good half: in daylight the hidden person stays hidden (0 of 35).
- **Reproduce:** `more.ts two 0` to `4`, `more.py`, then `hid.ts 0` to `4`, `hid.py`.
- **Who meets it:** everyone who tries the feature.
- **Fix:** let the user choose the balance, or start near equal. Try matching the two faces' eye positions before solving. Don't write "the second person appears" until it does.

### 4. A real light board will look darker than the preview
- Threads hang above the board and shade it. The model counts thread that covers the board but not the light it blocks.
- **Evidence:** in [a photo of a finished piece](https://melvyn-perard.me/en/project/dali-string-art/), the wall seen between threads has only 0.62 of the light of the bare wall beside it, and 0.39 in dense areas (`gaps.py`, `pictures/dali_crop.png`). It is one photo of a ring standing off a wall, so nails in a board may lose less.
- Applying that loss to our plans:

| Case | Light left, bare board = 1 | Lightness as seen |
|---|---|---|
| Preview | 0.34 | 0.61 |
| Shade as in that photo | 0.21 | 0.49 |
| Even light from all sides, my upper limit | 0.10 | 0.34 |

- **Likeness survives.** 33 of 35 were still recognised in both shaded cases. The harm is a builder's surprise, not a lost face.
- **Reproduce:** `pictures.ts faces out/pics`, then `likeness.py`.
- **Who meets it:** every builder.
- **Fix:** add a "how it will look on a wall" view with the shade in it, and say that front light helps. Photograph one real board to set the amount.

### 5. The likeness score cannot carry the weight put on it
- **It is noisy.** Turning the ring by tenths of a nail gap moves the astronaut from 0.40 to 0.70 (standard deviation 0.10) and Mona Lisa from 0.56 to 0.76 (0.05).
- **It cannot see darkness.** It stretches the tones first, so a board far too dark scores the same.
- **Raw scores are not equal across skin tones.** Photos of two different dark-skinned people already score 0.25 alike, against 0.12 for light-skinned people. The same raw score therefore means less for dark skin.
- **Fix:** use "is the right person picked out of the crowd", average over several ring turns, report by skin tone, and ask people.

### 6. Dark skin is drawn much lighter than it is
- Middle skin lightness goes from 0.40 in the photo to 0.58 in thread for dark-skinned people, and from 0.55 to 0.63 for light-skinned people. The spread between people shrinks from 0.116 to 0.043.
- The order is kept (correlation 0.90), and likeness is even: 12 of 13 dark, 12 of 13 medium and 9 of 9 light recognised.
- **Reproduce:** the end of `more.py`. **Who meets it:** every dark-skinned person, who may feel lightened.
- **Fix:** let skin tone move the recipe's base grey, and check it with people it affects.

### 7. Smaller faults

| Fault | Reproduce | Likely? | Fix |
|---|---|---|---|
| Rubbing changes tones elsewhere. `tone.ts` reads skin from `care` 20 to 40, and the brush lifts pixels out of that band. Rubbing a whole face moved the skin reading by over 0.08 on 5 of 48 photos, 0.22 at worst | `rub.ts` | Yes, for keen rubbers | Measure skin once, from the untouched `care` |
| "Nothing helps" means "nothing helps from this nail". At the stop, a middle of 577 useful lines were free elsewhere on light boards, 1,571 on dark. Carrying on cut the error by only about 0.3% | `deadend.ts` | Common, barely visible | Hop along the rim to a nail that still has a useful line, or soften the words |
| Re-planning near the end of a very long Two Faces plan, with nothing changed, gave other lines in 9 of 16 cases, from about 480 fewer to 1,085 more. At 4,000 lines: 2 of 16, same total. Wound lines are always kept | `resume.ts` | Rare | Store why a run ended, and don't refill a run that stopped itself |
| Chrome-type and Safari-type engines plan different lines for the same photo in 17 of 192 cases. The last digit of `Math.sin` in the nail places differs | `hash.ts` in Node and Bun | Rare; harmless while links carry the lines | Round nail places to a millionth. That gave 0 of 96 |
| Blood and TypeScript differ in Two Faces when thread is wider than a solver pixel (about 2 mm on a 51 cm board). Both read the light table wrongly there | `fuzz.ts` | No: the build screens refuse such thread | Limit `a` to 1,024 in both `gainTwo` copies |
| Accepted in silence: a board 0 mm wide, `NaN` contrast, nails given in millimetres, more than 16,384 lines (still says "asked") | `door.ts` | Only through a bug in our screens | Refuse them in `solve` |
| A waiting wish keeps the caller's own photo buffer, so changing it changes the wish | `door.ts` | Only if a buffer is reused | Copy it, or say so in the contract |

## Claims checked

| Claim | Verdict | My numbers |
|---|---|---|
| Raw pointers stay inside their arrays | **Holds** | 73 million lines over 10 layouts, 2 to 512 nails: none left the picture. The start nail is checked, and every write is masked |
| The shipped `.wasm` comes from this source | **Holds** | Rebuilt in my own folder: same hash, for the C copy too |
| Blood and TypeScript give the same lines | **Partly** | Same in all 3,517 random wishes with one colour or normal thread. With very thick thread in Two Faces, 164 of 553 differ |
| TypeScript takes over when Blood fails | **Holds** | Their tests pass, and I found no fault reading the code. I did not break Blood half-way in a real browser |
| Newest wish wins; closing is clean | **Holds** | 500 wishes at once: 2 solved, the last one right. Closing during a solve returns null. Finding 1 is the exception |
| Any board, wound lines kept | **Holds** | Clustered, collinear, duplicate and 3-nail boards all work |
| Blood beats TypeScript 1.35 times in Node, 1.14 in Chrome, loses in Bun | **Holds** | 1.35 to 1.42, 1.12, and 0.83 |
| C with SIMD is 1.7 to 1.9 times faster than Blood | **Holds** | 1.7 in Node, 1.8 in Chrome |
| 24 to 41 new portraits a second while dragging | **Wrong for what ships** | 13 to 15 with Blood on a busy PC. The claim was for 2,000 lines at 192 px; we ship 3,000 at 256 |
| Phones: 100 to 150 ms a portrait (a guess) | **Probably wrong** | Chromium slowed 4 times: 325 ms. Slowed 6 times: 497 ms, and Two Faces 1.1 s |
| First portrait in about a second | **Partly** | Engine 104 ms from cold. First photo with the face models already loaded: about 0.8 s. Loading 21 MB of models was not timed |
| Ours looks better than String Art App | **Not proven** | See below |
| Likeness 0.77 and 0.73 | **Not repeated exactly** | 0.65 with a new renderer, framing and 35 people, so not comparable |
| A 0.2 mm plan holds up elsewhere | **Holds** | My renderer and theirs agree on light to 0.003. With thread 25% thinner or thicker, 33 of 35 still recognised |
| 3,000 lines cover about 67% | **Holds** | 66% |
| Finer thread is the next real gain | **Holds** | 34 of 35 recognised, 0.73 against 0.65 |

### Beside String Art App
Same two photos, final recipe (`rival.py`, `pictures/rival-sheet.png`):

| | Mona Lisa | Astronaut |
|---|---|---|
| String Art App | 0.78 | 0.75 |
| Ours, same framing | 0.70 | 0.47 |
| Ours, the app's own framing | 0.69 | 0.64 |
| Ours, fine thread | 0.75 | 0.77 |

- The old claim was 0.81 to 0.78 in our favour. The same judge now favours them, by about two to three times its noise.
- A second judge disagrees: 0.52 and 0.30 for theirs, 0.60 and 0.32 for ours in the app's framing. Two photos cannot settle it.
- **By my eye it is a draw.** Our astronaut has better teeth and a cleaner smile. Their Mona Lisa has stronger features. Theirs is a screenshot drawn their way.
- Pass mark 1 needs a few people to compare them blind.

## What I could not check
- **A real board.** Shade comes from one photo; the thread colours for Two Faces are guesses.
- **Real phones, Safari and Firefox.** Slowing Chromium is only a rough stand-in, and I used Bun for Safari's engine family.
- **People's opinions.** "By eye" is mine alone.
- **Timings on a quiet machine.** Others were working (processor about 44% busy), so trust the ratios more than the milliseconds.
- **The full wait after choosing a photo**, with a cold load, in the finished page.
- **Speed's 30-of-31 result**, the swapping results, and maker's rival and mistake tables. I did not repeat them.
- **The final screens.** They were still being written.
