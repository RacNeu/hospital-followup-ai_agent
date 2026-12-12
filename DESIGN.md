---
name: Homeward
description: The night-shift follow-up board for the first week home after heart failure, drawn in marker on black glass.
colors:
  glass: "#0b0d0e"
  panel: "#15191b"
  panel-2: "#1d2225"
  tape: "#2c3336"
  chalk: "#e9ece8"
  chalk-dim: "#a3aca8"
  ghost: "#59625f"
  mred: "#ff5a4e"
  mamber: "#ffb547"
  mgreen: "#7fd6a4"
  paper: "#ffffff"
  linen: "#eef2f1"
  ink: "#1d2a33"
  muted: "#5b6b75"
  line: "#d5dedc"
  care: "#1f5f8b"
  red: "#c2362b"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "clamp(2.2rem, 4.6vw, 4.1rem)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "clamp(1.6rem, 2.6vw, 2.2rem)"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
  body-lede:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
    fontFeature: "\"tnum\" 1"
  note:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.375
  marker:
    fontFamily: "Kalam, cursive"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1
  marker-stat:
    fontFamily: "Kalam, cursive"
    fontSize: "1.35em"
    fontWeight: 700
  code:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
  phone-body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.375
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  board: "10px"
  bubble: "16px"
  phone: "2.5rem"
  full: "9999px"
spacing:
  gutter: "20px"
  gutter-md: "32px"
  cell: "12px"
  row: "20px"
  section: "112px"
  section-md: "160px"
  frame: "1360px"
components:
  button-primary:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.glass}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
  button-primary-hover:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.glass}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.chalk}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.panel-2}"
  button-on-track:
    backgroundColor: "transparent"
    textColor: "{colors.mgreen}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
  button-call-today:
    backgroundColor: "transparent"
    textColor: "{colors.mred}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
  day-rail-button:
    backgroundColor: "transparent"
    textColor: "{colors.chalk-dim}"
    typography: "{typography.marker}"
    height: "48px"
  day-rail-button-active:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.glass}"
  board-cell-today:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.chalk}"
    padding: "{spacing.cell}"
  queue-card:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.chalk}"
    rounded: "{rounded.lg}"
    padding: "16px"
  reason-chip:
    backgroundColor: "transparent"
    rounded: "{rounded.md}"
    padding: "2px 8px"
  reply-field:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.chalk}"
    rounded: "{rounded.md}"
    padding: "10px"
  phone:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.phone}"
    width: "360px"
  bubble-patient:
    backgroundColor: "{colors.care}"
    textColor: "{colors.paper}"
    rounded: "{rounded.bubble}"
    padding: "10px 16px"
  bubble-care-team:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.ink}"
    rounded: "{rounded.bubble}"
    padding: "10px 16px"
  bubble-urgent:
    backgroundColor: "{colors.red}"
    textColor: "{colors.paper}"
    rounded: "{rounded.bubble}"
    padding: "10px 16px"
---

# Design System: Homeward

## Overview

### Concept Card

- **Idea:** catch the patient slipping on day 3, not in the ER on day 6.
- **Metaphor:** the night-shift nurses' station assignment board on black glass.
- **Signature:** María's day-3 weight circled in red marker.
- **Emotion:** calm control, one thing needs you.
- **Motion verb:** drawn like marker.
- **Screenshot:** the first viewport board (`public/og.png`).

**Creative North Star: "The Night-Shift Board"**

Homeward is the assignment board a follow-up nurse reads first, translated to black tempered glass. Every patient is a ruled row, every day after discharge is a column, and the one slipping is already circled. The ground is near-black glass (glass) with slightly lifted panels for the current day and the queue. Lab-tape hairlines (tape) do all the ruling. Everything written on the board is chalk-white liquid marker: weights and day numerals in a handwritten face, everything else in a precise low-vision face.

The board is calm by construction. It sits still at rest, nothing loops on the landing page, and colour is withheld until a patient needs a nurse today. That restraint is what makes the one red circle land: on first paint the whole board is already there, and the only thing that moves is María's day-3 weight getting circled in red marker.

The patient's side is the deliberate opposite. Inside the board world, the patient phone is a light paper scope: white, large type, plain words, a calm care blue for the patient's own voice. It reads as a different object set on the glass, not as a themed panel of the dashboard.

**Key Characteristics:**
- Black glass ground, tape-hairline ruling, chalk marker; flat, no cards floating on shadows.
- Colour is spent only on what needs a nurse now: red marker for call today, amber marker for watch or silence.
- Every state carries a drawn shape as well as a colour: tick, triangle, circle.
- Handwritten Kalam only for numbers and marks; Atkinson Hyperlegible for every sentence.
- Motion is drawn, never slid: marker strokes draw on, the redrawn day inks in, grid columns snap.
- At rest by decision: no idle motion on a clinical board.
- One frame on reading pages: 1360px wide (the /demo workstation is 1800px), 20px gutters, 32px from md up.

## Colors

A black-glass board with chalk marks and two marker colours that only appear when a nurse is needed, plus a separate light paper palette that exists only inside the patient phone.

### Primary
- **Marker Red** (mred): call today. The circle around a slipping weight, the red state mark, the "Call today" label and "Book a call today" outline on a red card, the red-card border (at 70%), the error banner (60% border, 10% fill), the possible-fall status, the "call us" limit line and over-limit point on the weight trend.
- **Marker Amber** (mamber): watch, or silence. The amber triangle, the dashed box around a no-reply cell and its "?" weight, the "person on the floor" waiting status, and the "Watch" label.

### Secondary
- **Settled Green** (mgreen): on track. Spent only in the demo's nurse queue: the queue's state marks (tally, patient tabs, on-track rows, sent list), the "On track" label, and the outlined "Send all on-track replies" button. On the landing board a settled day is a chalk tick, not green.

### Neutral
- **Black Glass** (glass): page ground, reply-field fill, camera well. `color-scheme: dark`.
- **Lifted Panel** (panel): the current day's column on the board, queue cards and rows, the fall-watch panel. (The direction contract named #1a1e20; the build shipped this darker value.)
- **Panel Hover** (panel-2): hover fill for secondary controls and past rail days; also the phone bezel.
- **Lab Tape** (tape): every hairline, border and divider; underline colour on links at rest; scrollbar thumb.
- **Chalk** (chalk): primary text and marker strokes, focus ring, primary button fill, active rail day, weight-trend line.
- **Dim Chalk** (chalk-dim): secondary text, past days on the board, legends, source lists, nav at rest.
- **Ghost** (ghost): days the demo has not reached yet, the agent log's prompt marks. Erased-marker residue, never readable copy.

### Paper (patient phone only, inside `.paper`)
- **Paper White** (paper): phone screen. Also the hover fill of the chalk primary button.
- **Linen** (linen): care-team and companion bubbles, the conversation switch track.
- **Ink** (ink): phone text.
- **Muted Slate** (muted): bubble captions, empty and busy states on the phone.
- **Paper Line** (line): phone dividers and input stroke.
- **Care Blue** (care): the patient's own bubbles, the Send button, the phone's focus ring.
- **Urgent Red** (red): the fixed-text urgent bubble, the recording dot and stop button, voice errors.

### Named Rules
**The Needs-a-Nurse Rule.** Colour is spent only on what needs a nurse now. Marker red means call today; marker amber means watch or silence. Statistics, headings, numerals, rules lists and decoration stay chalk. If nothing on a screen needs a nurse, the screen is black and chalk.

**The Green Stays in the Queue Rule.** Settled green appears only on queue state marks and the on-track button in the nurse queue. It never decorates, never fills, and never appears on the landing board.

**The Two Lights Rule.** The nurse's board is dark glass; the patient's phone is light paper. Marker colours never enter the phone, and paper colours never leave it.

## Typography

**Body Font:** Atkinson Hyperlegible Next (with system-ui), chosen for low-vision readers: older patients and tired night-shift eyes alike.
**Marker Font:** Kalam (with cursive), the liquid-chalk hand.
**Code Font:** Atkinson Hyperlegible Mono (with ui-monospace), for bed codes, source numbers and board legends.

**Character:** a precise, legible sans does all the talking; a handwritten marker does all the counting. Numerals are tabular everywhere (`font-variant-numeric: tabular-nums` on body).

### Hierarchy
- **Display** (800, clamp 2.2rem to 4.1rem, 1.02, -0.03em, balanced): the landing headline on the board's header strip. The closing call uses the same voice one step down (800, clamp 1.9rem to 3.2rem, 1.05).
- **Headline** (700, clamp 1.6rem to 2.2rem, 1.25, -0.02em): section heads. The demo's day heading is 700 at 2.25rem, 3rem from sm, tight tracking.
- **Title** (700, 1.125rem, 1.25): patient names on the board and queue, step and rule titles.
- **Body lede** (400, 1.125rem, 1.625, chalk-dim): paragraphs on the landing, held to 36 to 44rem.
- **Body** (400, 15px, 1.625): step bodies, rule explanations, agent log lines, nav.
- **Note** (400, 13px, 1.375): reasons written beside a weight in a board cell.
- **Marker** (Kalam 400, 28px, 1): handwritten weights in board cells. Day numerals on the rail at 24px; step numerals at 30px; trend weight at 20px.
- **Marker stat** (Kalam 700, 1.35em of surrounding text, chalk): sourced figures inside a sentence ("22.9%", "a third").
- **Code** (Atkinson Hyperlegible Mono 400, 0.875rem): bed codes (HF-12), source numbers, the board's legend cells ("Day after discharge", "Agent log, day 3").
- **Phone body** (400, 17px, 1.375): every bubble on the patient phone; captions 12px bold.

### Named Rules
**The Marker Is for Marks Rule.** Kalam writes numbers and marks only: weights, day numerals, step numerals, sourced figures, the "?" of a missing reply. It never sets a sentence, a label or a button.

**The Codes in Mono Rule.** Anything a nurse would read off a wristband or a chart code (bed codes, source indices, board legends) is set in the mono; everything else is the sans.

## Layout

**One frame on reading pages, a wider one for the workstation.** The landing and 404 sit in a 1360px max-width column with 20px side gutters, 32px from md (768px) up. On the landing's first section the board bleeds to the frame edge on phones (the header strip keeps its 20px gutter) and gets its 32px frame from md.

**The board grid.** A 13rem legend column plus a seven-day track. Days up to the chosen day get 1.5fr each and later days 0.55fr, so the week compresses toward today; when the chosen day changes, the columns snap to the new split with no transition. Rows are separated by tape hairlines; the current day's column is the lifted panel. On phones the legend stacks above each row and only yesterday and today are shown, two columns wide, with the rail as seven equal buttons.

**Landing rhythm.** The first viewport is the board: headline and lede top-left, the demo plate top-right on the same baseline, board directly below. Sections below are spaced 112px apart, 160px from md, and use asymmetric splits (7:4, 4:7, 5:6) rather than centred columns. Lists are ruled with tape: steps as a five-up ruled row, rules as a ruled table.

**Demo layout.** The page is the nurse's app first. An 1800px max-width workstation with a sticky header: logo, three views (Nurse queue, Patients, Monitoring) and the "Translate to" picker. The queue and the camera stay mounted, so drafts are kept and the camera keeps watching while the nurse works elsewhere. The queue takes the full width; cards split in two from 48rem of their own width: what was said on the left, what to send on the right. Patients is a 340px list, most urgent first, beside the chosen patient's record (facts, weight, warning signs, medicines, messages newest first). Monitoring gives the camera the full height left on screen beside a 300px column, with a full-screen button; its status bar is red for a fall and amber when the camera is lost.

**Demo tools stay outside the hospital app.** Anything that exists only for the demo (skip a day, reset, play a patient) sits in a bar fixed to the bottom, marked by a dashed ghost rule and the words "Demo tools". The patient phone lives in a 420px panel behind the same dashed rule, opened from that bar; the nurse's screen narrows beside it from 1280px, and below that the panel covers it. The dashed rule is used for nothing else.

### Named Rules
**The One Frame Rule.** The landing and 404 use the 1360px frame with 20px / 32px gutters; only /demo uses 1800px, because it is a work screen. Nothing else breaks out except the board's mobile bleed.

## Elevation & Depth

The board is flat glass. Depth comes from tone (glass to panel to panel-2) and tape hairlines, not shadows. Two soft shadows exist, each on an object that is not part of the board.

### Shadow Vocabulary
- **Plate lift** (`box-shadow: 0 10px 24px -12px rgba(233,236,232,0.45)`): the "Open the live demo" plate only, a faint chalk glow under a physical magnet plate on the glass.
- **Phone drop** (`box-shadow: 0 30px 60px -30px rgba(0,0,0,0.9)`): the patient phone, a real object set down on the board.
- **Switch thumb** (`box-shadow: 0 1px 2px rgba(29,42,51,0.12)`): the selected segment of the phone's conversation switch, inside the paper scope.

### Named Rules
**The Flat Glass Rule.** Board surfaces never carry a shadow. Lift is a tone step (panel) plus a tape hairline. Only objects placed on the glass (the plate, the phone) cast one.

## Shapes

Hairline-ruled and gently cornered. The board itself has a 10px corner from md and square edges on phones; controls and chips use 6px; cards, queue lists and the empty state use 8px. The phone is the one soft silhouette: a 2.5rem corner, a 10px panel-2 bezel (2.4rem and 9px on the landing sample), 16px bubbles with the corner nearest the speaker cut to 2px. Pills appear only for patient tabs, the phone switch, its input and its buttons.

Drawn marks are open strokes with round caps and joins (2.4 stroke on a 20-unit box): a tick for on track, a triangle for watch, a circle for call today. The hand-drawn circle around a weight is a single overshooting stroke (3px, non-scaling) that does not close neatly. The missing-reply box is a 4px-cornered dashed rectangle in amber (6/6 dash).

### Named Rules
**The Shape-Doubles-Colour Rule.** Every state carries a shape as well as a colour: tick (on track), triangle (watch), circle (call today). A state is never shown by colour alone, and the mark appears wherever the state does: board cells, queue cards, tally, patient tabs, sent list.

## Components

### Buttons
Chalk plates on glass, firm and plain.
- **Shape:** 6px corners (8px inside the queue).
- **Primary:** chalk fill, glass text, bold, 12px by 20px (17px text on the demo plate). Hover goes to paper white; press scales to 0.97 over 100 to 150ms; disabled drops to 40% opacity.
- **Demo plate:** the primary with the plate-lift shadow and a drawn arrow that nudges 4px right on hover.
- **Secondary:** transparent with a tape border, chalk text; hover fills panel-2.
- **State outlines:** "Send all on-track replies" is outlined and lettered in mgreen; "Book a call today" on a red card is outlined and lettered in mred; both fill their own colour at 10% on hover. On non-red cards the call button is a plain secondary.
- **Text links:** chalk-dim or chalk with a tape underline offset 4px; hover turns the underline chalk.

### Day Rail
The control that drives the board. Seven Kalam numerals (24px) in 48px-tall cells divided by tape. Past and current-week days are chalk-dim and fill panel-2 on hover; the chosen day is a solid chalk block with glass numerals; days the demo has not reached are ghost and disabled. `aria-pressed` carries the choice.

### Board Cell
A ruled cell at least 128px tall with 12px padding. Today's column sits on the lifted panel. Inside: the state mark and the Kalam weight on one line, then 13px reasons below. Today's red cell drops the small mark and instead circles the weight in red marker; today's amber cells write their reasons in chalk; past days are chalk-dim at 70% opacity. A missing reply shows "?" with a dashed amber box around the cell.

### Agent Log
Printed lines under the board, in the body face at 15px chalk-dim, each led by a ghost prompt mark, with a mono legend cell. Lines ink in, staggered 140ms, when a new day is chosen; `aria-live="polite"`.

### Queue Card
Panel fill, 8px corner, tape border (red cards: mred at 70%). A title line with the state mark, name and dim metadata; the state label right-aligned in its colour; the nurse summary held to 70ch; reason chips; the weight trend; the editable reply.

### Reason Chips
6px-cornered outline tags lettered and bordered in the card's state colour (`border: currentColor`), 14px with tabular numbers. Not filled.

### Inputs / Fields
- **Reply field:** glass fill, tape border, 6px corner, 16px chalk text, amber caret, grows with content; focus moves the border to chalk-dim and shows the chalk focus ring.
- **Focus (global):** 3px solid chalk outline, 3px offset. Inside `.paper` the ring is care blue.

### Weight Trend
A 168 by 44 sparkline: a chalk polyline with chalk points, a dashed mred limit line at discharge weight plus 2 kg, and the last point turned red only when it crosses that line. The caption gives the Kalam weight and the change since discharge in dim text.

### Patient Phone (signature, paper scope)
A white 360px device with a panel-2 bezel and the phone drop shadow, scoped `.paper` so focus rings and colours switch to the paper palette. A pill switch between Care team and Companion; linen bubbles for the care team and companion with 12px bold captions; care-blue bubbles for the patient; a solid urgent-red bubble for fixed emergency text; a pill input with a round microphone button and a care-blue Send pill.

### Navigation
A plain header row inside the frame: the wordmark with a drawn heartbeat line on the left (it stretches 1.25x horizontally on hover), section links in 15px chalk-dim that underline on hover, and "Live demo" in bold chalk with a tape underline. A skip link appears as a chalk chip on focus.

### Motion
**Grammar: drawn like marker on glass, nothing slides.**
- **Mark draw** (`.mark`): SVG strokes with `pathLength=1` draw on via `stroke-dashoffset` 1 to 0 over 900ms on `cubic-bezier(0.16, 1, 0.3, 1)`; María's circle takes 1100ms and starts after 500ms on first paint.
- **Ink** (`.ink`): on a redrawn day, weights, reasons and log lines fade in from 0 opacity and 4px blur over 600ms on the same curve, staggered (weight 120ms, reasons from 260ms in 90ms steps, log from 300ms in 140ms steps).
- **First paint:** CSS-only, so the first paint is already the full board; the only thing that draws is María's red circle. Clicking a day redraws only that day's column.
- **Snap:** grid columns and state changes do not tween.
- **State feedback:** colour transitions at 150ms, press scale 0.97 over 100ms, the plate arrow's 4px hover nudge, the wordmark stretch.
- **Loading:** in the demo queue, the "reading the reply" line runs a slow 2.4s text shimmer while the agent works; it exists only while a reply is being read.
- **Reduced motion:** `prefers-reduced-motion: reduce` turns off the mark draw and the ink fade (marks render fully drawn) and replaces the shimmer with static muted text.

### Named Rules
**The Marker-on-Glass Rule.** Things are drawn or inked onto the board; nothing slides, flies or scales in. Columns snap.

**The At-Rest Rule.** The board is still at rest. No idle, looping or ambient motion on the landing page: this is a clinical board, and the one moving thing is María's red circle.

## Do's and Don'ts

### Do:
- **Do** spend mred only on call today and mamber only on watch or silence; leave statistics, numerals and decoration in chalk.
- **Do** pair every state colour with its drawn mark: tick, triangle, circle (StateMark).
- **Do** keep mgreen to queue state marks, the on-track label and the on-track button.
- **Do** rule structure with tape hairlines and lift the current item with the panel tone, not a shadow.
- **Do** write numbers and marks in Kalam and every sentence in Atkinson Hyperlegible Next; put codes in the mono.
- **Do** set every reading page in the 1360px frame, and /demo in 1800px, with 20px / 32px gutters.
- **Do** animate only by drawing strokes (`.mark`) and inking in the redrawn day (`.ink`), on `cubic-bezier(0.16, 1, 0.3, 1)`, and turn both off under reduced motion.
- **Do** keep the patient phone inside a `.paper` scope: white, 17px type, care blue, its own focus ring.

### Don't:
- **Don't** use colour for emphasis, branding of sections, charts of statistics or decoration on the board.
- **Don't** show a triage state by colour alone.
- **Don't** add idle, looping or ambient motion to the landing page; the board is at rest by decision.
- **Don't** slide, fly in or tween content, panels or grid columns; columns snap.
- **Don't** set sentences, labels or buttons in Kalam.
- **Don't** put shadows on board surfaces, cells or cards.
- **Don't** bring marker red, amber or green into the patient phone, or paper colours onto the board.
