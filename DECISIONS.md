# Decisions

Made by the lead on 31 December 2026 from the council's reports. The owner reviews them in the morning. "Open" means evidence is still coming.

## What we are making
One thread becomes someone you love, and you can really build it. Likeness comes first; everything else depends on it.

## Pass marks
1. Beside String Art App's portraits of the same two photos (`council/lab/maker/rivals/sheet6.png`), ours look as good or better.
2. A lost or changed expression is a fail, even when the face can be recognised. Every skin tone is held to the same mark.
3. A first portrait about a second after choosing a photo, already framed on the face, with no button to press.
4. The picture moves while a slider is dragged.
5. Nothing ever loses a builder's place.

## Screens
1. **Open:** one finished, clear portrait. "Choose a photo" is the main button, "Use my camera" the second. Both work from the first frame.
2. **Choose:** "Which one is them?" Three or four versions, light board and dark board. Hold to see the photo.
3. **Fix:** rub what matters; one slider for lines; everything else in a drawer.
4. **Keep:** the finished ring, with three doors: hide someone behind them, give it, make it for real.
5. **Build:** its own design. Board check, then a player readable from a metre away.
A returning builder lands on their next nail.

## In
| Feature | Decision |
| --- | --- |
| Two Faces | Blue for the person everyone sees, yellow for the hidden one. Offered after the first portrait. The whole ring reveals; the lens is at least half the ring. Labelled as untested in real thread |
| Dark board | A full choice, not a theme |
| Live camera | Second button. A full solve per frame first |
| Touch to care | Yes, if a test shows that it helps |
| Film and still picture | The main way to share. The link comes second |
| Unwrap link | Yes, with a note inside |
| Lines slider | A plain slider; it shows the start of the same list |
| Pluck | A small delight, with one sound |
| Couple photo | Find both faces, then offer hide one behind the other, or a pair of rings |
| Bad photo | Say what is wrong in plain words |
| Real board | Real nail count, uneven gaps, measured thread, lines already wound |
| Build safety | "I made a mistake", "I'm lost", a recovery code on the sheet, a file to save, and "Add to home screen", because Safari clears a site's data after 7 days of use without a visit |

## Out
The hidden letter, dragging nails, "the left eye starts now", true 3D, winding together, accounts, a gallery, generated faces.

## Interface rules
- One gesture per screen.
- What is ours: one line that leaves the ring and leads to the next thing to press, and thread left on a spool as progress. Plain type for anything that must be read, above all the next nail.
- The board choice changes the whole room.
- Compare the opening screen with Stringer's before building the rest.

## Engine
- Blood for the solver, with a TypeScript copy that gives the same lines, used when WebAssembly cannot load. C stays in the benchmark only. The README gives the real numbers, including where Blood loses.
- One worker that always takes the newest input.

## Open
- The error to minimise and the tone range (speed, round 2).
- Face finding, background and tone preparation (prep).
- The numbers and the tech get their own critic once those are in.

## Changed on the night of 31 December

- **Light thread on a black board is dropped.** We fixed the burnt-out recipe, but light thread can only leave gaps where a face has dark detail. Glasses, beards and darker skin came out poor next to black thread on the same photo. The engine still supports it, and old links still open.
- **Three versions to choose from:** close up, further back, fine thread.
- **Films are shared from a second tap.** Phones only open the share sheet straight from a tap, and recording takes about 11 seconds.
- **One person gets 4,000 lines instead of 3,000.** Darker skin and smiles come out better. It takes about a third longer to wind, so the board set-up also offers a lighter version with 2,600.
- **Two people get finer thread:** 300 nails, 0.12 mm and up to 8,000 lines. The hidden person is matched 19 times out of 35 instead of 4, and the front person 28. It is a much longer build.
- **People are drawn in their own skin tone**, not evened out to one grey.
- **"See it on the wall" is in, for laptops only.** The council had put true 3D out. This is not a model to spin: it is the finished board, lit by the pointer, to show what you would really hang. It needs a window of at least 900 by 560 and WebGL2, and it is loaded only when asked for. It looks darker than the flat picture, as a real board would.
- **True 3D is in, as a first version on its own page** (`/air.html`, 2 January). The council left it out because nobody had shown that thread in the air could hold a clear face. It can: crossed hoops hold one, two or three people in one thread, and each is clear from one spot.
  - **Crossed hoops** beat two facing hoops, a drum, a cube, a box and a ball with nails all over: as clear as the best of them, and far simpler to build.
  - **Every picture on the ball gets the same amount of thread at each height**, because a thread passes each height once whichever side you look from. The backdrop behind each person takes up the difference.
  - **The planner polishes:** once all the thread is on, it moves one nail at a time to a better place. The flat planner does not do this yet.
  - **Level threads stay.** They draw a line across the eyes of people with thin glasses, but leaving them out only tilted that line.
  - **The shadow is the same plan.** A small lamp on the magic spot throws the face on the wall.
  - **Thread is 0.12 mm**, with 10,000 to 17,000 lines. Thicker thread washed small details out; thinner than this added little.
  - **Light hair and thin glasses now show.** The photo step hands over the outline of the hair and the glasses. Light hair gets a darker backdrop, small details are asked for stronger than they are, and the whole head is fitted into the oval.
  - **Dark photos are drawn half a step lighter and with more contrast**, or a beard, dark skin and glasses run into one patch. Skin keeps its order from light to dark.
  - **Blind test with people who look alike** (20 people: light-haired older women, older men, bearded Indian men; three to a ball; compared with a different photo of each). First try 16 of 20, and only 2 of 6 bearded men. After the change above, a new judge got 18 of 20 on first choice and 20 of 20 when matching the whole set. The change was tuned on the same people, so expect a little less on new ones.
  - **Tried and dropped:** faces at different heights, extra weight on the eyes, smoothing rows, asking again for what is missing, 360 nails a hoop, more rounds of polishing, and strong exaggeration on the skin.
  - **Turn one into another:** two people 25 degrees apart, about 90 cm on the floor, with the hoops moved wide. The eyes of both are put on the same two points first.
  - **Photos that are left out are named** once the sculpture is up, in plain words.
  - **Up to six people in one ball.** The old note said six would be ghosts. With finer thread, more nails and thinner hoops they can be told apart: the two face recognisers put the right person first 11 and 8 times out of 12, against 7 and 8 out of 8 for four people. The hoops then cross every face and it takes about 40 seconds to plan, so the page says five or six come out fainter. That was measured with 240 nails a hoop; the page uses 200 for six to save time, which scored 9 and 8.
  - **Growing up:** three ages 30 degrees apart, or four at 25, with all the hoops to one side so that none crosses the walk. It works because it is the same face: with three different people at these distances the faces spoil each other.
  - **Winding is shown as it happens**, from the first lines. The planner and the photo models are let go as soon as they are done.
  - **A link holds the whole thread.** It lists which nails are joined, not the order, and packs them by guessing from nearby threads: 4 to 6 bits a line, 7,000 to 17,000 letters. Anyone with the link sees the faces. The photos are not in it.
  - **In your own room** the ball turns, because nobody can walk round a photo. A door gives the size. The shadow is a soft copy of the ball moved away from the light, not worked out from your walls.
  - **The dark red bars are gone.** What you can do is written on the wall under the headline, and the room is drawn from above on a small red floor: tap a place to walk there, and each face you find stays on it.
  - **With more than three people, dark faces are lifted further** (.8 instead of .5). On two balls of six, the two recognisers together liked five of the seven darker or bearded people better and two a little less. Some light faces lost, Taylor Swift most of all. Stronger settings cost more than they gave.
  - **Any outline.** A hoop can be a heart, a drop, or half a line you draw. Nails stay evenly spaced, no thread may leave the outline over a dent, and faces shrink to fit. With 21 people the two recognisers named 19 and 16 in a ball, 18 and 15 in a heart, 17 and 17 in a drop.
  - **Any colour, if it is dark.** Six threads. Pale thread cannot draw a face on a pale wall. One ball has one colour, because everyone in it shares the thread.
  - **Words** are wound like faces, pale in a dark ground, up to seven letters. Judged by eye only. Letters at the edges meet a hoop, and long words in other scripts are harder to read.
  - **Building it for real** is a page of its own, and says at the top that nobody has done it.
    - **A spool cannot be used.** We looked for an order that lets every thread be laid from outside, inner ones first. There is none: of 10 million pairs of crossing threads, 2.5 million would still be the wrong way round. So the thread goes through on a thin rod, which by our sums brushes about 90 threads in a full ball. This is untested.
    - **The order is shuffled,** so every face comes up evenly. All three show faintly after a quarter of the lines, and you can stop at three quarters.
    - **How far off it may be** was measured on 20 people in a 72 cm ball, where a perfect one gets 19 right: nails 1 mm off 18, 3 mm off 16; hoops turned 3 degrees 13; eyes 5 cm too high 8; one nail in ten wrong 16; stopped at three quarters 17; thread of 0.2 mm 19. Eye height matters most.
    - **Half hoops in two slotted plates,** from 12 mm plywood. Full hoops cannot pass through each other. The strength of the wood is only a rough sum, and for outlines that are not round not even that.
  - **No files were added from elsewhere.** The three people on the page are the public domain portraits already in `bench/faces/`.
