# Discharge follow-up agent — design (approved 2026-12-12)

Hackathon: Agent Stack 48. Main competition as Track 1 (specialized agent), special track Human+Tech (healthspan).
Deadline: Dec 13, 16:00 CET (earlier of the two times on the page).

## Intent
Hospitals lose patients in the days after discharge: roughly 1 in 5 Medicare patients is readmitted within 30 days,
and hospitals are penalised for it. Nurses cannot call everyone daily, and language barriers make it worse.
The agent checks in with discharged heart-failure patients every day in their own language, scores answers against
that patient's discharge plan, and puts a summary plus a drafted reply in a nurse's queue. Nothing reaches the
patient without nurse approval.

Pitch line: one nurse can safely follow 50 discharged patients in 20 minutes a day, in any language.

## Goals
- Daily multilingual check-in, warning-sign scoring, nurse queue with approve / edit / escalate.
- Medication questions answered from official FDA drug labels (openFDA), with the source shown.
- Demo that is fully controllable: an "advance to next day" button; no waiting, no external dependency for the core.

## Non-goals
- Real SMS, logins, real hospital record integration, conditions other than heart failure.
- Real patient data. Synthetic patients only.

## Anti-goals (failure even if it works)
- The agent gives medical advice beyond the patient's own discharge plan.
- Any message reaches a patient without nurse approval. One exception (builder's call, flagged to user): emergency
  signs (chest pain, breathless at rest, fainting) immediately show a fixed, pre-written "call emergency services"
  message, because waiting for a nurse would be unsafe. That text is static, never LLM-generated.
- Warning signs decided only by the LLM (must be deterministic rules, so they are testable and explainable).

## Approaches considered
1. Real SMS via Twilio: needs paid number and US A2P registration (days). Rejected for the hackathon.
2. On-screen phone + nurse queue with a day-advance control (chosen core): reliable, demoable in 2 minutes.
3. Stretch, in order: read patients from a public FHIR test server (adoption story), then a Telegram bot (judges can
   chat from their own phone). Local seeded patients stay as fallback.

## Decided how (builder's calls, stated to the user)
- Next.js 16 App Router + AI SDK + Google Gemini (free key, `GOOGLE_GENERATIVE_AI_API_KEY`). Deployed on Vercel.
- State lives in the browser (localStorage); API routes are stateless and get the patient + history in the request.
  Reason: in-memory server state is unreliable across serverless instances. A server store is added only if the
  Telegram stretch needs it.
- Warning-sign rules in plain code (weight gain ≥1 kg/day or ≥2 kg/week vs discharge baseline, breathless lying down,
  new/worse ankle swelling, missed diuretic dose, chest pain → red). LLM only extracts answers from free text and
  drafts the reply + nurse summary.
- Three seeded patients with scripted answers per day (one deteriorates, one fine, one with a med question), plus
  free typing in the phone panel for live demo.

## Left to the builder
Visual design, exact prompts, component structure.
