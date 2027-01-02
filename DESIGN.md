---
name: One thread
description: A kolam on a red oxide floor. One rice-flour line around dots leads to a portrait wound from one thread.
colors:
  floor: "#7d2318"
  floor-deep: "#5e170f"
  flour: "#fff8f0"
  flour-soft: "#f3cfc4"
  board: "#f7f5f1"
  mark: "#d3201f"
  thread-blue: "#1d49c4"
  thread-yellow: "#f2c200"
  field-ink: "#35100a"
typography:
  display:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 8.4vw, 2.9rem)"
    fontWeight: 640
    lineHeight: 1
    letterSpacing: "-0.018em"
    fontVariation: "'wdth' 88"
  headline:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 7.6vw, 2.5rem)"
    fontWeight: 640
    lineHeight: 1.02
    letterSpacing: "-0.016em"
    fontVariation: "'wdth' 88"
  title:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "1.22rem"
    fontWeight: 620
    lineHeight: 1.2
  body:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "1.09rem"
    lineHeight: 1.42
  note:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.35
  label:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "1.32rem"
    fontWeight: 600
    lineHeight: 1
  nail-number:
    fontFamily: "Anek Latin, system-ui, sans-serif"
    fontSize: "min(53cqw, 23.5dvh)"
    fontWeight: 720
    lineHeight: 0.8
    letterSpacing: "-0.02em"
    fontFeature: "'tnum', 'lnum'"
rounded:
  field: "10px"
  note-box: "18px"
  pill: "30px"
  disc: "50%"
spacing:
  xs: "8px"
  sm: "14px"
  md: "18px"
  lg: "26px"
components:
  button-loop:
    textColor: "{colors.flour}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 34px 0"
    height: "60px"
  button-loop-active:
    backgroundColor: "{colors.flour}"
    textColor: "{colors.floor-deep}"
  button-loop-second:
    textColor: "{colors.flour}"
    rounded: "{rounded.pill}"
    padding: "4px 26px 0"
    height: "48px"
  text-link:
    textColor: "{colors.flour}"
    padding: "0 10px"
    height: "44px"
  text-link-pressed:
    backgroundColor: "{colors.flour}"
    textColor: "{colors.floor-deep}"
    rounded: "22px"
    padding: "0 16px"
  note-box:
    backgroundColor: "{colors.floor-deep}"
    textColor: "{colors.flour}"
    rounded: "{rounded.note-box}"
    padding: "12px 14px"
  number-field:
    backgroundColor: "{colors.flour}"
    textColor: "{colors.field-ink}"
    rounded: "{rounded.field}"
    height: "58px"
---

# Design System: One thread

## Overview

**Creative North Star: "The kolam on the red oxide floor"**

One thread becomes someone you love, and the page is drawn the same way. The ground is a polished red oxide floor with a grid of rice-flour dots. A portrait lies on it on a round board. One unbroken white line leaves the board, goes round what to press next and ends loose.

The opening side is for looking: one board, a few words, one or two buttons. The maker's side is the same world set for work: larger numbers, plain lists, the board still in view. Anything that must be read is plain type on the floor. The line leads; it never carries words.

**Key Characteristics:**
- One floor colour, one line colour, one typeface.
- The board is the only bright mass, so the portrait is always the first thing seen.
- Main buttons are loops of the line, not filled boxes.
- The board stays; only the words beside it change.
- Plain, warm, short words.

## Colors

Red floor and warm white do almost all the work. Other colour means something about thread or about a nail.

### Primary
- **Red oxide** (`floor`): the ground of every screen, the film, the picture, the browser theme colour, and the centre of the opening side's slider thumb.

### Secondary
- **Rice flour** (`flour`): the line, dots (30 to 34% strength), all main text, focus rings, slider tracks, and the fill of anything chosen or pressed.
- **Faded flour** (`flour-soft`): quiet text (notes, counts, hints, small print).

### Tertiary
- **Needle red** (`mark`): maker's board only. The line to wind now, the target nail, template page marks.
- **Blue thread** (`thread-blue`) and **yellow thread** (`thread-yellow`): only when a second person is hidden in the portrait. Yellow takes dark text, blue takes white.

### Neutral
- **Chalk board** (`board`): the disc under the thread. Thread on it is near black.
- **Deep floor** (`floor-deep`): recessed things (note box, warnings, spool core) and dark text on flour fills.
- **Field ink** (`field-ink`): what is typed into the maker's flour fields.

A darker room (floor `#43110b`, board `#171310`) is still in the code for old links and saved builds that used a black board. No current screen offers that choice, so do not design for it.

### Named Rules
**The Brightest Disc Rule.** The portrait is the brightest, calmest thing on the page. Do not add another large light surface.

**The Colour Means Thread Rule.** Blue and yellow name real thread. Never use them as decoration, and always write the colour's name beside it.

## Typography

**Font:** Anek Latin, variable weight and width, shipped with the app (fallback system-ui).

**Character:** One friendly, open family. Headings are slightly narrowed (88% width) and heavy; everything else is normal width.

### Hierarchy
- **Display** (640, narrowed, fluid): opening-side screen titles. Grows to 5rem (first screen) and 3.6rem (later screens) when words and board sit side by side.
- **Headline** (640, narrowed, fluid): maker's screen titles, up to 3.4rem side by side.
- **Title** (620, 1.22rem): section heads on the maker's side.
- **Label** (600, 1.32rem): main buttons; the second button is 500, 1.08rem.
- **Body** (400, 1.09rem on the maker's side) and **note** (1rem, at most 37 characters wide on the opening side). Lead paragraphs are 1.14rem.
- **Nail number** (720, very large): the next nail, readable from a metre away. Counts use tabular figures and Indian grouping (`en-IN`).

### Named Rules
**The Plain Type Rule.** Anything that must be read is set in plain type, never drawn by the line, curved or placed on the board's thread.

No capitals-only labels, no small headings above headings.

## Layout

One column or two, never cards or a grid of panels.

- **Upright (phone):** board on top and centred (opening side `min(100vw - 24px, 56dvh)`; maker's side `min(68vw, 36dvh)`), then words, centred on the opening side and left-aligned on the maker's side (the winding player is centred). The panel keeps a clear lane beside it for the line.
- **Side by side** (at least 560px wide and wider than 11:10): words left, board right. Opening board `min(92dvh, 56vw)`; maker's board sticks in place at `min(86dvh, 52vw)`.
- **Large** (from 1000px wide): type, buttons and the maker's step labels grow. From 1700 x 900 the opening side grows again.
- **Short** (side by side under 560px high, maker 520px; upright under 740px or 700px): smaller board, tighter gaps, lower buttons.
- **Narrow** (380px and under): tighter link padding and maker margins.

Spacing is loose between main buttons (22 to 34px) so the line has room to go round each one, and tighter between a label and its control (6 to 8px). Safe-area insets are respected. Touch targets are at least 44px.

The maker's side adds a top bar: Close, then the steps as a line through five dots with a ring round the current one (names appear on large screens). While winding, the top bar shows Close, the line count and Help.

## Elevation & Depth

On the page, the floor is flat. Only the board is lifted, as an object lying on the floor. Recessed things use the deep floor colour. No other shadows.

### Shadow Vocabulary
- **Board on floor** (`box-shadow: 0 10px 26px rgb(50 8 3 / .42), 0 2px 4px rgb(50 8 3 / .5)`): the board, and its drawn equivalent in the film and picture.

Rings made with `box-shadow` (around a chosen disc, the current step, the slider thumb) are flat outlines, not depth.

## Shapes

Circles and pills. The board, previews, thumbnails, dots, step marks and spot marker are round; buttons are pills; fields have gently rounded corners (10px); the note box is rounder (18px). Outlines are 3px; quiet dividers are 1 to 2px of flour at about 30%.

## Components

### The line (signature)
A 3px flour line with round ends, one unbroken curve.
- It starts at the board's rim (when winding, at the nail to go to, then runs along the rim).
- It keeps to **its own lane** beside the words and crosses over only to reach a button.
- It goes **once round each main button**, 5px outside it, crossing itself as a kolam line does. Text links, sliders, picks, fields and lists are never looped.
- It ends in a **loose end** that hangs where nothing is written and swings. It must never cross words. On a desktop it leans toward the mouse.
- While winding, it ends on a **spool** instead: the thread left, in flour, blue or yellow.
- On a new screen it is **pulled** from the board round the new buttons (650 to 750ms, easing out). It never fades and is never cut.

### The dots
Flour dots, 1.7px radius, on a 34px offset grid, about a third strength. None under the board, words or buttons. The film and picture use the same grid at 60px spacing and 3px radius, and their own line: off the ring, down the right, and round under the words.

### The board
A chalk disc with nails as small dark dots round the rim. It stays in place from screen to screen; a new plan unwinds the old thread and winds the new. Holding "Hold to see the photo" shows the photo in the ring. Rubbing shows a crosshair; moving the photo shows a grab hand. On the maker's side it also carries nail numbers, the template pages, or the current line in needle red.

### Buttons
- **Loop (main):** no fill, no border; the line is its outline. 60px high (second button 48px), pill. Hover: faint flour wash (12%). Pressed: solid flour with deep red text. Disabled: half strength.
- **Text link:** underlined (1.5px, 5px below), thicker on hover. As a toggle, pressed becomes a solid flour pill with no underline.
- **Small solid (maker):** flour pill, deep red text, for a side action such as saving a file. After use it turns to an outline and reads "... again".
- **Winding keys:** a wide Next loop (84px) between Back and Voice, each an inline line icon over a word.
- **Focus:** 3px flour outline, 4px off (9px on loops).

### Picks
Round previews in a row, each with a name below. Chosen: 3px flour ring, offset. Hover: the same ring at half strength. Faces use the same component. The maker's paper and yes/no choices are round 26px radios; tick boxes are squared with 7px corners.

### Sliders
A 3px flour track with a round thumb. Opening side: name left, value right in faded flour, 28px thumb with red centre and flour ring, solid while dragged. Maker's side: full width, 32px thumb, drawn the same way.

### Fields and the note box
- **Note box** (words to go with a gift): deep floor, 2px flour border, rounded 18px, faded-flour placeholder such as "For Amma, from all of us".
- **Number field (maker):** flour fill, large dark figures, number keypad, unit beside it, hint below.

### Lists
- **Builds:** round 56px thumbnail, name, then lines wound and date in faded flour, "Delete" as a text link that asks "Delete for good?". Thin flour rules between rows.
- **Help:** large rows, the trouble as the title and a short reassurance below.
- **Folds:** a heading with a chevron, ruled above.

### The wall
The one place that leaves the red floor. The finished board hangs on a plaster wall, lit by one lamp that is the pointer.
- **Laptops only:** at least 900 by 560, with WebGL2. The button is not shown otherwise.
- It grows out of the ring on the page and shrinks back into it. Never cut to it.
- The pointer is hidden and drawn as a small glowing dot. That dot is the only gradient the interface may use.
- One bar at the bottom: a deep-floor pill with Back, a slider from Closer to Further back, the lamp's colour when two people share the ring, and Save a picture. A hint sits above it until it is no longer needed.
- No line, no dots, no loops here. Light and shadow come from real sizes, never from decoration.
- Arrow keys move the lamp, plus and minus change the distance, Escape leaves.

### The sculpture
Its own page (`air.html`): a round plastered room with the red oxide floor, a door, a stool and light from the roof. The thread is the only trick; nothing is faded in or blended.
- Words stand on the wall beside the ball, two short lines at most, and only at a moment that matters. What you can do stands under them as underlined words; the one main thing has a loop of line round it. No bars, no pills, no panels.
- The floor map, bottom right, is the room from above: red floor, the flour line with one loop for each place to stand, the hoops, and you with the way you look. Tap a place to walk there, drag to walk round. A face you have found sits in its loop, drawn from the real thread.
- While the page walks for you, the choices step aside. Each choice keeps its place, so the next press is never a surprise.
- "Take it home" opens the second list: film, picture, link, the building guide, your own room. "Make it yours" opens the third: outlines, threads, words, and letting it turn.
- The building guide (`build.html`) is the same plaster and paint as a page to read: words on the left, a drawing made from the real measurements on the right, no boxes. Only the part about the floor is red, because it is the floor.
- Winding: the next nail fills the wall, the ball turns to show it, and one red line shows the way. Red means "now" and nothing else.
- The film is upright, 1080 x 1920: a tangle, each face with its words painted above it, and the lamp at the end.
- The place to stand is two footprints in rice flour inside one unbroken line. No numbers, no arrows.
- The walk slows down just before the face comes together, because that is the moment.
- Lights off: the lamp stands where you stood, and you step aside to see the wall.

### Film and picture
Upright 1080 x 1920: floor, dots, the board with its shadow, the person's words centred below (narrowed, 640) and the line count in faded flour. The film starts on the finished portrait, winds it again from bare nails, and ends on the hidden person when there is one.

### Motion
Motion shows thread being wound, or the line leading on. Unwind 420ms then wind 2100ms; the first screen unwinds and rewinds itself once; reveal 500ms; the next winding line draws in 380ms; the last screen rewinds the whole portrait over 5.2s. State changes take 200 to 500ms with `cubic-bezier(.16, 1, .3, 1)`.

**Reduced motion:** transitions and drawing happen at once, the line is already in place and does not swing or follow the mouse, and the first screen does not rewind.

### Words
Plain, warm, short. Speak to one person ("you"), and call the subject "them". Buttons say what happens: "Choose a photo", "This one", "Make it for real". Errors say what to do. Mistakes begin with whether they matter ("It won't show"). Say what is not proven ("only tried on screen, not with real thread"). No jargon, no exclamation marks.

## Do's and Don'ts

### Do:
- **Do** keep one line, unbroken, in its own lane, once round each main button, ending where nothing is written.
- **Do** keep the board on screen and change the words around it.
- **Do** give a screen one main thing to press, with the line reaching it first.
- **Do** name thread colours in words.
- **Do** keep keyboard use and reduced motion working.

### Don't:
- **Don't** let the line or its loose end cross words.
- **Don't** fade or break the line between screens, or loop it round small things.
- **Don't** use a cream ground, gradients or glass. The wall view is the one exception, because there the light is real.
- **Don't** add religious symbols; use only the kolam's rule of one line around dots.
- **Don't** show blue or yellow for a single person.
- **Don't** put a loading screen before the person's face, or show a made-up face.
- **Don't** use jargon or claim what has not been tried.
