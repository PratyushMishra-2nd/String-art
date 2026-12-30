# Wild: features and experience

Labels: **measured** = I ran it (commands at the end). **Sourced** = link given. **Guess** = my judgement.

## The short version

- **Signature: Two Faces.** One ring, two people. Red thread draws one, cyan thread draws the other. Look through a red filter and you see her; through a cyan filter, him. It works on screen by dragging a lens, and on the wall with cheap 3D glasses.
- **Opening act: the Living Thread.** Turn on the camera and one thread keeps re-pegging itself into your moving face. Hold still and it sharpens. Press the button and that is your portrait.
- Both rest on one piece of maths: moving a few nails of an existing thread instead of starting again. It already runs in plain JavaScript.
- The main risk is photo preparation. Bad prep made both ideas look like failures; better prep made the same faces recognisable.

## What people get today

- Free tools already do photo to pattern, watching the lines appear, colour, voice, templates and video export (sourced: [String Art App](https://stringartapp.com/en/), [Polyatic](https://polyatic.com/string-art-generator/), and `1-maker.md`).
- Polyatic's first screen waits with "Open a photo to start" (sourced, its page text).
- In six searches I found no string art tool with live camera input, two portraits split by filters, or a message hidden in the thread. That is not proof that none exists.
- The two-picture idea is proven in other media: Insane51's [murals](https://www.dailymotion.com/video/x7x3jmn) show one painting per eye through 3D glasses. In thread, a 2019 [paper](https://makinteract.kaist.ac.kr/files/2019/Je_SpiderWeb_CAV19.pdf) put a heart and a circle on two sides of a cube, not faces.

## The ideas, ranked by what they add

Sizes are rough guesses. "Core" means the coherent app I would build.

| # | Idea | Size | Core? |
|---|---|---|---|
| 1 | Two Faces | Medium | Yes |
| 2 | Living Thread | Medium | Yes |
| 3 | Pluck and pull | Medium | Yes |
| 4 | Become | Small | Yes |
| 5 | Unwrap: a link that winds itself | Medium | Yes |
| 6 | Touch to care | Small | Yes |
| 7 | A letter in the thread | Medium | Yes |
| 8 | The room and the light | Medium | Yes |
| 9 | Thread time | Small | Yes |
| 10 | The film | Medium | Yes |
| 11 | Sound of the thread | Small | Yes, off until touched |
| 12 | Build companion that knows the picture | Medium | Yes, with "maker" |
| 13 | Any outline as the frame | Medium | Later |
| 14 | True 3D portrait | Large | Later |
| 15 | Wind it together | Large | Later |

**1. Two Faces.** You add a second photo. The ring turns into a red and cyan tangle with a round lens on it. Drag the lens: she appears inside it. Flip the lens: he does.
*Why it lands:* it is a secret you can hand to someone, and it suits couples, parent and child, or then and now. *Needs:* good face alignment, bright threads, and colour swaps while winding.

**2. Living Thread.** The camera feed becomes thread as you move. Fast movement smears it; stillness brings it into focus.
*Why it lands:* it reacts to you before asking for anything, and it makes people pull faces, which is what gets filmed. *Needs:* a fast solver, background removal, and camera permission, with a photo route for anyone who says no.

**3. Pluck and pull.** Touch any thread and it bends, snaps back and shows its line number and nails. Drag a nail and the portrait re-solves around it.
*Why it lands:* it stops being a picture and becomes an object. *Needs:* finding the nearest line, and the solver from idea 2.

**4. Become.** One thread turns from one person into another while staying a single thread. Try it with you at 5 and you now.
*Why it lands:* a short loop that explains itself. *Needs:* the same solver, nothing new.

**5. Unwrap.** Your friend opens a link to an empty ring of nails, then the thread winds itself into their face. For Two Faces they get the lens and find the second person themselves.
*Why it lands:* it arrives as a present, not a picture. *Needs:* the nail list inside the link. 3,000 nails at one byte each is 3,000 bytes, about 4,000 characters, so no server and no stored photo. Some chat apps may cut links that long (guess), so also offer a picture file that carries the data. A preview image in the chat would need a small server.

**6. Touch to care.** Rub the eyes or the smile and thread moves there from places that matter less.
*Why it lands:* you fix "that doesn't look like her" with a finger instead of eight sliders. *Needs:* a face weight map; the prototypes already use one.

**7. A letter in the thread.** Type a private message. Where two nails are almost equally good, the message decides which is used. The finished nail order holds your words and the app can read them back, from the link or from the printed sheet.
*Why it lands:* "there is a letter wound into your face" is a line people repeat. *Needs:* error correction. At one bit per line, 2,000 lines hold at most 250 letters before correction. The quality cost is not tested.

**8. The room and the light.** Tilt the phone or move the mouse and light slides along the threads, nails cast shadows and the ring sits off the wall. Step back to see it from across the room.
*Why it lands:* it makes people want the real one. *Needs:* WebGL drawing. The look must stay honest about the finished darkness.

**9. Thread time.** One scrubber, from an empty ring to the last line. It shows where the face first appears and what stopping early would look like.
*Why it lands:* the moment of recognition can be replayed. *Needs:* the nail list only.

**10. The film.** One tap gives an upright clip of about 12 seconds: nails, tangle, face, then the lens reveal.
*Why it lands:* it is ready to post. *Needs:* video encoding in the browser, checked on iPhone and Android.

**11. Sound of the thread.** Each line is a string and its length sets the pitch. Plucking plays it, and winding becomes a quiet, speeding rattle that settles when the face arrives.
*Needs:* careful sound design. It could easily be annoying, so it stays silent until touched.

**12. Build companion that knows the picture.** It plans for the nails you really hammered, as "maker" proposes, and adds small rewards: "the left eye starts now". For Two Faces it says when to swap colour.
*Needs:* maker's re-planning work.

**13. Any outline as the frame.** A heart, a country or a pet's outline becomes the nail line. *Needs:* a new line table per shape, and rules for inward curves. One rival already imports outlines ([string-art.org](https://string-art.org/)).

**14. True 3D portrait.** Red and cyan views from slightly different angles, so the face stands out through the same glasses. *Needs:* depth from one photo, and lines good enough to carry tiny shifts. I doubt thread is precise enough (guess).

**15. Wind it together.** Two phones, one ring; each friend's touch pulls the thread. *Needs:* a live server, and enough visitors to matter.

## My top five, and the bet

1. **Two Faces:** the reason to tell someone.
2. **Living Thread:** the reason to stop scrolling.
3. **Unwrap:** the reason a friend opens it, then makes one.
4. **Pluck and pull:** the reason it feels alive.
5. **Touch to care:** the reason the result looks like the person.

**I would bet on Two Faces.** It is simple to say, it needs two people so sharing is built in, and the magic survives in the real object. The Living Thread is the better first ten seconds, but it ends when the tab closes.

### How they join into one app

It is one thread the whole way through, never a menu of modes:

1. **Meet:** the thread becomes you, by camera or photo.
2. **Shape:** touch to care, pluck, scrub through time.
3. **Hide:** add a second face, or a letter.
4. **Give:** the unwrap link or the film.
5. **Make:** the build companion.

## The interface

### The first ten seconds

| Time | What happens |
|---|---|
| 0 s | A ring of nails on a chalk wall. One loose thread hangs from nail 0. No headline block, no upload box |
| 1 s | The thread winds itself into a face, fast. It shows two people we chose, in red and cyan |
| 4 s | A lens drifts across once and the second face appears. One line of text: "Two people. One ring." |
| 6 s | The loose end follows your pointer or finger. Two choices sit under the ring: **Use my camera** and **Choose a photo** |
| After that | Your picture replaces theirs by the same thread moving. No loading screen, because the thread re-pegs in view |

### The main screen

- The ring takes nearly all of the space. On a phone it touches both edges, with controls in thumb reach below it.
- The ring's own edge is the timeline: drag round it to wind and unwind.
- There is no settings panel at first. Nails, lines and thread size sit behind one "Workshop" drawer with good defaults.
- The lens is a physical thing you pick up, flip and put down. It is always round and always the same size as your thumb needs.
- Words are few and concrete: "Hold still", "Hide someone in here", "Give it", "Make it for real".

### How it moves

- Nothing fades or slides in as a panel. Things are wound, unwound, pulled tight or cut.
- The thread has weight: slack when idle, tight when working, with a small overshoot when plucked.
- Changes appear at once and then improve. In my test a completely new face was readable within about 4 frames of work.
- Finishing has a moment: the last line pulls tight, the ring gives one small shake, and the thread is cut.
- With reduced motion on, show finished states and let the person scrub by hand.

### A look that belongs only here

- **Material:** chalk-white wall, steel pins with real shadows, matte cotton thread. No cream paper texture, no gradients, no glass panels.
- **Colour:** black thread on white. Red and cyan appear only when there are two people, so colour always means "someone else is here".
- **Type drawn by the thread:** headings and big numbers are wound between nails, drawn live with the same line code. Small text uses one plain, narrow typeface, like the print on a thread spool label.
- **Layout from the ring:** controls sit at nail positions around the circle, and progress is thread left on a spool.
- **Shared line:** the loose end leaves the ring and becomes the underline, the progress line and the edge of the button you should press next. One line through the whole app.

This direction is unbuilt. By the owner's own pilot rule, make the opening screen first and get a yes before spreading it.

## What the prototypes showed

### Two Faces: it works, with conditions

Look at `lab/wild/out/twofaces-build.png`, top row. This uses maker's default size (240 nails, 0.2 mm thread, 50 cm ring) with 2,000 lines per colour. Threads are drawn solid, not see-through. Scores show how closely each view matches a photo: 1 is identical, 0 is unrelated. The two photos score 0.41 against each other to begin with.

| Threads | Red filter: right face / wrong face | Cyan filter: right face / wrong face |
|---|---|---|
| Bright red and cyan | 0.81 / 0.13 | 0.84 / 0.30 |
| Dull red and teal | 0.86 / 0.31 | 0.80 / **0.64** |

- **Both people are recognisable by eye** with bright threads. For comparison, each portrait alone in black scores 0.89.
- **Thread colour decides it.** With dull thread the second face leaks through the cyan filter.
- **You don't have to swap colour every line.** Swapping every 250 lines is about as good (0.79 / 0.07 and 0.85 / 0.34). That is 15 swaps.
- **You cannot wind one colour and then the other.** The top colour buries the first, which drops to 0.56 (`twofaces-blocks.png`, bottom row).
- **A poor photo still fails.** In `twofaces-pair2.png` the second man's face is in a helmet's shadow and is not recognisable, though it scored 0.85. He is not recognisable alone in black either. So the photo is at fault, and the score cannot replace looking.
- **It is a long build:** 4,000 lines is about 8 to 14 hours at maker's 7 to 13 seconds per line.

### Living Thread: feasible, and needs more speed for fast movement

Look at `lab/wild/out/mirror.png` (top: video, middle: live thread, bottom: solved from scratch) and `mirror.mp4`. It uses a standard 5-second test clip of a man talking and moving his head, 3,000 lines and 240 nails.

| Work per frame | Engine | Re-peg tries per frame | Average error, live / from scratch | Worst frame |
|---|---|---|---|---|
| 12 ms | Node | 1,653 | 0.434 / 0.398 | 1.16 times |
| 12 ms | Bun | 1,841 | 0.431 / 0.398 | 1.15 times |
| 4 ms | Node | 519 | 0.469 / 0.398 | 1.35 times |
| 4 ms | Bun | 556 | 0.468 / 0.398 | 1.38 times |

- It follows the head and mouth. During the quickest head turn the face smears and the eyes vanish.
- Solving from scratch takes about 95 ms here, too slow for each frame but fine for a photo.
- **This is where Blood can earn its place:** more tries per frame means less smear, which people can see. Phones will be slower, so the gain matters most there.
- The clip has a hard hat and heavy shade, so the likeness is weak even when solved from scratch.

### Become

Look at `lab/wild/out/morph.png`. The thread turned from one person into the other in 4 to 8 frames of 12 ms. After 120 frames its error was 0.377, against 0.371 from scratch. It should be slowed down on purpose.

### Photo preparation matters more than anything else

`twofaces-v1.png` uses the raw photo and the second face is unreadable. `tune.png` shows the same people after fading the background, evening the light and giving the face more weight. Both now read clearly. In my prototypes I placed the face ovals by hand; the app needs a face finder.

## What I would leave out

- **AI restyling or generated faces.** The charm is that it is really you.
- **A public gallery and accounts.** Moderation work and privacy worries for little gain. The link is enough.
- **Many-colour portraits.** Rivals already offer up to ten colours, and it weakens "colour means a second person".
- **A wall of settings, or a choice of four algorithms.** It hands our job to the user.
- **Showing off WebAssembly or nail counts on the first screen.** Visitors care about the face.
- **AR on the wall.** Idea 8 gives most of the feeling without the device problems.

## Not checked

- **No browser was opened.** The owner's standing rule asks for a direct yes, and the permission reached me through another agent. So camera input, drawing speed, phones and the interface are untested, and rival sites were read as text only.
- **No real thread, filter or glasses.** The filter colours are my estimates. Buy one red and one cyan spool and a pair of glasses, and test a patch before promising the wall version.
- **Few faces.** Two photo pairs and one clip, all light-skinned. Test a wide range of skin tones, glasses, beards and hair before fixing the photo preparation.
- Timings are from this fast laptop, with drawing time excluded.
- The hidden letter, sound, link length in chat apps and film export are ideas only.

## Rerun

From `council/lab/wild`, in Git Bash. Code: `core.mjs` (solver and drawing).

- `W=0.1024 node twofaces.mjs 2000`: Two Faces at build size (writes `out/twofaces.png`; I kept that run as `out/twofaces-build.png`)
- `W=0.1024 node blocks.mjs 2000`: how often to swap colours
- `node pair2.mjs`: the pair that failed
- `STEP=12 node mirror.mjs 3000 12 draw`: Living Thread, with pictures and film. Drop `draw` for timing; change 12 to 4 for the smaller budget; use `bun` for Bun
- `node morph.mjs`: Become
- `node tune.mjs out/tune.png`: photo preparation

Test pictures: Lincoln (Wikimedia Commons), astronaut Eileen Collins (NASA, via scikit-image), and the "foreman" clip (media.xiph.org).
