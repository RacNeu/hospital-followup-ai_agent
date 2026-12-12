# Homeward design

Homeward has one brand and two voices. The nurse app is a clinical work tool. The patient app is calm, big and kind. Pip, a small round friend with a leaf and a house on the belly, ties them together.

## Colour

Tokens live in `app/globals.css`.

| Token | Value | Used for |
| --- | --- | --- |
| navy | `#17384A` | Text, nurse sidebar, focus ring |
| teal | `#367F83` | Main buttons, progress, selected items |
| deep | `#2B6B6F` | Teal text on light surfaces (passes AA) |
| mint | `#8CCFC0` | Pip's world, the closing button on the landing page |
| soft | `#E7F1EF` | Quiet fills, chips |
| bg | `#F4F7F8` | Page ground |
| line, dim | `#D5E3E1`, `#4C6572` | Hairlines, secondary text |
| alert | `#D95757` | Shapes only, never text |
| alert-ink, alert-bg | `#B23434`, `#FCEBEA` | Urgent text and fills |
| amber-ink, amber-bg | `#7E5310`, `#FBF0DA` | Needs review |

Red means a person needs a call or help now. It is not used for anything else. A state always has words and a shape as well as a colour. Chart colours (`#C64545`, `#C4841A`, `#1F9A8F`) were checked for colour-blind readers.

## Type

Figtree throughout. Nurse app 15 to 16 px, with tabular numbers. Patient app 19 px body, 30 to 40 px headings, 21 px on main buttons. Sentence case everywhere, no capital-letter labels.

## Nurse app (`/nurse`)

- Navy sidebar with five places: Dashboard, Patients, Monitoring, Follow-ups, Reports. Below 1024 px it becomes a bottom bar.
- The dashboard answers one question: who do I call first? The queue is one row per patient, with the reasons in words.
- A case opens in a side sheet, so the queue stays where it was.
- Demo tools sit in their own box and say so.
- Pip wears glasses here, reads the shift summary, and appears nowhere else in the nurse app.

## Patient app (`/patient`)

- One column, at most 560 px, on white fading to pale mint. One question per screen in the check-in.
- Main buttons are at least 64 px high and the width of the column. Every other target is at least 44 px.
- Five tabs: Home, Progress, Pip, Messages, My plan. All fixed text is in English, Spanish and Tagalog.
- Progress is a plant that gets a leaf for each check-in. Missed days are never shown or mentioned.

## Pip

Moves: idle, wave, walk, run, listen, think, talk, comfort, celebrate (`lib/pip/moves.ts`).

- Pip listens while the patient speaks or types, thinks while waiting, runs in after a check-in, comforts when something needs the nurse, and celebrates only when nothing does.
- Pip thanks people for checking in. Pip never says a symptom, a weight or their health is fine.
- Pip never mentions a missed day with blame.
- **Pip is never on an emergency, fall or crisis screen,** and those texts are never read in Pip's voice.
- Everything Pip says is also written. Voice and movement each have a switch, and movement is off when the device asks for reduced motion.

## Motion

Motion shows what changed: a row moving to its new place in the queue, Pip running in, a sheet opening. 150 to 420 ms, ease out, transform and opacity only.
