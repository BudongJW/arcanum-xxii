<div align="center">

<img src="docs/media/hero.png" alt="ARCANUM XXII key art: a hooded fortune teller behind three tarot cards, surrounded by candles" width="100%">

# ARCANUM XXII · The Twenty-Third Card

**A candle-lit tarot deduction game in 320×180 pixels.**<br>
Read a stranger's past, present and future before the candles burn out — or before the omens fill the room.

<br>

<img src="https://img.shields.io/badge/version-v0.3%20prototype-f4ba48?style=for-the-badge&labelColor=180e1e" alt="version v0.3 prototype">
<img src="https://img.shields.io/badge/build-single%20HTML%20%C2%B7%20196%20KB-e47028?style=for-the-badge&labelColor=180e1e" alt="single HTML file, 196 KB">
<img src="https://img.shields.io/badge/runtime%20dependencies-0-8c9c4e?style=for-the-badge&labelColor=180e1e" alt="zero runtime dependencies">
<br>
<img src="https://img.shields.io/badge/palette-22%20colors-965876?style=for-the-badge&labelColor=180e1e" alt="22-color palette">
<img src="https://img.shields.io/badge/audio-synthesized%20jazz--horror-4e6c7a?style=for-the-badge&labelColor=180e1e" alt="synthesized jazz-horror audio">
<img src="https://img.shields.io/badge/tests-19%20passing-465430?style=for-the-badge&labelColor=180e1e" alt="19 tests passing">

<br><br>

[How to play](#-how-to-play) ·
[Features](#-features) ·
[Soundtrack](#-soundtrack) ·
[Run it](#-run-it-locally) ·
[Architecture](#-architecture) ·
[Credits](#-credits) ·
[한국어 문서](README.ko.md)

<br>

<img src="docs/media/gameplay.gif" alt="Gameplay: choosing Practice, placing three cards, reversing one, lighting a candle, then solving the reading" width="640">

</div>

---

## ✦ The premise

Every night a new guest sits down at your table and spreads **eight Major Arcana** in front of you.
Three of them are their story — **past, present, future** — in that order.

You may not ask. You may only **place cards and light a candle**, and watch how the table answers.
Six candles. Five omens. One reading that has to be right.

---

## ✦ How to play

<table>
<tr>
<td width="50%" valign="top">

**1. Place three cards** into the *Past*, *Present* and *Future* slots.

**2. Light a candle.** Each slot reacts:

| Mark | Meaning |
|---|---|
| Gold filled square | Right card, right slot — it stays for the next reading |
| Silver hollow square | The card is in the story, but in another slot |
| Short dash, card dims | The card has nothing to do with this guest |

**3. Reverse a card** (tap a placed card again) to ask a sharper question.
A wrong reversed card tells you whether the true card's number is **higher ▲ or lower ▼** — but every reversal adds an **omen**, right or wrong.

**4. Listen.** From the second candle on, the guest lets slip one line of their story per reading, up to three.

You lose when **six candles** are spent or **five omens** gather.

</td>
<td width="50%" valign="top">

<img src="docs/media/shot_play.png" alt="A reading in progress: guest dialogue, three slots, history grid, candidate cards" width="100%">

<img src="docs/media/shot_win.png" alt="Result screen after a successful reading" width="100%">

</td>
</tr>
</table>

### Controls

The interface is in Korean; every action also has a key.

| Action | Mouse / touch | Keyboard |
|---|---|---|
| Place a card | Tap a card in the bottom row | <kbd>1</kbd> – <kbd>8</kbd> |
| Take the last card back | Tap the same card again | <kbd>Backspace</kbd> |
| Pick a slot | Tap an empty slot | <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> |
| Reverse | Tap a placed card (tap once more to remove) | <kbd>R</kbd> |
| Light a candle | "촛불 켜기" (*light the candle*) button | <kbd>Enter</kbd> / <kbd>Space</kbd> |
| Menu | Title screen buttons | <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> |
| Copy result · Again · Title | Result window buttons | <kbd>C</kbd> · <kbd>Enter</kbd> · <kbd>Esc</kbd> |
| Sound on / off | Speaker icon, top right | <kbd>M</kbd> |

---

## ✦ Features

<table>
<tr>
<td width="33%" valign="top">

#### Today's Guest
One puzzle per day on Korean time, identical for every player. Results share as a grid of `●` `◐` `○` `▲` `▼` with no card names, so nothing is spoiled. Leave mid-reading and pick up where you stopped.

</td>
<td width="33%" valign="top">

#### Practice
Unlimited seeded readings. Append `?seed=anything` to replay the exact same guest and spread.

</td>
<td width="33%" valign="top">

#### Two layouts, one canvas
Landscape **320×180** and portrait **180×320**, picked by whichever scales larger. Integer device-pixel scaling only, so every pixel stays square.

</td>
</tr>
<tr>
<td valign="top">

#### Light without gradients
The candle pool, halos and ritual circle are built from four stepped colors and ordered dither. No blur, no glow, no alpha — the build fails if one slips in.

</td>
<td valign="top">

#### Adaptive soundtrack
A slow jazz ballad on the title screen; a tense minor-key reading theme that adds a heartbeat, a chromatic vibraphone line and a detuned music box as omens rise.

</td>
<td valign="top">

#### Tactile buttons
Every press drops the button one pixel, flashes it gold, kicks ash specks from its corners and plays a short wooden knock — then acts 110 ms later, so you see and hear it land.

</td>
</tr>
</table>

<details>
<summary><b>More under the hood</b></summary>

<br>

- **Zero network requests.** Fonts, sprites and music are baked into one `index.html`.
- **Honest animation.** Reactions reveal slot by slot; the history grid, card tints, omen count and new clue line stay hidden until the reveal reaches them.
- **Reduced motion.** `prefers-reduced-motion` turns off every CSS animation, particle, flicker and typewriter effect.
- **Tuning panel.** Press <kbd>`</kbd> (or add `#debug`) to change candidate count, candles, omen limit and clue timing, see the remaining solution count, and export the play log as JSON.
- **Deterministic rules engine.** Same seed, same puzzle. A greedy solver averages 3.58 candles with 8 candidates (worst case 4 of 6).

</details>

<div align="center">
<img src="docs/media/shot_title.png" alt="Title screen with GitHub link and sound toggle" width="62%">
&nbsp;
<img src="docs/media/shot_port_title.png" alt="Portrait title screen" width="17%">
&nbsp;
<img src="docs/media/shot_port_play.png" alt="Portrait reading screen" width="17%">
</div>

---

## ✦ Soundtrack

All music is **synthesized at runtime with the Web Audio API** — no audio files, no libraries. Eight instruments are built from oscillators, FM and filtered noise, then swung, humanized and sent through a dark 2.6-second room reverb.

| Track | Screen | Tempo | Mood |
|---|---|---|---|
| **Title** | Title, rules | 72 bpm, swing 0.64 | D-minor ballad — Dm(maj9) → Gm9 → C7♭9 → … → A7♭9, vibraphone melody, brushes |
| **Reading** | Reading | 88 bpm, swing 0.62 | A-minor, a creeping F→E bass motif, ride cymbal, Charleston-comp electric piano |
| **Win** | Result | sting | Resolves to a bright D major 9 arpeggio |
| **Lose** | Result | sting | Semitone cluster drone, a slowing heartbeat, a sagging music box |

The reading theme climbs through **three tension levels** as omens and spent candles pile up:

```mermaid
flowchart LR
    L0["<b>Level 0</b><br/>walking bass · ride · piano"]
    L1["<b>Level 1</b><br/>+ heartbeat kick<br/>+ chromatic vibraphone line"]
    L2["<b>Level 2</b><br/>+ busier ride · second heartbeat<br/>+ semitone stabs · A/B♭ drone<br/>+ ghost music box"]
    L0 -- "omens ≥ 2 or candles left ≤ 3" --> L1
    L1 -- "one omen from the limit or last candle" --> L2
```

**Listen:** [`docs/media/soundtrack_preview.mp3`](docs/media/soundtrack_preview.mp3) — 77 seconds: title → reading levels 0, 1, 2 → lose → win.

Before writing the engine, the usual open-source options were compared — ZzFXM, BeepBox / JummBox, Tone.js, Strudel, MuseScore, LMMS. A hand-written synth won on file size, zero dependencies and the ability to change the arrangement bar by bar. The comparison, mix levels and how to edit the score live in [`MUSIC.md`](MUSIC.md) (Korean).

---

## ✦ Run it locally

```bash
# build: fonts + sprite atlas + lint + single-file bundle  →  dist/index.html
python tools/build.py

# rules, layout and score tests
node tests/rules.test.js

# play
python -m http.server 8722 --directory dist
# open http://localhost:8722
```

Opening `dist/index.html` directly from disk also works (progress is simply not saved if storage is blocked).

**Requirements:** Python 3 with `Pillow` and `fontTools` for the build · Node.js 18+ for the tests · any modern browser to play.

---

## ✦ Architecture

```mermaid
flowchart LR
    subgraph SRC["Sources"]
        ART["assets/art<br/>key art · 16 px icons · sprites.pix"]
        FNT["assets/fonts/galmuri<br/>Galmuri11 Condensed · Bold"]
        JS["src/js/*.js"]
        SH["src/shell.html"]
    end
    BUILD{{"tools/build.py"}}
    CHK["Checks<br/>22-color palette · alpha 0/255<br/>no gradients · glow · rounded corners<br/>no external URLs"]
    OUT[["dist/index.html<br/>one file · ~196 KB"]]
    ART --> BUILD
    FNT --> BUILD
    JS --> BUILD
    SH --> BUILD
    BUILD --> CHK --> OUT
```

| Module | Role |
|---|---|
| `00_core.js` | Palette, seeded RNG, Korean-time dates |
| `10_data.js` | 12 Major Arcana (meanings, clue lines), 4 guests, UI strings |
| `20_rules.js` | Puzzle generation, judging, progression, remaining-solution count, share text |
| `30_font.js` | Bitmap font rendering and line wrapping |
| `40_audio.js` | Audio context, master chain, sound on/off, sound effects |
| `42_music.js` | Instruments, scores, bar-ahead scheduler, tension levels, offline render |
| `45_fx.js` | Sprite atlas, 3×5 digits, dither, light pool, ritual circle, particles |
| `50_view.js` | Layouts and drawing for every screen |
| `60_main.js` | Screens, input, button presses, timing, storage, sharing, tuning panel |

<details>
<summary><b>Repository layout</b></summary>

```text
arcanum22/
├── assets/
│   ├── art/              key art, icons, text-grid sprites, sources
│   └── fonts/galmuri/    Galmuri11 Condensed + Bold, OFL license
├── docs/media/           README images, gameplay GIF, soundtrack preview
├── dist/index.html       the game — one file
├── src/
│   ├── shell.html        page shell, CSS frame and transitions
│   └── js/               game modules (concatenated in order)
├── tests/rules.test.js   rules, layout and score tests
├── tools/build.py        atlas builder, linter, bundler
├── GAME_STYLE.md         style rules (Korean)
├── ART_DIRECTION.md      art direction and next art tasks (Korean)
└── MUSIC.md              music research, arrangement, mix levels (Korean)
```

</details>

---

## ✦ Palette

Twenty-two colors, enforced on every sprite at build time.

<img src="docs/media/palette.png" alt="22-color palette swatches" width="100%">

<details>
<summary><b>Hex values</b></summary>

<br>

| | | | | | |
|---|---|---|---|---|---|
| `void` #0a060e | `ink` #180e1e | `deep` #2a1830 | `line` #442646 | `plum` #6a3a5e | `mauve` #965876 |
| `blood` #4a0c14 | `wine` #8a1620 | `red` #d42e2a | `flame` #e47028 | `gold` #f4ba48 | `cream` #fcecba |
| `stone` #6a5e56 | `ash` #aa9e8a | `bone` #e6decc | `night` #283848 | `slate` #4e6c7a | `mist` #9cc6c2 |
| `dusk` #4e4856 | `rust` #825422 | `moss` #465430 | `lichen` #8c9c4e | | |

</details>

---

## ✦ Roadmap

- [x] Rules prototype — daily guest, practice, share, tuning panel, play log
- [x] Portrait layout
- [x] Art pass 1 — key art title, 12 card emblems, candle light pool, ritual circle, reaction particles
- [x] Sound pass 1 — adaptive jazz-horror soundtrack, tactile buttons, sound toggle
- [ ] Playtest with five or more first-time players
- [ ] Card miniatures (20×26) to replace the emblems
- [ ] Guest portraits with a two-frame breathing loop
- [ ] Tall candle meter and result-scene illustrations

---

## ✦ Credits

| | |
|---|---|
| Game design, concept art, code | [BudongJW](https://github.com/BudongJW) |
| Music and sound | Original, synthesized in code |
| Font | [Galmuri](https://github.com/quiple/galmuri) by Lee Minseo (quiple) — SIL Open Font License 1.1 |

## ✦ License

© 2026 BudongJW. All rights reserved — the source is published for reading and reference.
The Galmuri font files keep their own license: [`assets/fonts/galmuri/LICENSE`](assets/fonts/galmuri/LICENSE) (OFL 1.1).

<div align="center">
<br>
<sub>ARCANUM XXII · 스물세 번째 패</sub>
</div>
