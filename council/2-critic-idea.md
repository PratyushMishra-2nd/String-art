# Critic: the idea and the experience

Labels: **measured** = I ran it (commands at the end). **Sourced** = link. **Seen** = I looked at the council's own pictures or a rival's screen. **Opinion** = my judgement, no proof. My pictures are in `lab/critic-idea/out/`. "Match" is how closely a picture follows its photo: 1 is identical, 0 is unrelated.

## The short version

- **Two Faces survives, but not as proposed.** It worked on three new pairs of people, including dark skin and beards. But in red and cyan the thing on your wall is a blur of two people all day. Make it blue and yellow: one good portrait to the naked eye, a second person hidden behind.
- **It should not open the app.** The two-person tangle is the hardest picture we have to read. Open with one clear face, and offer the second person after someone likes the first.
- **Twelve features are a pile right now.** They put six different finger gestures, plus tilt, on one circle.
- **Two things matter more than half the list:** letting people choose the version that looks most like the person, and never losing a nine-hour build.
- **Cut:** the hidden letter, dragging nails, and rewards like "the left eye starts now".

## Findings, worst first

### 1. In red and cyan, the finished gift looks wrong almost all the time

**Wrong:** wild sells Two Faces as a secret that "survives in the real object". Without glasses the object shows both faces at once.

**Evidence (measured, `out/two.png`):**

| Pair (first + second person) | Red and cyan, naked eye: first / second | Yellow and blue, naked eye: first / second |
|---|---|---|
| Jemison + Douglass | 0.51 / 0.79 | 0.82 / -0.04 |
| Ride + Jemison | 0.56 / 0.85 | 0.79 / 0.01 |
| Lincoln + Ride | 0.31 / 0.83 | 0.89 / 0.04 |

The naked-eye scores use brightness only. The eye also sees colour, so a hint of the second face remains in yellow; look at the picture too.

**Hurts:** the gift maker, after 8 to 14 hours of winding, and anyone who visits without the glasses.

**Instead:** blue thread for the person everyone sees, yellow for the hidden one. Blue light, a blue filter or a phone view of the blue channel brings out the second.
- With bright thread the hidden face matches 0.81 to 0.89, as good as wild's cyan view.
- With duller thread and a poor filter it leaks: 0.73 to 0.80 for the right face, 0.45 to 0.64 for the wrong one (`out/yellow-blue-dull.png`). The everyday portrait stays good, at 0.85 to 0.89.

**Worth a test:** let the phone be the lens. Point its camera at the wall and the page shows only the blue channel, so nobody needs glasses. This is a guess; I did not try a camera.

### 2. The opening shows the hardest picture first, and the buttons come at six seconds

**Wrong:** wild's opening winds a two-person tangle, drifts a lens over it, then offers the buttons at 6 s. The visitor then gets a different thing: one person in black.

**Evidence:** wild's own timetable, and the tangle in `twofaces-build.png` and `out/two.png` (seen). Part-way pictures show no clear face until about 1,000 of 2,500 lines (`out/partway.png`), so the winding cannot carry the first seconds alone.

**Hurts:** the person from a video with ten seconds of patience.

**Instead:** see "My first ten seconds" below. Buttons are there from the first frame.

### 3. "Does it look like them?" has no screen of its own

**Wrong:** the council agrees likeness decides everything, but the flow goes from "Meet" to pluck, scrub and hide. Nobody is asked whether it looks right, and there is no comparison with the photo.

**Evidence:**
- Wild found a face that scored 0.85 and could not be recognised. The score cannot warn us, so the person must judge.
- Speed's Jemison has an X across the face and lost her smile (seen, `compare-methods.png`).
- Same photo, same solver, same 2,500 lines, but light thread on a dark board: the eyes are clearer on Jemison, Ride and Douglass. On the Mona Lisa it is worse, and Lincoln is about even (measured pictures, my eye, `out/dark-one.png`). So the best version depends on the photo.

**Hurts:** everyone, and first of all people whose photo the default handles badly.

**Instead:** show three or four versions side by side, including a dark board, and ask "Which one is them?" Speed says several workers with one variation each is a good use of the machine. Hold a finger down to see the photo. Then "touch to care" fixes what is left. Stringer and Polyatic already offer light thread on dark (seen), so leaving it out would put us behind.

### 4. Six finger gestures compete for one circle

**Wrong:** on the ring, a finger can drag the lens, wind time round the edge, pluck a thread, drag a nail, rub to care, and pull the loose end. Tilting moves the light. Controls also sit "at nail positions around the circle" and, in another line, "in thumb reach below".

**Evidence (measured for a 380 px ring on a phone):**

| Touch target | What is there |
|---|---|
| "Touch any thread" | 191 to 248 threads pass under one 44 px fingertip |
| "Drag a nail" | One nail every 5 px, so 9 under a fingertip |
| Ring edge as timeline | The ring touches both screen edges, where phones use a swipe for "back" (opinion: they will clash) |
| Thumb-size lens, 110 px | Shows about one eye. At 190 px you start to see a person; the whole ring is clearest (`out/lens-phone.png`) |

**Hurts:** phone users, who are most of the video crowd (opinion).

**Instead:** one gesture per screen. The timeline is a plain slider under the ring. The lens is at least half the ring, and pressing a button switches the whole ring.

### 5. The nine-hour builder is one line in the plan

**Wrong:** the build companion is idea 12, "Medium", and leans on maker. But maker's ten must-haves are half of the app, and the only gap no tested rival fills.

**Evidence:**
- Safari deletes a site's stored data after 7 days of use without touching that site. Apps added to the home screen are exempt (sourced: [WebKit](https://webkit.org/tracking-prevention/)). Someone who winds every other weekend can lose their place and their plan. No council report mentions this.
- "The left eye starts now" is not true of this method. Both eyes start in the first 250 lines and are nearly done by line 1,000: lines crossing the left eye fall from 33% to 8% to 1% (measured).

**Hurts:** the person halfway through.

**Instead:** give the build screen its own designer and as much time as the opening. Offer "Add to home screen" when a build starts. Put a recovery code or file on the printed sheet. Replace the eye reward with true ones: "Step back and look. This is the first time you can see them."

### 6. A photo of the couple is the likely gift input, and it fails

**Wrong:** someone making a gift of two people probably has one photo of both. The proposal asks for two separate photos and does not say what happens to this one.

**Evidence (measured):** two faces side by side in one ring, 3,000 lines. Neither is recognisable at normal size (`out/couple.png`), and cheek to cheek they are still poor (`out/couple-tight.png`). I pasted two portraits together, so a real couple photo should be tried.

**Instead:** find both faces, say "Two faces won't fit well in one ring", and offer two choices: hide one behind the other, or make a pair of rings. This is the most natural way into Two Faces, and the best argument for keeping it.

### 7. The visual direction is mostly described as distinct

**Wrong:** white wall, white disc, steel pins, black thread, few words. That is already Stringer: pale page, white disc, dark thread, a black button and a 3D view (seen, `lab/critic-idea/rival-looks.png`).

**What is truly ours:** the shared line that leaves the ring and becomes the next button's edge; thread left on a spool as progress; colour that means a second person.

**Weak spots:** letters wound between nails are slow to read (opinion). Never use them for the next nail number, which must be read from a metre away.

**Instead:** spend the design effort on the shared line and the spool. Let the board choice, light or dark, change the whole room. Build the opening screen and compare it with Stringer's in a screenshot before going on.

### 8. The gift link is fragile and arrives with no picture

**Evidence:**
- 2,500 lines make a link of about 3,300 characters, and Two Faces about 5,300. The list barely compresses: 2,501 bytes to 2,477 (measured).
- The largest QR code holds 2,953 bytes. One portrait just fits; Two Faces, at about 4,000 bytes, does not.
- I found no published limit for links in WhatsApp, so this must be tested on a phone.
- Without a server, the chat preview is the same generic picture for everyone.

**Instead:** make the film and a still picture the main gift, through the phone's own share sheet. Keep the link as the second option. A small copy of the photo could make a shorter link, since the solver gives the same lines in every engine speed tried. At 128 px it was 1,200 to 2,000 characters on three faces (measured), but I did not check that the portrait survives. It also puts the photo inside the link, so tell the user.

### 9. The camera comes first, but its evidence is weak

**Evidence:**
- In `mirror.png` the live row loses the face in three of six frames, and the solved-from-scratch row is weak too (seen). The clip is badly lit, as wild says.
- Apps such as Instagram open links in their own browser, where the camera may be blocked. My sources are thin: a [Meta forum post](https://developers.facebook.com/community/threads/432379558191221) and a [troubleshooting guide](https://argosidentity.mintlify.app/en/idcheck/getting-started/webview-camera-troubleshooting).
- Asking for a camera on arrival can feel pushy (opinion).

**Instead:** "Choose a photo" is the main button and the camera is second. People who refuse lose nothing. Use the full photo treatment on the frame they keep, not the live one.
Speed's full solve reaches 24 to 41 portraits a second on this PC, so build that first. Add wild's nail-moving method only if the picture shimmers.

### 10. "One thread the whole way through" stops being true

Two Faces is two threads with about 15 colour changes. Don't promise "one continuous thread" on that screen. Say "two threads, one ring", and tell the builder to park the idle spool on a nail (opinion).

## Verdict on every feature

| # | Feature | Verdict | Why |
|---|---|---|---|
| 1 | Two Faces | **Change** | Blue and yellow, offered after the first portrait, whole-ring reveal |
| 2 | Living Thread | **Change** | Second button, not the opening; full solve first |
| 3 | Pluck and pull | **Change** | Keep the pluck as a small delight. Drop dragging nails: nobody needs it and nails are 5 px apart |
| 4 | Become | **Change** | Use it as the way one portrait turns into the next, not as a feature. "You at 5 and now" can be a film option |
| 5 | Unwrap link | **Build** | Good present, but second to the film |
| 6 | Touch to care | **Build** | The only fix for "that isn't her" that needs no jargon. Test that it helps |
| 7 | Letter in the thread | **Drop** | See below |
| 8 | Room and light | **Change** | Nail shadows and a still room, yes. Tilt can wait |
| 9 | Thread time | **Build** | Cheap: it is the start of the same list. A plain slider |
| 10 | The film | **Build, move up** | The share that shows a picture in every chat |
| 11 | Sound | **Change** | One pluck sound, and a tick in the build player. No soundtrack |
| 12 | Build companion | **Build, double the effort** | The gap no tested rival fills |
| 13 | Any outline | **Later** | One rival has it; adds nothing to likeness |
| 14 | True 3D | **Drop** | Wild doubts it too |
| 15 | Wind together | **Drop** | Needs a server and a crowd |

**The letter, fairly:** it costs almost nothing in quality. One bit on every line scored 0.927 against 0.929 without (measured, `out/letter.png`). My objections are different. Nobody can read it from the wall, because the winding order is not visible. Re-planning a build would rewrite the rest of the message. And the link can simply carry a note. Put a dedication on the printed sheet and in the unwrap instead.

## The case against Two Faces, at its strongest

1. The everyday view is worse than either portrait alone. That is what hangs on the wall.
2. Each filtered view has only about 62% of the light-to-dark range of the same person alone in black (measured: 48 against 77 out of 255). An app can boost that on screen; a wall cannot.
3. It takes 4,000 lines, 8 to 14 hours, instead of 5 to 9.
4. It needs special thread colours and a filter, and nobody has tested any real ones.
5. A single visitor with one photo cannot use it.
6. The most-shared picture from it is the least readable one.

**Does it survive? Yes, with the changes.** I expected it to fail on dark skin and beards and it did not: in all three new pairs I could tell both people apart, and the filtered views score 0.78 to 0.90. I found no string art tool that does it. Blue and yellow answers objection 1 and most of 6. Offering it second answers 5.

**But it is the best surprise, not the reason to stay.** The reason is a portrait that looks like the person. If that is not better than String Art App's, Two Faces only doubles a weak picture. So bet on likeness first, then on this. If the blue and yellow patch fails with real thread, keep it as a screen-only gift and don't offer the wall version.

## My first ten seconds

| Time | What happens |
|---|---|
| 0 s | One finished, clear portrait fills the width. "A portrait made from one thread." **Choose a photo** is large, **Use my camera** is smaller. Both work now |
| 0.5 to 3 s | The thread unwinds to bare nails and winds back. The buttons never move |
| Tap | The phone's photo picker opens |
| About 1 s after choosing | Their portrait, already framed on the face, wound in place of ours |
| Next | "Which one is them?" with three or four versions |

With reduced motion on, the finished portrait stays still.

## My order of screens

1. **Open:** one portrait, two buttons.
2. **Choose:** which version is them. Hold to see the photo.
3. **Fix:** rub what matters; one slider for lines. A drawer for the rest.
4. **Keep:** the finished ring. From here, three doors:
   - **Hide someone behind them** (Two Faces)
   - **Give it** (film, picture, link)
   - **Make it for real** (board check, then the build screen)

A returning builder skips all this and lands on their next nail.

## What is missing

1. A choice between versions, with a dark board among them.
2. Comparison with the photo.
3. Honest help with a bad photo: "The eyes are in shadow. Try one facing a window." No score can do this alone, so use face finding and lighting checks.
4. What to do with a photo of two people.
5. Saving that survives Safari's clean-up, plus a way to recover a build on another phone.
6. Colour names, not just colours, whenever the builder must swap thread, for people who can't tell them apart.

## What must not be lost

- Maker's planning for the board you really made, "I made a mistake" and "I'm lost". This is the most useful idea in the council.
- The same thread turning into your picture, with no loading screen.
- No settings wall, no accounts, no gallery.
- Wild's honesty about failures, especially that the score cannot replace looking.
- Touch to care.
- Speed's finding that fewer lines is just the start of the same list, and that the app stops when more thread would hurt.
- Everything needed to finish is free.

## Limits

- My pictures use wild's solver, with face positions placed by hand. The final solver will look different, so repeat the dark-board test with it.
- Likeness is my own eye on five public photos of well-known people. Knowing who they are makes them easier to see. Ask someone to name the people without being told.
- No real thread, filter, blue light, phone or phone browser was tested. No screen was built or run in a browser.
- The filter and thread colours are estimates.

## Rerun

From `council/lab/critic-idea`, in Git Bash:

- `W=0.1024 node two.mjs`: Two Faces on three pairs, in both colour schemes
- `W=0.1024 node rest.mjs`: fingertip counts, eye timing, letter cost, link length, part-way pictures, couple photo
- `W=0.1024 node dark.mjs`: dark board, close couple photo, and Two Faces on a dark board (no better: `out/dark-two.png`)
