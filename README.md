# Homeward

**A follow-up agent for hospital nurses. It checks in on heart-failure patients every day after discharge, in their own language, and puts the ones getting worse at the top of the nurse's queue.**

[Open the live demo](https://hospital-followup-aiagent.vercel.app/demo) · [Landing page](https://hospital-followup-aiagent.vercel.app)

Built for Agent Stack 48 (AI Agents & Tools), Track 1 and the Human+Tech healthspan track. All patients are made up.

![The nurse queue on day 3. María García is at the top, marked "Call today", with the reasons, her weight line, her own words translated, and a drafted reply waiting for approval.](docs/images/nurse-queue.png)

## The problem

- 22.9% of Medicare heart-failure hospital stays end in another admission within 30 days ([AHRQ, 2018 data](https://hcup-us.ahrq.gov/reports/statbriefs/sb278-Conditions-Frequent-Readmissions-By-Payer-2018.jsp)).
- About a third of those happen within the first 7 days ([AHRQ, 2014 data](https://hcup-us.ahrq.gov/reports/statbriefs/sb230-7-Day-Versus-30-Day-Readmissions.jsp)).
- Heart failure is one of the conditions Medicare can cut hospital payments for, by up to 3% ([CMS](https://www.cms.gov/medicare/payment/prospective-payment-systems/acute-inpatient-pps/hospital-readmissions-reduction-program-hrrp)).

The warning signs often show up at home first: a kilo or two of fluid, a pillow added at night, a missed water pill. A nurse cannot call everyone every day.

## Try it in two minutes

1. Open the [demo](https://hospital-followup-aiagent.vercel.app/demo) and press **Send day 1 check-ins**.
2. Press **Skip to day 2**, then **Skip to day 3**. María moves to the top: up 1.3 kg since yesterday, breathless lying down, missed water pill. Lito has gone quiet, and that is flagged too.
3. Click her name to open her record, then go back to the **Nurse queue**.
4. Edit her reply if you like, then press **Approve and send**.
5. Press **Play a patient** and write back as John. Try "I have chest pain" to see the emergency path.

The demo runs on Gemini's free plan, which limits requests per minute for all visitors together. When the main model is busy, a backup model answers. If both are busy, wait a few seconds and press **Retry**.

## What the nurse gets

| Screen | What it does |
| --- | --- |
| **Nurse queue** | Every reply sorted by urgency, with the reasons, the weight trend, the patient's own words and an editable draft |
| **Patients** | A record for each patient: diagnosis, medicines, weight, warning signs and messages. Imports heart-failure patients from a FHIR R4 server |
| **Monitoring** | Optional fall detection from a home camera, only with consent. The video is analysed on the device and never uploaded |

Nurses can read and write in 14 languages. The original always stays on screen, and the card warns them if a number changed in translation.

Patients answer by text or voice, in the app or on Telegram. They also have a companion chat that explains their discharge plan and keeps them company.

![The same queue with the patient's phone open beside it in the separate demo panel.](docs/images/play-a-patient.png)

## How one reply travels

```mermaid
flowchart LR
  A[Patient replies<br/>text or voice] --> B[Gemini reads it<br/>weight, symptoms, missed pills]
  B -. medicine question .-> F[(FDA drug label)]
  F -.-> B
  B --> C{Written rules<br/>set the risk}
  C -->|emergency sign| D[Fixed emergency text<br/>sent at once]
  D --> E
  C -->|red, amber, green| E[Nurse queue<br/>with a drafted reply]
  E -->|approve or edit| G[Patient gets the reply]
```

The agent reads the message, looks up the FDA label when the patient asks about a medicine, and drafts a reply. It does not choose the risk level and cannot send its own draft.

## Where the AI is not allowed to decide

- **Risk comes from code, not the model.** [`lib/rules.ts`](lib/rules.ts) marks a patient red for a gain of 1 kg in a day or 2 kg since discharge, for any emergency sign, or for two smaller signs together.
- **A nurse approves every care reply.** Patients get a fixed "we have your message" receipt while they wait.
- **Emergencies get fixed text at once.** Chest pain, breathlessness at rest or fainting triggers a pre-written message, never generated words.
- **Silence counts.** One missed day is amber and two in a row is red.
- **Crisis words reach a person.** Mentions of self-harm in the companion chat show the 988 crisis line and alert the nurse.
- **The companion chat is the one exception to approval.** It replies directly, and is instructed to stay within the discharge plan and pass medical questions to the nurse.

## What it runs on

| Part | Used for |
| --- | --- |
| Gemini `gemini-3.5-flash-lite` through AI SDK 7, with `gemini-3.1-flash-lite` as backup | Reading replies, drafting, translation |
| Gemini `gemini-transcribe-1`, with `gemini-3.5-transcribe` as backup | Voice to text |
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

`npm test` runs the 81 tests. They cover the risk rules, emergency and crisis handling, fall detection, the backup model, translation checks, queue order, FDA and FHIR parsing, and Telegram linking. They need no API key.

## Limits

- This is a prototype. It has not been tested with real patients or reviewed by clinicians, and it is not a medical device.
- The rules only see what Gemini pulls out of a message. If it misses a symptom, the rules cannot flag it, so the patient's own words are always on the card.
- It has no login and no stored records. A hospital would need both, plus a privacy review, before real use.
- Telegram works only while the demo page is open, and for one patient at a time.
- Fall detection was tuned on simulated movement and tested with a drawn figure on a fake webcam, not on recorded real falls. It watches one person, and works best with the camera 2 to 3 metres away.
