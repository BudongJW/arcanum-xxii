<div align="center">

<img src="docs/media/hero.png" alt="ARCANUM XXII key art: a hooded fortune teller with candle-lit hood edges, a gold pendant and rings, behind three tarot cards, surrounded by candles" width="100%">

# ARCANUM XXII · The Twenty-Third Card

**A candle-lit tarot push-your-luck game in 320×180 pixels.**<br>
Flip one more card for a bigger reading — or stop before the guest takes your seat.

<br>

<img src="https://img.shields.io/badge/version-v1.1-f4ba48?style=for-the-badge&labelColor=180e1e" alt="version v1.1">
<img src="https://img.shields.io/badge/build-single%20HTML%20%C2%B7%20312%20KB-e47028?style=for-the-badge&labelColor=180e1e" alt="single HTML file, 312 KB">
<img src="https://img.shields.io/badge/runtime%20dependencies-0-8c9c4e?style=for-the-badge&labelColor=180e1e" alt="zero runtime dependencies">
<br>
<img src="https://img.shields.io/badge/palette-22%20colors-965876?style=for-the-badge&labelColor=180e1e" alt="22-color palette">
<img src="https://img.shields.io/badge/audio-synthesized%20jazz--horror-4e6c7a?style=for-the-badge&labelColor=180e1e" alt="synthesized jazz-horror audio">
<img src="https://img.shields.io/badge/tests-73%20passing-465430?style=for-the-badge&labelColor=180e1e" alt="73 tests passing">

<br><br>

[How to play](#-how-to-play) ·
[Features](#-features) ·
[Soundtrack](#-soundtrack) ·
[Run it](#-run-it-locally) ·
[Architecture](#-architecture) ·
[Credits](#-credits) ·
[한국어 문서](README.ko.md)

<br>

<img src="docs/media/gameplay.gif" alt="Gameplay: a guest sits down, five cards are flipped one by one, Judgement doubles the light, the reader stops and the guest leaves satisfied" width="640">

</div>

---

## ✦ The premise

Seven guests come to your table, one per night. Each wants a little **light** from the cards.

You flip the Major Arcana one at a time. Upright cards give light. Reversed cards light an **omen** — a crow, a cracked mirror or a black cat — and with every omen the guest leans a little closer.

Give them what they asked for and you may stop. Or flip one more, because **every point of light past their wish counts double**. If the same omen shows up twice, the guest takes your seat and a candle goes out — you keep only half of what they wished for. The more omens are lit, the likelier the next one is a repeat — so every flip is a real choice. Lose all three candles and the night is over for good.

Some nights are worse than others. A crow cries outside the window, or the candles flicker with no wind at all. Sometimes the lights go out for a moment, and something in the dark looks back.

On the seventh night a hooded guest asks for the **twenty-third card**. It is shuffled into the deck.

---

## ✦ How to play

<table>
<tr>
<td width="50%" valign="top">

**1. Flip a card** ("한 장 뒤집기"). Upright cards add light. Reversed cards light one of three omens: crow, cracked mirror or black cat. Each card carries its own omen; you only find out which when it turns.

**2. Fill the guest's wish.** The light bar shows how much they want — 4 on the first night, one more each night after.

**3. Stop or push.** Once the wish is filled, the stop button ("멈추기") lights up.

| | Score for the night |
|---|---|
| Stop at exactly the wish | the wish |
| Every extra point of light | **+2** |
| The same omen a second time | **half** the wish (rounded down), and one candle goes out |

When the night ends, the banner adds it up one piece at a time — `wish 4 + extra 3×2 = 10` — with a tick for each piece, and only then does the score at the top move.

**4. Survive seven nights.** Each candle still burning at the end is worth **+10**. Your total earns a title, from 견습 점술가 (apprentice) to XXII를 본 자 (one who saw XXII) at 175.

**Night events.** Twice a run, on two of nights 2–6, a notice opens before the first card:

| Event | What changes |
|---|---|
| 까마귀 우는 밤 (the crow cries) | The night starts with the crow omen already lit, so the very first flip carries risk. Extra light counts **×3**. |
| 촛불이 흔들리는 밤 (the candles flicker) | A banked night scores **×2** — `(wish 5 + extra 2×2) ×2 = 18`. A failed night scores **0**. |

The hint line, the caption and the music all change on these nights, so you always know which rules are in play.

Ten cards bend the rules — the Fool forces the next card upright, the High Priestess peeks at it, Death wipes the table, the Tower knocks down your best card, the Moon hides its result until you stop, Judgement doubles the night's light, the World ends the night at once. The caption under the table explains every card the moment it lands.

**First time?** A guided one-guest tutorial ("튜토리얼") runs before your first real night. Sixteen short steps, one idea each: the screen dims, the part being explained stays lit inside a blinking frame, and a coach box types out what it does. Every number is read from the live table ("stop now for 8 — wish 4 + extra 2×2"). Only the move being taught works; tap anywhere else and the frame flashes red. Tap to finish the text, tap again to move on, or hit "건너뛰기" to skip.

<img src="docs/media/shot_tutorial.png" alt="Tutorial step 6: the screen is dimmed except the reversed card and the omen slots, each in a gold frame; the reversed card carries a crow mark, the crow slot is lit, and the coach box explains that a reversed card lights an omen instead of giving light" width="100%">

</td>
<td width="50%" valign="top">

<img src="docs/media/shot_play.png" alt="Five cards on the table, a reversed Magician marked with a cracked mirror, Judgement doubling the light to 10 of 4, the stop button lit" width="100%">

<img src="docs/media/shot_event.png" alt="Night-event notice over a darkened table: 까마귀 우는 밤 in red, then the effect line (crow omen lit from the start, extra light ×3), a mood line and a 확인 button" width="100%">

<img src="docs/media/shot_danger.png" alt="A crow night with two omens lit, crow and black cat: the guest's face fills the portrait, red eyes, darkened edges and an orange warning line saying the same omen again ends the night" width="100%">

<img src="docs/media/shot_result.png" alt="Result window: seven nights survived, score 99, title 골목 점술가, the first night failed in red and still worth 2" width="100%">

</td>
</tr>
</table>

<details>
<summary><b>All 22 cards + one</b></summary>

<br>

| # | Card | Upright effect |
|---|---|---|
| 0 | The Fool | Light +1, next card is always upright |
| 1, 4, 5, 6, 8, 11, 14 | Magician, Emperor, Hierophant, Lovers, Strength, Justice, Temperance | Light +2 |
| 3, 7, 17, 19 | Empress, Chariot, Star, Sun | Light +3 |
| 2 | The High Priestess | Light +1, reveals whether the next card is upright |
| 9 | The Hermit | Light +1, puts out the most recent omen |
| 10 | Wheel of Fortune | Coin flip: light +4 or one omen |
| 12 | The Hanged Man | Light +1 |
| 13 | Death | Clears all light and omens on the table |
| 15 | The Devil | Light +5, but one omen |
| 16 | The Tower | Your highest light card collapses |
| 18 | The Moon | Lands face down; on stop it turns into light +4 or one omen |
| 20 | Judgement | Light counts double this night |
| 21 | The World | Light +3, the guest is satisfied at once |
| XXII | The Twenty-Third Card | Last night only. Upright: light ×2 and the night ends. Reversed: every candle goes out |

Any card drawn reversed is simply one omen. Every card's omen (crow, mirror or cat) is fixed by the night's seed, so everyone playing the same daily deck meets the same omens.

</details>

### Controls

The interface is in Korean; every action also has a key.

| Action | Mouse / touch | Keyboard |
|---|---|---|
| Flip a card | "한 장 뒤집기" button or the deck | <kbd>Space</kbd> / <kbd>Enter</kbd> / <kbd>D</kbd> |
| Stop and bank the night | "멈추기" button | <kbd>S</kbd> |
| Next guest / see result | Button in the night banner | <kbd>Space</kbd> / <kbd>Enter</kbd> |
| Close a night-event notice | Tap anywhere or "확인" | <kbd>Space</kbd> / <kbd>Enter</kbd> / <kbd>Esc</kbd> |
| Menu | Title screen buttons | <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> (<kbd>Enter</kbd>: Today's Guest) |
| Pick today's card | One of three face-down cards | <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> (<kbd>Space</kbd> / <kbd>Enter</kbd>: middle card) |
| Card screen → result | "결과 보기" | <kbd>Space</kbd> / <kbd>Enter</kbd> after picking, <kbd>Esc</kbd> |
| Pause | Menu icon at the left end of the top bar | <kbd>Esc</kbd> / <kbd>P</kbd> (quit: <kbd>Q</kbd>) |
| Records | "기록", top right of the title screen | <kbd>R</kbd> (back: <kbd>Esc</kbd>) |
| Copy result · Again · Title | Result window buttons | <kbd>C</kbd> · <kbd>Enter</kbd> · <kbd>Esc</kbd> |
| Sound on / off | Speaker icon, top right, or the pause window | <kbd>M</kbd> |
| Reader training | Rank badge on the title screen ("점성술사 Lv.4") | <kbd>T</kbd> |
| Pick · learn · back (training) | Skill slot · "익히기" · "돌아가기" | Arrow keys · <kbd>Enter</kbd> / <kbd>Space</kbd> · <kbd>Esc</kbd> / <kbd>Backspace</kbd> |

The title menu has four buttons: Today's Guest (with a green check once done), Yesterday's Guest, Practice and Tutorial (튜토리얼). A rank badge sits in the corner and blinks "!" when a skill point is waiting. The pause window repeats the three rules, says whether leaving is safe (Today's Guest progress is saved; practice and Yesterday's Guest are not), and offers Resume, Sound and Quit. <kbd>Esc</kbd> never blocks the browser's own exit from full screen.

---

## ✦ Features

<table>
<tr>
<td width="33%" valign="top">

#### Today's Guest
One deck per day on Korean time — the same card order, reversals and coin flips for every player, so scores compare fairly. Each day is numbered (`오늘의 손님 #8`), and results share as `●` `◆` `×` marks per night with no card names. Leave mid-run and pick up where you stopped. The records screen keeps your streak, best streak, survival rate and how often you reached each title. Finish the day and you draw **today's card**: pick one of three face-down cards for a card name and a one-line good-luck note, labeled as just for fun, which also closes the share text.

</td>
<td width="33%" valign="top">

#### Practice
Unlimited seeded runs. Append `?seed=anything` to replay the exact same seven decks. **Yesterday's Guest** replays yesterday's daily deck (`어제의 손님 #7`) to catch a missed day or compare with a friend's share; it never touches records or streaks, and shows your own score from that day if you played it.

</td>
<td width="33%" valign="top">

#### Two layouts, one canvas
Landscape **320×180** and portrait **180×320**, picked by whichever scales larger. Integer device-pixel scaling only, so every pixel stays square.

</td>
</tr>
<tr>
<td valign="top">

#### Tension you can see
A heartbeat and a held breath before each flip. With every omen the candle pool dims, the guest's eyes turn red, then their face fills the portrait while the screen edges darken. When an omen repeats, the guest lunges at the screen.

</td>
<td valign="top">

#### Adaptive soundtrack
A slow jazz ballad on the title screen; a minor-key reading theme that adds a heartbeat, a chromatic vibraphone line and a detuned music box as omens rise.

</td>
<td valign="top">

#### Tactile buttons
Every press drops the button one pixel, flashes it gold, kicks ash specks from its corners and plays a short wooden knock. Flips start instantly; screen changes wait 110 ms so you see the press land.

</td>
</tr>
</table>

<details>
<summary><b>More under the hood</b></summary>

<br>

- **Zero network requests.** Fonts, sprites and music are baked into one `index.html`.
- **23 hand-made emblems.** Every card has a 16×16 emblem in the 22-color palette, drawn as text grids in `assets/art/sprites.pix`.
- **Thumb-sized taps.** Big buttons take taps 2–3 logical pixels beyond their drawing, and the icons sit in larger cells. On a phone held upright the main buttons take a 48 px-tall tap; held sideways every target is at least 24 px (WCAG 2.2 minimum). Copy and GitHub fire when the finger lifts, which is when touch browsers grant clipboard and pop-up access.
- **No accidental double taps.** Taps are ignored for 0.22 s after a screen or night changes, and pressing "멈추기" too early shakes the button and flashes the reason ("빛 N 더 필요").
- **Small-frame hint.** Inside the contest site's 16:9 frame a phone shows the game at 1×; the title screen then suggests the site's full-screen mode. The game adds no full-screen button of its own.
- **Three scares, kept kid-safe.** A lunge when an omen repeats or XXII turns reversed (the guest's face grows to fill the screen in 0.72 s), one blackout per run (the screen goes dark as a card lands and two red eyes open), and a triple knock if you sit on two lit omens for five seconds. No blood, no screams, no white flashes; the tutorial never scares.
- **Today's card stays fair.** The three candidates come from the date, score and number of flips, not from the deck, so sharing your card reveals nothing about the day's card order. The 23 notes are everyday encouragements drawn from each card's upright meaning; none of them warns or predicts harm.
- **Readable text.** Every line of information is at least 4.5:1 against the background (WCAG AA), and a test fails the build if one slips; disabled labels are at least 3:1. Modal windows dim the table with a 75% dither.
- **Reduced motion.** `prefers-reduced-motion` turns off every CSS animation, particle, flicker, shake, typewriter effect and the lunge, and shortens the pre-flip pause.
- **Tuning panel.** Press <kbd>`</kbd> (or add `#debug`) to change nights, candles, omen kinds, reversal rate, the wish curve, the candle bonus and the number of night events, peek at the next card (practice only), and export the play log as JSON. The public build shows no hint for it on the title screen.
- **Deterministic rules engine.** Same seed, same seven decks. A 1,500-run simulation is part of the test suite: stopping as soon as possible averages about 81 points, pushing four past the wish about 104, and about 82% of runs survive all seven nights. Another test checks that the chance of failing on the next flip climbs with every lit omen (0%, 8%, 15%, 23%).

</details>

### Reader training

<div align="center">
<img src="docs/media/shot_train.png" alt="Training screen: rank 점성술사 Lv.4 with an XP bar and one skill point on the left, and a three-by-three grid of skills on the right, with the star branch learned down to its second tier and its third skill selected" width="62%">
</div>

Every run's score is added to your reader XP (the tutorial excluded). Level L needs 50 × L XP to reach the next, up to Lv.10, and each level gives one skill point. Nine skills sit in three branches of three tiers; learn a branch top to bottom. Your title is the branch you have learned most of — 촛불지기 (candle keeper), 점성술사 (astrologer) or 부적술사 (talisman maker) — or 수련생 (apprentice) with none and 대점술사 (grand reader) with all nine. Skills start with your next run and apply in every mode.

| Branch | Tier 1 | Tier 2 | Tier 3 |
|---|---|---|---|
| Candle | +3 per candle left at the end | Relights one candle before the last guest | Once per run, a failed night keeps its candle (not XXII) |
| Star | When you could stop and the next card would fail the night, the deck trembles | The upright Wheel of Fortune always gives +4 | Three times per run, meeting the wish shows the next card's direction |
| Talisman | Once per run, with two omens lit, the older one is cleared | Crow nights start with no omen (extra ×3 stays) | Once per run, a repeated omen does not end the night |

When a skill fires, the bottom line says so in gold for two seconds; the deck's tremble comes with a red warning line. XP is a record, not a currency: nothing is spent, bought or lost. With all nine skills the simulated average rises from 95 to 140 points (+47%), and the share text gains your rank (`점성술사 Lv.4`) so friends comparing a daily score can see it.

### The fortune teller, repainted

<div align="center">
<img src="docs/media/keyart_compare.png" alt="The key art's fortune teller before (left) and after (right) the repaint, at 3×: the right one has warm rim light along the lower hood edges, folds in the hood, gold trim around the face opening and a gold pendant" width="62%">
</div>

The title screen's fortune teller was repainted after a round of pixel-art references (Slynyrd's light, idle and wind posts, Derek Yu's selective outlines, Valve's flicker strings, uplighting in film, Inscryption's dealer). Light now comes from below and from the candles: a broken one-pixel warm rim on the hood edges that face a flame (brighter on the left, where four candles stand), cool specks on the top edge, folds, gold trim around the face, a pendant and rings, and fingertip shadows. The face stays a starry void.

Nine small motions run on top: a one-pixel breath every 2.8 s, a glance toward the cards and to each side with a blink, rim light that follows a 10 Hz flicker string, twinkling stars in the hood, a pulsing eye core, two motes circling inside the crystal ball, a pendant and rings that catch the light, a lifted finger and a curl of candle smoke. Reduced motion keeps only the breath and gaze. The original key art is kept in `assets/art_src/`; `tools/seer_paint.py` rebuilds the repaint, the breathing layer and the motion points from it.

<div align="center">
<img src="docs/media/shot_title.png" alt="Title screen with four menu buttons (Today's Guest, Yesterday's Guest, Practice, Tutorial), the rank badge 점성술사 Lv.4 with a blinking !, GitHub link, records link and sound toggle" width="62%">
&nbsp;
<img src="docs/media/shot_port_title.png" alt="Portrait title screen" width="17%">
&nbsp;
<img src="docs/media/shot_port_play.png" alt="Portrait reading screen" width="17%">
<br><br>
<img src="docs/media/shot_stats.png" alt="Records screen: 12 daily guests, 75% completion, a 5-day streak, best 7 days, and a bar per title with today's title in gold" width="62%">
<br><br>
<img src="docs/media/shot_fortune.png" alt="Today's card: the middle of three cards turned over to The Star, with the note '작은 바람 하나가 이루어지는 날' (a small wish comes true today)" width="62%">
</div>

---

## ✦ Soundtrack

All music is **synthesized at runtime with the Web Audio API** — no audio files, no libraries. Eight instruments are built from oscillators, FM and filtered noise, then swung, humanized and sent through a dark 2.6-second room reverb.

| Track | Screen | Tempo | Mood |
|---|---|---|---|
| **Title** | Title | 72 bpm, swing 0.64 | D-minor ballad — Dm(maj9) → Gm9 → C7♭9 → … → A7♭9, vibraphone melody, brushes |
| **Reading** | Table | 88 bpm, swing 0.62 | A-minor, a creeping F→E bass motif, ride cymbal, Charleston-comp electric piano |
| **Win** | Result | sting | Resolves to a bright D major 9 arpeggio |
| **Lose** | Result | sting | Semitone cluster drone, a slowing heartbeat, a sagging music box |

The reading theme climbs through **three tension levels** as omens pile up on the table:

```mermaid
flowchart LR
    L0["<b>Level 0</b><br/>walking bass · ride · piano"]
    L1["<b>Level 1</b><br/>+ heartbeat kick<br/>+ chromatic vibraphone line"]
    L2["<b>Level 2</b><br/>+ busier ride · second heartbeat<br/>+ semitone stabs · A/B♭ drone<br/>+ ghost music box"]
    L0 -- "first omen, an event night, or the seventh night" --> L1
    L1 -- "two omens lit" --> L2
```

Sound effects follow the cards: a paper swish on each flip, a heartbeat during the pause, rising bell notes scaled to the light gained, a detuned stab for every omen, a low gong for Death, falling stone for the Tower, and a warm chord when you bank the night. Night events open with two crow caws or a gust of wind, and the scares bring their own: a sharp intake of breath and a dissonant stab for the lunge, a candle-snuffing gust and a low hum for the blackout, three knocks on a wooden door.

**Listen:** [`docs/media/soundtrack_preview.mp3`](docs/media/soundtrack_preview.mp3) — 77 seconds: title → reading levels 0, 1, 2 → lose → win.

Before writing the engine, the usual open-source options were compared — ZzFXM, BeepBox / JummBox, Tone.js, Strudel, MuseScore, LMMS. A hand-written synth won on file size, zero dependencies and the ability to change the arrangement bar by bar. The comparison, mix levels and how to edit the score live in [`MUSIC.md`](MUSIC.md) (Korean).

---

## ✦ Run it locally

```bash
# build: fonts + sprite atlas + lint + single-file bundle  →  dist/index.html
python tools/build.py

# rules, balance, layout and music tests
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
        SEER{{"tools/seer_paint.py"}}
        ORIG["assets/art_src<br/>original key art"]
        ART["assets/art<br/>key art · 16 px icons · sprites.pix"]
        FNT["assets/fonts/galmuri<br/>Galmuri11 Condensed · Bold"]
        JS["src/js/*.js"]
        SH["src/shell.html"]
    end
    BUILD{{"tools/build.py"}}
    CHK["Checks<br/>22-color palette · alpha 0/255<br/>no gradients · glow · rounded corners<br/>no external URLs"]
    OUT[["dist/index.html<br/>one file · ~312 KB"]]
    ORIG --> SEER --> ART
    ART --> BUILD
    FNT --> BUILD
    JS --> BUILD
    SH --> BUILD
    BUILD --> CHK --> OUT
```

| Module | Role |
|---|---|
| `00_core.js` | Palette, seeded RNG, Korean-time dates, today's and yesterday's guest numbers |
| `10_data.js` | 22 Major Arcana + XXII, 23 today's-card notes, guests and their lines, UI strings, ranks, the tutorial's fixed deck and 16 steps, the nine training skills |
| `20_rules.js` | Seeded decks, flip and stop, card effects, scoring (half the wish on a failed night, event multipliers), night events and the blackout spot, candles, skill effects, XP levels and reader titles, today's-card candidates, share text |
| `25_stats.js` | Daily records: streak and best streak, survival count, title counts |
| `30_font.js` | Bitmap font rendering and line wrapping |
| `40_audio.js` | Audio context, master chain, sound on/off, sound effects (event notices and scares included) |
| `42_music.js` | Instruments, scores, bar-ahead scheduler, tension levels, offline render |
| `45_fx.js` | Sprite atlas, 3×5 digits, dither, light pool, ritual circle, particles, the title fortune teller's motions |
| `50_view.js` | Layouts and drawing for every screen (records, pause, today's card and training included), rank badge, tap padding, night-end tally, event notice, lunge and blackout, skill notes, tutorial spotlight and coach box |
| `60_main.js` | Screens, input (pause, tap lock, release-time actions), Yesterday's Guest, picking and saving today's card, training and XP, tutorial step gating, flip and stop timing, event and scare timing, the idle knock, reactions, tally ticks, storage, sharing, tuning panel |

<details>
<summary><b>Repository layout</b></summary>

```text
arcanum22/
├── assets/
│   ├── art/              key art (repainted), breathing layer, motion points, icons, text-grid sprites, sources
│   ├── art_src/          original key art, input to seer_paint.py
│   └── fonts/galmuri/    Galmuri11 Condensed + Bold, OFL license
├── docs/media/           README images, gameplay GIF, soundtrack preview
├── dist/index.html       the game — one file
├── src/
│   ├── shell.html        page shell, CSS frame and transitions
│   └── js/               game modules (concatenated in order)
├── tests/rules.test.js   rules, balance, layout, music, training and motion tests
├── tools/build.py        atlas builder, linter, bundler
├── tools/seer_paint.py   key-art fortune teller repaint and motion points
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
- [x] Art pass 1 — key art title, card emblems, candle light pool, ritual circle, reaction particles
- [x] Sound pass 1 — adaptive jazz-horror soundtrack, tactile buttons, sound toggle
- [x] v0.4 rework — push-your-luck rules, guided tutorial with spotlight, tension effects, all 23 emblems
- [x] v0.5 release prep — tested inside the contest site's iframe sandbox, public build cleanup, page metadata
- [x] v0.6 omen pairs — three omen symbols and "same omen twice" fails the night, so risk grows with every lit omen instead of jumping at the last one (simulated: the share of stop decisions with real risk went from 18% to about 70%); new tutorial steps, rebalanced ranks
- [x] v0.7 sharing and coming back — numbered daily guest in the share text, the night's score added up piece by piece in the banner, a records screen with streaks and title counts, and half the wish kept on a failed night
- [x] v0.8 easier to handle — a pause window with the rules, sound and a quit button; plainer on-screen Korean; larger tap areas checked against WCAG and mobile guidelines on eight screen sizes; a full-screen hint inside the contest site's small frame; release-time copy and links; a short tap lock after screen changes
- [x] v0.9 tension and readability — two night events (crow: omen lit from the start, extra ×3; flicker: ×2 or nothing), three kid-safe scares (lunge, blackout, knock), information text raised to WCAG AA contrast with a test to keep it there, ranks retuned to 70 / 100 / 130 / 175
- [x] v1.0 coming back — Yesterday's Guest replays yesterday's daily deck without touching records, and finishing Today's Guest lets you pick today's card (a one-line, just-for-fun note added to the share text); four-button title menu
- [x] v1.1 reader training — run scores become XP, ten levels, nine skills in three branches and a reader title; the menu's lesson renamed Tutorial; the title fortune teller repainted from pixel-art references with nine idle motions
- [ ] Playtest with five or more first-time players
- [ ] Card miniatures (20×26) to replace the emblems
- [ ] One portrait per guest with a two-frame breathing loop
- [ ] Result-scene illustrations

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
