# Homeward

**A follow-up agent for hospital nurses. It checks in on heart-failure patients every day after discharge, in their own language, and puts the ones getting worse at the top of the nurse's queue.**

[See both apps side by side](https://hospital-followup-aiagent.vercel.app/demo) · [Start page](https://hospital-followup-aiagent.vercel.app)

Built for Agent Stack 48 (AI Agents & Tools), Track 1 and the Human+Tech healthspan track. All patients are made up.

![Both apps side by side. On the left, María’s phone thanks her for checking in, with Pip. On the right, the nurse dashboard has María at the top of the queue, marked Urgent, with the reasons.](docs/images/both-apps.png)

## The problem

- 22.9% of Medicare heart-failure hospital stays end in another admission within 30 days ([AHRQ, 2018 data](https://hcup-us.ahrq.gov/reports/statbriefs/sb278-Conditions-Frequent-Readmissions-By-Payer-2018.jsp)).
- About a third of those happen within the first 7 days ([AHRQ, 2014 data](https://hcup-us.ahrq.gov/reports/statbriefs/sb230-7-Day-Versus-30-Day-Readmissions.jsp)).
- Heart failure is one of the conditions Medicare can cut hospital payments for, by up to 3% ([CMS](https://www.cms.gov/medicare/payment/prospective-payment-systems/acute-inpatient-pps/hospital-readmissions-reduction-program-hrrp)).

The warning signs often show up at home first: a kilo or two of fluid, a pillow added at night, a missed water pill. A nurse cannot call everyone every day.

## Try it in two minutes

Open the [side by side demo](https://hospital-followup-aiagent.vercel.app/demo). The patient's phone is on the left, the nurse's screen on the right.

1. **María checks in.** On the phone, press **Start check-in**. Enter 70 kg, then tick short of breath lying down and more swollen ankles.
2. **Ana books a call.** María is now at the top of the queue, with the reasons. Press **Book a call** and pick a time.
3. **María hears from Pip.** The phone shows when Ana will call. Press **Record the call** and María leaves the queue.
4. **The next day.** Press **Skip to tomorrow** and check in again with 69.2 kg and no symptoms.

Then open **Pip** on the phone and say hello, or write "my chest hurts" to see the emergency path.

The demo runs on Gemini's free plan, which limits requests per minute for all visitors together. When the main model is busy, a backup model answers. Check-ins, the risk level and emergency texts do not wait for either.

## Two apps, one record

**For nurses** (`/nurse`)

| Screen | What it does |
| --- | --- |
| **Dashboard** | One row per patient, most urgent first, with the reasons, the weight line, an editable draft reply and call booking |
| **Patients** | A record for each patient: vitals, check-ins, medicines, care plan, notes and messages. Imports heart-failure patients from a FHIR R4 server |
| **Monitoring** | Optional fall detection from a home camera, only with consent. The video is analysed on the device and never uploaded |
| **Follow-ups** | Calls, clinic visits and tasks on a week or month calendar |
| **Reports** | Check-ins, risk levels and call outcomes |

Nurses can read messages in 14 languages and write in their own: the app puts their words into the patient's language before they press send. The original always stays on screen, and the app warns them if a number changed in translation.

**For patients** (`/patient`)

A one-minute check-in with large buttons, by tapping, typing or speaking, in English, Spanish or Tagalog. Today's medicines, messages with the nurse, the discharge plan, and Pip.

![Four patient screens: the home page with Pip, the symptoms step, the progress plant and a chat with Pip.](docs/images/patient-app.png)

**Pip** is a small friend who talks, listens and keeps people company. Pip is an AI and says so. Pip passes weights, symptoms and medicine questions to the nurse, never says a symptom is fine, and never makes anyone feel bad about a missed day. Patients can also answer on Telegram.

## How one reply travels

```mermaid
flowchart LR
  A[Patient checks in<br/>taps, types or speaks] --> B[Gemini reads their own words<br/>and drafts a reply]
  A --> C
  B -. medicine question .-> F[(FDA drug label)]
  F -.-> B
  B --> C{Written rules<br/>set the risk}
  C -->|emergency sign| D[Fixed emergency text<br/>sent at once]
  D --> E
  C -->|red, amber, green| E[Nurse queue<br/>with a drafted reply]
  E -->|approve or edit| G[Patient gets the reply]
```

Ticked answers go straight to the rules. The agent reads anything written or spoken, looks up the FDA label when the patient asks about a medicine, and drafts a reply. It does not choose the risk level and cannot send its own draft.

## Where the AI is not allowed to decide

- **Risk comes from code, not the model.** [`lib/rules.ts`](lib/rules.ts) marks a patient red for a gain of 1 kg in a day or 2 kg since discharge, for any emergency sign, or for two smaller signs together.
- **A nurse approves every care reply.** Patients get a fixed "we have your message" receipt while they wait.
- **Emergencies get fixed text at once.** Chest pain, breathlessness at rest or fainting triggers a pre-written message, never generated words.
- **Silence counts.** One missed day is amber and two in a row is red.
- **Emergency words are caught by code.** "My chest hurts", told to Pip, opens the emergency screen without waiting for the AI.
- **Crisis words reach a person.** Mentions of self-harm in the chat with Pip show the 988 crisis line and alert the nurse.
- **Pip is the one exception to approval.** Pip replies directly, and is instructed to stay within the discharge plan and pass medical questions to the nurse.

## What it runs on

| Part | Used for |
| --- | --- |
| Gemini `gemini-3.5-flash-lite` through AI SDK 7, with `gemini-3.1-flash-lite` as backup | Reading replies, drafting, translation |
| Gemini `gemini-transcribe-1`, with `gemini-3.5-transcribe` as backup | Voice to text |
| Gemini real-time voice (`gemini-3.8-live`, with `gemini-3.1-flash-live-preview` as backup) | Pip's voice. Fixed lines are recorded once and stored, so they play at once |
| openFDA drug labels | Medicine questions, with the source linked on the card |
| FHIR R4, SMART Health IT sandbox | Importing made-up heart-failure patients |
| MediaPipe Pose | Fall detection in the browser |
| Telegram Bot API | Answering as a patient from a real phone |
| Next.js 16, React 19, Tailwind 4 | The app, on Vercel |

There is no database. The demo's state stays in your browser, and messages go to Gemini to be read, drafted and translated.

## Run it yourself

You need Node 22 or newer and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/RacNeu/hospital-followup-ai_agent.git
cd hospital-followup-ai_agent
npm install
```

Create a file named `.env.local`:

```bash
GOOGLE_GENERATIVE_AI_API_KEY=your-key
# Optional: lets you play a patient from Telegram. Get one from @BotFather.
TELEGRAM_BOT_TOKEN=your-bot-token
```

Then start it and open http://localhost:3000:

```bash
npm run dev
```

`npm test` runs the 125 tests. They cover the risk rules, emergency and crisis handling, the shared record and queue, fall detection, the backup model, translation checks, FDA and FHIR parsing, and Telegram linking. They need no API key.

## Limits

- This is a prototype. It has not been tested with real patients or reviewed by clinicians, and it is not a medical device.
- For written and spoken replies, the rules see only what the emergency word check and Gemini pull out. If both miss a symptom, the rules cannot flag it, so the patient's own words are always on the card.
- It has no login and no stored records. A hospital would need both, plus a privacy review, before real use.
- Both apps share one record through the browser, so they must be open in the same browser. Linking a separate phone needs a server.
- The Spanish and Tagalog texts have not been checked by native speakers.
- Telegram works only while the nurse app is open, and for one patient at a time.
- Fall detection was tuned on simulated movement and tested with a drawn figure on a fake webcam, not on recorded real falls. It watches one person, and works best with the camera 2 to 3 metres away.
