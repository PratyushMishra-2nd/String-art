# Maker: the real object and the rivals

Labels: **measured** = I ran it (commands at the end). **Sourced** = link given. **Guess** = my judgement.

## The short version

**Updated after using the rivals myself.** Two things changed: portrait quality is now half of the target, and the line count went up because my first solver had a brightness error.

- **Portrait quality is the first thing to beat.** String Art App's faces are clearly better than every other tool I ran, free or paid. If ours look like the average free tool, nothing else will matter.
- **The gap is still open: the board you really made.** None of the five tools where I finished a pattern showed any way to keep the lines already wound and plan the rest. I could test a mid-build change in three: two wipe your progress, and one leaves the old instructions on screen without a warning. String Art App hides that part behind a payment.
- People fear the wrong mistake. One wrong nail is invisible. Wrong thread thickness and wrong nail numbering ruin a piece.
- Default build: 50 cm ring, 240 nails, 0.2 mm black polyester, about 2,500 lines. About 1,030 m of thread with spare, 5 to 9 hours of winding, roughly ₹600 to ₹1,000.

## 1. What happens when people build one

| Builder | Build | Time | What went wrong |
|---|---|---|---|
| [Raphael Schaaf](https://hackaday.io/project/130951-diy-knit-portrait/log/187071-finished-my-first-portrait) | Wooden ring, 3,000+ lines | 12-14 h, about 300 lines/h when focused | First attempt scrapped: "counted the nails wrong". Ring warped like a Pringle. Came out darker than the software, and too dark flat against a wall |
| [StringArt.ink author](https://stringart.ink/) | 90 cm hoop, 282 pins | 16-24 h winding, 2 h drilling, about 1 h marking, 1 h taping | Ran out of two 1,000 m spools near line 2,700 of 3,000. It already looked good, so he stopped |
| [threadart.co.uk](https://threadart.co.uk/timeline) | Bike wheel, 360 nails, 4,000 lines | Not given | Misread the instructions, found out at line 1,500, started again and nearly quit. Also found that treating thread as see-through made previews badly wrong |
| [kmm on Hacker News](https://news.ycombinator.com/item?id=37036108) | Bike rim just under 1 m, almost 4,000 loops, about 2 km | About 10 h by his estimate, over about 4 evenings | Thread broke several times; he knotted it |
| [Lê Văn Mạnh](https://vietnamnews.vn/sunday/features/1170438/hanging-by-a-thread.html) | 200-400 nails, 3,000-5,000 passes | 7-12 h | First good portrait took 6-7 days of redoing. Believes "just one mistake will force me to start again" |
| ["Harry" on Hackaday](https://hackaday.com/2016/07/28/computer-designed-portraits-knit-by-hand/) | Loom | 4 h loom, 8 h winding | None reported |
| [Let's String kit buyers](https://letsstring.store/products/letsstring-kit) | 3,500 steps, board already nailed | 7 h for one, 12-13 h for another (that review seen only in a search excerpt); seller says 6 h | "App" was only a web link |

These work out at roughly **7 to 13 seconds per line** on boards of ordinary size, and 21 to 32 on the 90 cm hoop.

**How close is it to the preview?** It can be very close. [Wow! Strings](https://www.wowstrings.com/checked-by-winding/) shows five wound boards beside their previews, and the two I looked at match well. They fix the build: 240 nails, 70 cm ring, 0.14-0.15 mm nylon, 3,500 lines. They are a seller, so these are their best cases. An [IT Arti](https://itarti.io/) buyer was "disappointed that the image didn't have the definition I saw on your site".

### What each mistake costs (measured)

I wrote a small solver, applied each mistake to the finished sequence and compared the result with the target, slightly blurred as if seen from a distance. Error is a percentage; lower is better. 240 nails, 50 cm, 0.2 mm thread.

**Correction:** my first version compared thread coverage with ordinary pixel values. Coverage is an amount of light, and pixel values are not. These numbers fix that. The ranking of mistakes did not change; the best line count did.

| Mistake | Mona Lisa, 2,700 lines (7.86 perfect) | Light studio portrait, 1,700 lines (16.38 perfect) |
|---|---|---|
| One wrong nail, then carry on | 7.86-7.87 | 16.38 |
| Lost place, 50 steps skipped | 8.01 | 16.45 |
| 3% of all nails off by one, never noticed | 7.95 | 16.43 |
| 10% of all nails off by one | 8.11 | 16.56 |
| Nails up to 2 mm off their marks | 8.00 | 16.48 |
| Numbering drifts by 5 around the ring | **13.16** | **20.29** |
| 237 nails hammered, sheet made for 240 | **10.52** | **18.36** |
| Every gap 3% short, one wide gap at the end | **15.75** | **23.00** |
| Thread is really 0.3 mm, planned as 0.2 | **14.76** | **20.61** |
| Thread is really 0.1 mm, planned as 0.2 | **25.02** | **26.04** |

Instructions name absolute nails, so the build rejoins the plan at the next step. That is why single slips vanish.

Numbering the ring the wrong way round is a special case: it gives a clean mirror image, which matters for text and for people who know the face.

### What re-planning buys (measured)

| Situation | Follow the old sheet | Re-planned |
|---|---|---|
| Gaps 3% short, one wide gap | 15.75 / 23.00 | **8.08 / 16.44** |
| 237 nails instead of 240 | 10.52 / 18.36 | **7.88 / 16.36** |
| 400 lines wound 7 nails off | 8.75 / 17.69 | 8.34 / 17.34 |
| 150 lines wound 7 nails off | 8.16 / 16.76 | 8.00 / 16.62 |
| Thread 0.3 not 0.2, noticed at line 600 | 14.76 / 20.61 | 8.03 / 16.38 |

- Planning for the real nails is the big win: it recovers nearly all the damage.
- Re-planning after wrong lines helps only a little. Don't oversell it.
- For thick thread, **stopping early** works as well as re-planning (7.61 / 16.37). The app must move the finish line.
- Each re-plan took about 0.2 to 0.35 seconds in plain JavaScript, so this feature does not depend on Blood.

## 2. Why people fail, and what the app does

| Reason | Evidence | What the app does |
|---|---|---|
| Nails miscounted or numbered wrongly | Schaaf scrapped a board; threadart lost 1,500 lines | Before winding, a one-minute check: count at each 10th nail, confirm nails 60, 120 and 180. Ask "how many did you end up with?" and re-plan for that number |
| Thread not the thickness planned | Largest error in my tests; Schaaf's came out dark | Ask for a 20-turn measurement round a pencil, never a label. Check darkness again near line 300 and move the finish line |
| Fear after a slip | Mạnh restarts for one mistake | An "I made a mistake" button that says whether it matters. Usually: "This won't show. Go to nail 143." |
| Lost place | Several kits have a finder: [Spatar](https://spatar.de/en/faq), [RingString](https://ringstring.art/en/faq) | Ask for the last two nails. In my sequences any two in a row identified the step 100% of the time; one nail almost never did |
| It takes longer than promised | A 6 h kit took one buyer 12-13 h | Time the person's own pace and show the real finish. Split into 20-minute sessions |
| Face unreadable for the first half | Reported by [guides](https://zarkon.co.uk/stringforge/articles/how-to-make-a-string-art-portrait/), search excerpt only | Show what it should look like at this line, so an ugly stage is expected |
| Thread breaks or runs out | kmm; StringArt.ink | State the length with 10% spare. Every 100 lines, prompt extra turns as a save point |
| Template printed at the wrong size | Print dialogs shrink to fit | 100 mm ruler on every page and a check before hammering |
| Frame bends | Schaaf's ring | Default to a solid board, not a hoop |

## 3. Recommended default build

| Item | Choice | Why |
|---|---|---|
| Board | 2 ft x 2 ft (61 cm) MDF, 12 mm, painted white | A standard cut, does not warp like a ring, leaves room for numbers |
| Ring | 50 cm | Fits 6 A4 pages; 55 or 60 cm needs 10 (measured) |
| Nails | 240, 1 inch, 18 gauge panel pins, about 12 mm showing | 6.5 mm apart. 300 nails lowered the error by 0.2 at most (measured) |
| Thread | Black polyester, Tkt 120 (40/2), about 0.2 mm | Sold everywhere. 0.2 mm is my estimate from its weight; measure it |
| Lines | About 2,500, and the app stops when more would hurt | Best point was 2,700 for the Mona Lisa and 1,700 for the light portrait (measured) |
| Thread length | About 940 m, or 1,030 m with 10% spare | Measured. One 1,000 m spool covers about 2,430 lines with spare |
| Winding time | 5 to 9 hours | 2,500 lines at 7-13 s |
| Nailing time | 1.5 to 3 hours | Guess; I found no timing for hammering |

**This replaces my earlier advice of 2,000 lines.** I had said the usual 3,000 was too dark at this size. That was my brightness error: 3,000 lines cover about 67% of the board, and String Art App's 3,000-line pattern at exactly this size looks good. Its 2,000-line version is lighter but still a good face, so offer "2,000 lines, saves an hour or two" as the quick option.

### Shopping list, India

| Item | Price | Basis |
|---|---|---|
| 12 mm MDF, 4 sq ft | ₹140-220 | [₹35-55 per sq ft](https://plywoodguru.com/plywood-mdf-and-particle-board-price-in-india-2026-thickness-wise-rate-list-and-buying-guide/); a single cut piece may cost more |
| Black thread | ₹340 for ten 800 m spools | [Vardhman on Amazon.in](https://www.amazon.in/Vardhman-Stitching-Polyester-Machine-Tailoring/dp/B0C4F57XZ7). 2,500 lines need two of these, so plan one join |
| 1 inch panel pins | ₹35-120 a pack | [IndiaMART](https://dir.indiamart.com/impcat/panel-pins.html) |
| White paint, six A4 prints, tape | ₹100-300 | Guess |
| **Total** | **about ₹600-1,000** | Less if a local shop sells one cone. Assumes you own a hammer |

Prices came from search listings, not a shop visit. For comparison, Indian photo kits start near [₹1,199](https://stringmagic.com/products/premium-diy-kit) and [₹1,699](https://www.amazon.in/String-Portrait-Family-Personalized-Handmade/dp/B0GYS5CG2V), and imported RingString kits cost [₹15,070 to ₹24,672](https://www.amazon.in/RINGSTRING-Personalized-String-Handmade-Adults/dp/B0B45YPMF5).

### The A4 template works

I generated a tiled PDF for this ring. All 240 nails are present, at least once each, and the worst position error is 0.0002 mm (measured from the PDF's coordinates). Each page has a ruler of exactly 100 mm. I did not print it. Taping errors are the real risk, but a ring 6 mm oval cost at most 0.33 points.

## 4. Must-haves for finishing a real piece

1. Setup that asks for real board size, nail count and measured thread, and refuses settings that cannot work.
2. True-size A4 template with a ruler, page labels, bold every tenth nail and a "measure across" check.
3. A numbering check before the first line.
4. A follow-along screen readable from a metre away: next nail huge, last nail small, which side to look on.
5. Voice that works hands-free, with a set pace plus "next", "back" and "repeat". Speak digits ("one four three") so 15 and 50 don't get confused.
6. Works offline, keeps the screen awake, never loses the position.
7. "I'm lost" (last two nails) and "I made a mistake" (tells you if it matters, re-plans if it does).
8. A picture of how it should look right now, and an honest finish time from your own pace.
9. A printed sheet with tick boxes in blocks of 50, for people who don't want a phone.
10. Everything needed to finish is free. Never stop someone mid-build.

## 5. Rivals

"Used" means I ran it in a hidden browser with two free portraits: the Mona Lisa and a NASA astronaut photo. Both were cropped to the face. Desktop unless stated.

### Hands-on results

| Tool | Photo to finished portrait | Portrait quality (my eye) | When you change a setting |
|---|---|---|---|
| [String Art App](https://stringartapp.com/en/) | 7.5-8.4 s after pressing Generate | **Best by a clear margin.** Eyes, nose and smile all read, even on the hard astronaut photo | Go back, edit, press Generate, wait again |
| [Wow! Strings](https://www.wowstrings.com/) | 8.6-9.1 s after pressing the button | Good likeness, but dark, small and with criss-cross lines on the face. Three densities side by side | Press again |
| [Murtileyto's Stringer](https://stringart.muratozcan.me/) | 4.6-5.2 s, automatic; the solve itself is about 1 s | Mona Lisa good; astronaut's mouth and nose lost | Automatic, but nothing moves while you drag. New picture about 0.5 s after you let go |
| [Polyatic](https://polyatic.com/string-art-generator/) | **1.1-1.5 s, automatic** | Mona Lisa fair; astronaut's face scarred by stray lines | Nothing changes until you press "Make string art" |
| [StringArts](https://stringarts.com/) | 4.5 s after pressing Generate, drawn live | Weakest: a pale, blank face on the Mona Lisa | **Old picture and old steps stay, still marked "Complete"** |
| [Stringify](https://stringify.pro/) | Not timed | Free preview stops at 300 lines, so no portrait at all | Not tested |

String Art App is not cheating with a flattering preview. At 50 cm its 3,000 lines should cover about 68% of the board, and the preview shows 73%. Stringer and Polyatic were roughly honest too.

### How the building part feels

- **Stringer** is the best free one: a huge next nail, the coming six nails, and the line drawn on a numbered ring. On a phone the number shrinks into a small bar, hard to read from a metre away.
- **Polyatic** has a big "18 → 73", a large Next button, go-to-step and a keep-screen-on switch. There is no picture of where you are, and the player sits far down a long page.
- **StringArts** has a full voice player, but shows small text such as "Pin 0 → Pin 71".
- **String Art App** hides the steps behind a payment, so I could not try them.

I could not hear any of the voices.

### Confusing or ugly

- **Nobody frames the face.** Given the whole Mona Lisa, Stringer said "1 face found" and still left her tiny at the top. Polyatic did the same. String Art App opened a manual crop box centred on her chest.
- Stringer silently turns odd nail counts into even ones. I typed 237 and it planned for 236. Its default of 0.5 mm thread looks harsh.
- StringArts moves the nail count in steps of 20, so 237 is impossible.
- Polyatic is a form on a long page, with US Letter as the default paper for my browser.
- Stringify and Wow! Strings are crowded with sales text.

### So good we must match it

1. String Art App's faces, including on a plain, light photo. It puts the subject on a grey backdrop by default, which seems to help a lot. It also accounts for nail thickness.
2. Polyatic's speed: a finished portrait about a second after dropping the photo, with no button.
3. Stringer's calm full-screen design, 16 styles side by side, and 3D view.
4. Stringer's plain message: "Stopped at 1,991: no remaining string brings the tones closer to the photo".
5. String Art App's shopping list with thread length and exact products.

### Does anyone plan for the real board?

| Tool | Any nail count? | Uneven real nails? | Changing it mid-build |
|---|---|---|---|
| Polyatic | Yes, 237 works | No | At step 800, a re-make put me back to **step 1** |
| Stringer | Even numbers only | No | Warns: "Changing the design replaces the sequence and **resets your progress**" |
| StringArts | Steps of 20 | No | Keeps old steps, no warning |
| String Art App | Yes, 237 accepted | It has "Uneven nail spacing", but that is **its own pattern**, and "needs our printed template" | Behind the payment |
| Wow! Strings | No, 240 only | No | Not offered |

I also searched the code these sites load. Only String Art App mentions mistakes, and its advice is to unwind and redo.

### All rivals

| Rival | Used by me? | Gets wrong or lacks | Price |
|---|---|---|---|
| String Art App | **Yes**, up to the payment | Steps locked; no re-planning seen | ₹179 a design, ₹369 for three, ₹1,850 unlimited |
| Murtileyto's Stringer | **Yes** | Even nails only; resets progress; non-commercial licence. Rust in WebAssembly | Free |
| Polyatic | **Yes** | Weaker faces; resets progress | Free |
| StringArts | **Yes** | Weak faces; stale steps after a change | Free |
| Wow! Strings | **Yes**, preview only | One fixed build | $11 shown to me, $11-35 by country |
| Stringify | **Yes**, preview only | 300 lines free | 1 credit a pattern, price not checked |
| [halfmonty](https://github.com/halfmonty/StringArtGenerator) | **Opened** | Tool is gone from its page; it points to StringRing, now Threaditate, which needs an account | Code free, MIT |
| [Thread Art Maker, Four T](https://play.google.com/store/apps/details?id=in.fourT.stringart) | No | Best-established app: 4.4 from 1,625 ratings. Thin thread is paid (₹270) | ₹50-8,400 items |
| [String Art Generator & Maker](https://play.google.com/store/apps/details?id=com.arzdrz.string_art) | No | New, 500+ downloads, ads | Free; small payment removes ads |
| [Photo String Art Maker](https://play.google.com/store/apps/details?id=com.photostringart) | No | **2.4 from 117.** Charges at step 200, mid-build | ₹470 |
| [Portrait String Art Maker](https://play.google.com/store/apps/details?id=com.portraitstringart.app) | No | Fixed at 2,000 lines; 3.9 from 174 | ₹499 and up |
| [StringArt, edalba](https://play.google.com/store/apps/details?id=com.edalba.stringart) | No | A reviewer says pins aren't numbered; 3.4 from 66 | Free |
| [Penelope](https://www.penelope.diy/) | No | Reviewers mention lost detail (search excerpt) | Not found |
| [String Atelier](https://play.google.com/store/apps/details?id=tech.ateliergroup.stringatelier) | No | Needs its own kit | With kit |
| Kits: [Spatar](https://spatar.de/en/faq), [RingString](https://ringstring.art/en/faq), [Let's String](https://letsstring.store/) | No | Tied to their board. Spatar and RingString have a place finder | See above |
| [Alinedecoart machine](https://www.kickstarter.com/projects/alinedecoart/the-worlds-all-in-one-automated-string-art-machine) | No | Kickstarter, 10 backers | $1,799+ |

## 6. The gap to aim for

**"Faces as good as the best paid tool, free, and a plan that bends to the board you actually made."**

The first half gets people to share it. The second half gets them to finish, and nobody I tested does it.

### The bar on experience

1. **Quality:** beat String Art App on both test photos, side by side, before building anything else. `lab/maker/rivals/sheet6.png` is the picture to beat.
2. **First portrait within about one second** of dropping a photo, already framed on the face. Nobody does the framing.
3. **The picture moves while you drag a slider.** None of the tools I tested does this. This is where Blood's speed becomes something a user can see.
4. **Never lose progress.** Any change after winding starts keeps the lines already on the board and plans the rest.
5. **A building screen readable from a metre away on a phone.** Stringer's shrinks there.

### Planning for the real board

- **Version 1, low risk:** type in your real nail count, the size of the last gap and your measured thread. The app re-plans at once and keeps your place. Add the mistake button and the thickness check.
- **The bold step, unproven:** photograph the nailed board and plan for those exact nails. I tested the planning half but **not** finding nails in a photo. Test that on a real board before promising it.

A nail count alone is not unique, since Polyatic and String Art App accept 237. The new part is uneven gaps, keeping the lines already wound, and telling people whether a mistake matters.

What is *not* a gap: voice, templates, privacy, colour, "runs in the browser", or WebAssembly.

## 7. Limits

- My solver is simple and tested on two pictures. Its faces are worse than String Art App's. Trust the differences between rows, not the absolute scores. The model has flat, opaque thread and ignores slack, nail width and shadows.
- Not read: Reddit (blocked) and the two Instructables builds (blocked), so first-hand accounts are few. App Store review text came only from search excerpts.
- Rivals marked "No" were not run: they are phone apps, kits or need an account. For those, "lacks" means "not found on their page".
- Portrait quality is my own judgement of two faces. String Art App and Wow! Strings used their own sizes and line counts for part of the comparison, so it is not a controlled test.
- I did not hear any voice guide, test a real phone, or see anything behind a payment or login.
- "Nobody" means nobody among the tools I ran.
- I built nothing physical and printed nothing.

## Rerun

From `council/lab/maker`, in Git Bash:

Put `LIN=1` first for the corrected brightness; without it you get my earlier numbers.

- `LIN=1 IMG=mona.raw node mist.mjs` and `LIN=1 IMG=target.raw node mist.mjs`: cost of mistakes
- `LIN=1 IMG=mona.raw L=2700 node uneven.mjs`, `LIN=1 IMG=target.raw L=1700 node uneven.mjs`: real nail positions
- `LIN=1 IMG=mona.raw L=2500 node extra.mjs`: thread length, late thickness fix, finding your place
- `LIN=1 IMG=mona.raw node r3.mjs`: nail counts and thread sizes
- `python tile.py 500 240 template.pdf && python check2.py`: template
- In `rivals/`: `node str2.mjs`, `deep.mjs`, `r3.mjs` to `r8.mjs` drive the rival sites; `python dark.py` checks preview honesty. Screenshots are beside them.
