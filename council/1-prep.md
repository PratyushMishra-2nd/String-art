# Prep: from any photo to what the engine needs

Shipped in `src/photo/`. Prototype, harness and pictures are in `council/lab/prep/` (not in git).
**Contact sheet:** `council/lab/prep/out/contact.jpg` (photo, before, after, both boards, verdicts).

## Result

Judged by eye on finished 240-nail thread portraits from our own engine. A lost or changed expression is a fail. 40 faces in 38 photos.

| Skin | Before (centre crop) | After, black on white | After, white on black |
|---|---|---|---|
| Dark, 13 | 0 pass, 1 weak, 12 fail | **10 pass, 3 weak, 0 fail** | 3 pass, 5 weak, 5 fail |
| Medium, 15 | 0 pass, 2 weak, 13 fail | **13 pass, 2 weak, 0 fail** | 6 pass, 6 weak, 3 fail |
| Light, 12 | 0 pass, 1 weak, 11 fail | **9 pass, 3 weak, 0 fail** | 6 pass, 6 weak, 0 fail |
| All, 40 | 0, 4, 36 | **32, 8, 0** | 15, 17, 8 |

Black on white is the safe board. White on black is clearly worse for dark skin, mostly because smiles and glasses break up.
I judged alone and I built it, so a second pair of eyes should check the sheet.

## What each megabyte buys

Sizes are brotli, black-on-white verdicts on the same 40 faces.

| Set | Download | Pass | Weak | Fail | |
|---|---|---|---|---|---|
| No models | 0 | 0 | 4 | 36 | |
| Face points + quick cut-out | **5.3 MB** | 29 | 10 | 1 | Harnaam's turban vanishes; Maathai's headwrap and the side-lit man's hair suffer |
| + careful cut-out, 8 bit **(shipped)** | **+3.7 = 9.0 MB** | 32 | 8 | 0 | |
| + careful cut-out, original | +15.0 = 20.3 MB | 32 | 8 | 0 | same pictures, at most 1.1 grey levels of 255 apart |

The 3.7 MB loads by itself in the background. Until it arrives the quick cut-out is used.

| File | Raw | Brotli |
|---|---|---|
| vision.wasm | 13.79 MB | 2.63 MB |
| face.task (478 face points; expression model removed) | 2.80 MB | 2.36 MB |
| person.tflite (quick cut-out) | 0.25 MB | 0.20 MB |
| loader and worker | 0.53 MB | 0.12 MB |
| parts.tflite (careful cut-out: hair, skin, glasses) | 4.44 MB | 3.74 MB |

**The host must compress these.** Raw, the first set is 17.4 MB. Many hosts do not compress `.tflite`, `.task` or `.wasm` by default.
`wasm-opt -Oz` did not shrink the wasm after compression.

## Privacy: one thing found and removed

MediaPipe's published library posts usage counts and timings to `odml.pa.googleapis.com` every 60 seconds. It does not send the photo, but it breaks our promise.
Short tests miss it. I cut it out of our copy, and a test fails if it returns. After the cut: 59 photos in 136 seconds, no request to another site.
Also set a page policy of `connect-src 'self'` (plus `blob:` and `data:` if needed) so the browser itself enforces it.

## The pipeline

1. **Shrink** to 1600 px. **Find faces**; if none or only tiny ones, search again in overlapping windows.
2. **Frame**: chin to top of hair, turban or scarf, read from the quick cut-out. A tight photo is framed closer; past its edge we fade to backdrop.
3. **Cut out** the person. Other faces are removed.
4. **Light and tone**: compare each face with its own skin in equal light ratios; even out half of the broad light; set skin at .36 to .74 by how light it really is. Dark skin stays dark and keeps feature contrast.
5. **Mouth**: lips in a beard are held near the beard's tone, and shine on lips to the skin's. Teeth are kept: an open mouth, or far less red than the lips.
6. **Glasses**: the frame becomes one calm line without glints; the eyes are untouched.
7. **Backdrop** flat .45, moved by .13 if the head's edge has the same tone.
8. **Care**: backdrop 10, body 12, hair and outline 18, face 28, nose 38, brows 44, eyes and lips 60.

No face: the quick model also finds animals, so the ring goes round the pet and its surroundings are quietened. Otherwise the biggest centred square.

## Using it

- `warm()`: call when the page is idle or "Choose a photo" is pressed. Resolves true once the careful cut-out is in. If a portrait was framed before that, call `frame` again.
- `readPhoto(image)`: `faces`, `notes`, `board`. With several faces `notes` is only about that; show `Found.notes` for the face picked.
- `frame(image, face, crop)`, then `cropOf(portrait)` for the ring and `notesOf(portrait)` for everything about that face, light included.
- `board` is `"both"` with a closed mouth, no glasses and no strong beard: 6 photos of the set, 5 pass and 1 weak on black. Otherwise suggest black on white.
- `live(video)`.

## Time

On this laptop, processor only, hidden Chrome, other work running.

| | |
|---|---|
| First photo, models from local disk | 0.7 to 1.0 s |
| Later photos, typical | 0.25 to 0.38 s (quick cut-out only: 0.12 to 0.13 s) |
| Hard photo (tiny or several faces) | 0.7 to 1.7 s |
| Moving the ring | about 0.25 to 0.37 s, a new careful cut-out each time, so not smooth while dragging |
| Camera | 11 to 29 a second depending on load; the page dropped almost no frames |

## What I compared

| Way | Size | Time | Licence | Verdict |
|---|---|---|---|---|
| MediaPipe Face Landmarker | 2.4 MB | 10 ms per camera frame | Apache-2.0 | **used**: gives eyes, lips, brows |
| BlazeFace short / full range | 0.23 / 1.08 MB | 16 / 19 ms | Apache-2.0 | finds every face but the tiny one, but gives only a box |
| Browser's own FaceDetector | 0 | - | - | not there in Chrome 159 |
| Selfie segmenter | 0.2 MB | 8 ms | Apache-2.0 | **used**: framing, camera, first result |
| Selfie multiclass, 8-bit weights | 3.7 MB | 177 ms | Apache-2.0 | **used** |
| Same, 8-bit sums too | 3.7 MB | 439 ms | Apache-2.0 | glasses lost |
| MODNet, 8 bit | 6.6 MB | 395 ms | Apache-2.0, not re-checked | failed two hard photos |
| U2-Netp | 4.6 MB | 1,060 ms | Apache-2.0, not re-checked | cuts off hair |
| BiRefNet lite | 114 MB | not run | - | too big |

MODNet and U2-Netp also need another 2.5 MB runtime. All of these run offline from our own files.

## Every photo

| Photo | Group | Before | Black on white | White on black | Note | Licence |
|---|---|---|---|---|---|---|
| davis | dark skin | fail | pass | weak | open smile kept | [CC BY 4.0](<https://commons.wikimedia.org/wiki/File:Viola_Davis_2026_(cropped).jpg>) |
| maathai | dark skin | fail | pass | weak | smile and headwrap kept | [CC BY-SA 2.0](<https://commons.wikimedia.org/wiki/File:Wangari_Maathai_in_2001.jpg>) |
| nyongo | dark skin | fail | weak | weak | small open smile reads as closed lips | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:LupitaNyongo-byPhilipRomano3.jpg>) |
| okonjo | dark skin | fail | pass | fail | glasses calm, headwrap busy | [CC BY-SA 2.0](<https://commons.wikimedia.org/wiki/File:Ngozi_Okonjo-Iweala_takes_over_as_new_WTO_Director-General,_1_March_2021_(50993534756)_(cropped).jpg>) |
| annan | dark skin | fail | pass | fail |  | [CC BY 3.0](<https://commons.wikimedia.org/wiki/File:Kofi_Annan_(2018).jpg>) |
| gurira | dark skin | fail | pass | fail | tinted glasses, smile kept | [CC BY 4.0](<https://commons.wikimedia.org/wiki/File:Danai_Gurira_2024_(cropped).jpg>) |
| tutu | dark skin | fail | weak | weak | far eye lost in glare, smile faint | [Public domain](<https://commons.wikimedia.org/wiki/File:Archbishop-Tutu-medium.jpg>) |
| questlove | dark skin | fail | weak | fail | turned, eyes tangle with glasses | [CC BY 2.0](<https://commons.wikimedia.org/wiki/File:Back2Basics_@_Hard_Rock_Cafe_080814_Photo_by_Jason_Melcher_IMG_3382_(14847453616)_(cropped).jpg>) |
| sirleaf | dark skin | fail | pass | fail | smile and glasses kept | [Public domain](<https://commons.wikimedia.org/wiki/File:Ellen_Johnson-Sirleaf_(2022)_(cropped).jpg>) |
| streetboy | dark skin | weak | pass | pass | top of head outside the photo; no black block now | [CC BY-SA 3.0](<https://commons.wikimedia.org/wiki/File:Boy_in_New_Delhi_-_Kristian_Bertel.jpg>) |
| ilaiyaraaja | dark skin | fail | pass | pass | smile kept | [CC BY-SA 3.0](<https://commons.wikimedia.org/wiki/File:Ilaiyaraaja_at_Merku_Thodarchi_Malai_Press_Meet_(cropped).jpg>) |
| jemison | dark skin | fail | pass | pass | smile kept | Public domain |
| douglass | dark skin | fail | pass | weak |  | Public domain |
| sethupathi | medium skin | fail | pass | weak | no white mouth now | [CC BY 3.0](<https://commons.wikimedia.org/wiki/File:Vijay_Sethupathi_at_the_premiere_of_Merry_Christmas_2_(cropped).jpg>) |
| nandita | medium skin | fail | pass | fail | glasses no longer tangle | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:Nandita_Das_2025_(cropped).jpg>) |
| murmu | medium skin | fail | pass | pass | lipstick shine held down | [GODL-India](<https://commons.wikimedia.org/wiki/File:President_of_India_Droupadi_Murmu_official_portrait_(cropped).jpg>) |
| kalam | medium skin | fail | pass | weak |  | [GODL-India](<https://commons.wikimedia.org/wiki/File:A._P._J._Abdul_Kalam.jpg>) |
| manmohan | medium skin | fail | pass | pass | turban whole | [GODL-India](<https://commons.wikimedia.org/wiki/File:Official_Portrait_of_the_Prime_Minister_Dr._Manmohan_Singh_(3x4_cropped).jpg>) |
| harnaam | medium skin | fail | pass | pass | turban needs the careful cut-out | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:541_6090_harnaam_kaur_project_60.jpg>) |
| chawla | medium skin | fail | pass | weak | smile kept | [Public domain](<https://commons.wikimedia.org/wiki/File:Kalpana_Chawla,_NASA_photo_portrait_in_orange_suit.jpg>) |
| dhanush | medium skin | fail | pass | fail |  | [CC BY-SA 3.0](<https://commons.wikimedia.org/wiki/File:Dhanush_at_%E2%80%98Asuran%E2%80%99_Success_Meet_(cropped).jpg>) |
| kohli | medium skin | fail | weak | weak | eyes in shadow run into one dark line | [GODL-India](<https://commons.wikimedia.org/wiki/File:Virat_Kohli_during_the_India_vs_Aus_4th_Test_match_at_Narendra_Modi_Stadium_on_09_March_2023.jpg>) |
| mandhana | medium skin | fail | pass | pass | smile kept; a dark suit behind her stays | [GODL-India](<https://commons.wikimedia.org/wiki/File:Smriti_Mandhana.jpg>) |
| omar | medium skin | fail | pass | pass | headscarf and smile kept | [Public domain](<https://commons.wikimedia.org/wiki/File:Ilhan_Omar,_official_portrait,_116th_Congress_(cropped)_A.jpg>) |
| girl | medium skin | weak | pass | fail |  | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:Young_girl_smiling_in_sunshine_(2).jpg>) |
| laugh | medium skin | weak | pass | pass | laugh kept | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:Laughing_boy_at_golden_hour.jpg>) |
| tiny | medium skin | fail | weak | weak | face about 60 pixels high | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:Children_of_Bihar_2026_(1).jpg>) |
| loving | medium skin | fail | pass | weak | other person taken out | [Public domain](<https://commons.wikimedia.org/wiki/File:Mildred_and_Richard_Loving_1967_by_UPI.jpg>) |
| karman | light skin | fail | pass | weak |  | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:Tawakkol_Karman_Photo.jpg>) |
| goodall | light skin | fail | pass | pass |  | [Public domain](<https://commons.wikimedia.org/wiki/File:Deputy_Secretary_Higginbottom_Poses_for_a_Photo_With_Dr._Jane_Goodall_and_the_State_Department%27s_Global_Health_Diplomacy_Director_Jordan_in_Washington_(22365513310)_(2)_(cropped_2).jpg>) |
| sanders | light skin | fail | weak | weak | upper lip looks like a moustache | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:Bernie_Sanders_February_2026_(cropped).jpg>) |
| aiweiwei | light skin | fail | weak | weak | narrow eyes look closed | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:Aj_Wej-wej_I_(2017).jpg>) |
| yeoh | light skin | fail | pass | pass |  | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:Michelle_Yeoh-2268.jpg>) |
| oldbeard | light skin | fail | pass | weak |  | [CC0](<https://commons.wikimedia.org/wiki/File:Photography-wallpaper-facial-hair-man-beard-chin-moustache-human-elder-portrait-1453095.jpg>) |
| sidelight | light skin | fail | pass | pass |  | [No restrictions](<https://commons.wikimedia.org/wiki/File:Portrait_of_a_man_-_Mr_Tullaway_(10257488216).jpg>) |
| ride | light skin | fail | pass | weak |  | Public domain |
| lincoln | light skin | weak | pass | pass |  | Public domain |
| loving#1 | light skin | fail | weak | weak | some of the other person's hair stays | [Public domain](<https://commons.wikimedia.org/wiki/File:Mildred_and_Richard_Loving_1967_by_UPI.jpg>) |
| twins | light skin | fail | pass | pass | smile kept | [Public domain](<https://commons.wikimedia.org/wiki/File:Mauch_Twins.jpg>) |
| twins#1 | light skin | fail | pass | pass | smile kept | [Public domain](<https://commons.wikimedia.org/wiki/File:Mauch_Twins.jpg>) |
| dog | no face | fail | weak | weak | whole dog in the ring, but a body is a weak subject | [Public domain](<https://commons.wikimedia.org/wiki/File:Golden_Retriever_Dukedestiny01_drvd.jpg>) |
| taj | no face | weak | weak | weak | building too fine for thread | [CC BY-SA 4.0](<https://commons.wikimedia.org/wiki/File:Taj_Mahal_(Edited).jpeg>) |
| sim-behind-gurira | light simulated | fail | pass | weak |  | made here |
| sim-dim-gurira | light simulated | weak | pass | weak |  | made here |
| sim-behind-mandhana | light simulated | weak | pass | weak |  | made here |
| sim-dim-mandhana | light simulated | weak | pass | weak |  | made here |
| sim-behind-yeoh | light simulated | fail | weak | pass |  | made here |
| sim-dim-yeoh | light simulated | weak | pass | pass |  | made here |

Six more pet photos were tried only for framing. Two (labrador, Persian cat) were taken for a face and framed close; the labrador came out well. Four were framed as whole animals, but the ring clips the tips of ears, a paw and a crest. Whole bodies are weak in thread.
The six "light simulated" photos are darkened copies of three others, because I found no free backlit portrait. They are not a real test of backlight.

**Licences.** Every photo may be shown with its author and licence beside it; CC BY-SA also asks that portraits made from it carry the same licence. `photos/SOURCES.md` has the authors. For the app's own pages I advise against streetboy, girl and laugh (children who can be recognised) and against living public figures (it can look like endorsement). Safest: tutu, sirleaf, chawla, omar, goodall, jemison, ride, douglass, lincoln are public domain, of which douglass and lincoln raise no question of a living person's or recent estate's rights.

## What still fails, and what the app says

| Trouble | What we say |
|---|---|
| Eyes in shadow (kohli) | "The eyes are in shadow. Try a photo facing a window." |
| Hard side light | "Strong light from one side hides half the face. Softer light works better." |
| Turned face (questlove, sanders) | "The face is turned to the side. A photo looking at the camera works better." |
| Small face (tiny) | "The face is very small in this photo. A closer photo will look more like them." |
| Light behind | "The light is behind them, so the face is dark. Turn to face the light." |
| Dark photo | "The face is very dark in this photo. Try one with more light on it." It judges the photo's brightest part, so dark skin in good light never gets it |
| No person's face | "I can't find a person's face. For a pet, move the ring close around its face." |

No warning yet for: a small, barely open smile (nyongo), narrow eyes that look closed (aiweiwei), glare on glasses (tutu), hair of a second person who touches the first (loving), a body without a face behind the person (mandhana).
A backlit light-skinned face comes out too dark (sim-behind-yeoh); the note is shown.

## Blood

Only `shape.ts` could move: 27 ms per photo and 19 ms per camera frame in TypeScript, mostly blurs, logs and per-pixel sums. The models take the rest and cannot move. Worth doing for the camera only after a real phone shows it is needed.

## Not checked

- **A real phone.** Slowing the processor in Chrome does not slow the worker, so I have no honest phone figure for photos or camera.
- Safari and Firefox. Real download time on mobile data. The graphics-card path.
- A real camera: the camera figures come from a small looping video.
- Real backlit and low-light photos.
