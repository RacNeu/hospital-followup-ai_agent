# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Heart-failure follow-up nurses** at a hospital's care-transitions team. They work a queue of recently discharged patients on a desktop at a nursing station, between other duties, and must spot who is getting worse before it becomes a readmission.
- **Patients at home** in the first days after a heart-failure stay, mostly older adults (60s to 70s), often not native English speakers (seed patients speak Spanish, English, Tagalog). They answer one daily check-in on a phone, by text or voice.
- **Evaluators of the product**, weighted equally: Agent Stack 48 hackathon judges (Track 1 specialized agents, Human+Tech healthspan track) and hospital care-transition / nursing leaders who would buy it.

## Product Purpose

Homeward is an AI follow-up agent for the first week after a heart-failure discharge. It sends each patient a daily check-in in their own language, reads the reply (typed or spoken), extracts weight and symptoms, looks up medicine questions in the official FDA label, and drafts a reply. Deterministic rules, not the model, decide the risk level. A nurse sees one triaged queue and approves every care reply before it reaches a patient. Success: a nurse catches the patient who is quietly getting worse (weight creeping up, short of breath lying down, missed water pill, or simply gone silent) on day 3 instead of in the emergency room on day 6.

## Positioning

The agent never decides alone. Risk comes from published heart-failure warning rules (1 kg in a day, 2 kg since discharge, red-flag symptoms), every AI-drafted care reply waits for nurse approval, and emergencies get fixed, pre-written text instead of generated text. Silence is treated as a signal. It speaks the patient's language and cites the FDA label for medicine questions.

## Operating Context

- The app is for hospital nurses: a nurse queue, a patient list with records (diagnosis, medicines, weight, messages) and fall monitoring. It runs in the browser with scripted demo patients over 4 days.
- Demo-only controls (skip a day, reset, play a patient on a phone mock or Telegram) sit in a separate "Demo tools" bar, marked as not part of the hospital app.
- Every patient message gets an instant fixed receipt in their language, saying a nurse will reply.
- Nurse queue groups: Needs you / On track / Sent today; cards carry a triage colour strip (red, amber, green), reason tags, a weight trend line, FDA source links, and an editable draft reply.
- Patient phone has two conversations: Care team (check-ins) and Companion (AI friend for plan explanations and emotional support, with crisis detection that shows the 988 line and alerts the nurse).
- Optional at-home camera fall detection runs on-device (MediaPipe Pose) with explicit consent. It alerts on a fast drop in any direction when the person does not get up within 3 seconds, also when they fall out of the picture.
- One patient at a time can be played from a real phone over Telegram: a one-time QR code links one private chat to the open demo page. Care replies still wait for the nurse; no chat is stored on the server.
- Nurses read and write in any of 14 languages: the original stays on screen, a changed number is flagged, and fixed safety messages use their approved versions.
- Patients can be imported from a FHIR R4 server (public SMART Health IT sandbox, synthetic records).

## Capabilities and Constraints

- Next.js 16 App Router, React 19, Tailwind 4, AI SDK 7 with Gemini (flash-lite), openFDA, FHIR R4. Deploy target Vercel.
- Synthetic patient data only; no real PHI.
- Risk level is rule-based; the LLM only extracts and drafts.
- No AI-written care reply (check-ins, medical questions) reaches a patient without nurse approval; emergency, fall and crisis texts are fixed templates. The companion chat replies directly, limited by its instructions to the discharge plan and company.
- Out of scope: real SMS, real EHR write-back, diagnosis, dose changes.
- Hackathon deadline: Dec 13 2026, 16:00 CET.

## Brand Commitments

- Name: Homeward.
- User asked for a "cool black pro vibe" for the judge-facing and nurse-facing surfaces; the patient phone stays light, large type, high contrast.

## Evidence on Hand

- The working demo itself (routes /demo once split; APIs /api/checkin, /api/transcribe, /api/companion, /api/fhir).
- Public statistics, cite with links:
  - AHRQ HCUP Statistical Brief #278 (2018): Medicare heart-failure 30-day readmission rate 22.9% (775,900 index stays, 178,000 readmissions). https://hcup-us.ahrq.gov/reports/statbriefs/sb278-Conditions-Frequent-Readmissions-By-Payer-2018.jsp
  - AHRQ HCUP Statistical Brief #230 (2014): congestive heart failure, Medicare, 7.4 readmissions per 100 stays within 7 days vs 23.3 within 30 days. https://hcup-us.ahrq.gov/reports/statbriefs/sb230-7-Day-Versus-30-Day-Readmissions.jsp
  - CMS Hospital Readmissions Reduction Program: heart failure is a measured condition; payment reduction capped at 3%. https://www.cms.gov/medicare/payment/prospective-payment-systems/acute-inpatient-pps/hospital-readmissions-reduction-program-hrrp
- Absent, must not be invented: pilots, customers, hospital partners, outcome metrics, testimonials, clinical validation, pricing.

## Product Principles

1. The nurse decides; the agent prepares.
2. Rules over model for anything that sets risk; fixed text for anything urgent.
3. Meet patients in their language and on their terms, including silence and voice.
4. Show the source: FDA label links, reason tags, the weight line.
5. Calm under pressure: the most urgent thing is the most visible thing, nothing else shouts.

## Accessibility & Inclusion

Older patients: large type (17px+ in the phone), high contrast, plain language, voice input. Nurse surfaces: WCAG AA contrast, keyboard operable, reduced motion respected.
