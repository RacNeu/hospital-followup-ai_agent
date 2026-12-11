# Discharge Follow-up Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A web demo where an agent checks in daily with discharged heart-failure patients in their language, scores answers with fixed rules, and queues a summary + drafted reply for nurse approval.

**Architecture:** Next.js 16 App Router. Browser holds all state (localStorage). One stateless API route runs the agent: Gemini extracts structured answers from the patient's message (and may call an FDA label tool), then deterministic rules score risk. UI = phone panel + nurse queue + "advance day".

**Tech Stack:** Next.js 16.5.1, React 19, Tailwind 4, AI SDK 7 (`generateText`, `Output.object`, `tool`, `isStepCount`), `@ai-sdk/google`, zod 4, vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-12-discharge-followup-design.md`

## Global Constraints
- Env: `GOOGLE_GENERATIVE_AI_API_KEY` (user sets in `.env.local`, never committed); `GEMINI_MODEL` optional, default `gemini-3.5-flash`.
- Synthetic patients only. No message reaches a patient without nurse approval, except the fixed emergency template (below).
- Risk level comes from `lib/rules.ts` only. The LLM never sets the level.
- Thresholds: red if weight ≥ +1.0 kg vs previous day or ≥ +2.0 kg vs discharge baseline; red if chest pain, breathless at rest, or fainted (these also set `emergency`); amber for each of: breathless lying down, ankle swelling `worse`, any missed diuretic, dizziness; two or more ambers → red; else green.
- Emergency template (fixed text, auto-shown to patient, translated by a static map, not the LLM): "Your answers may mean you need help now. Call emergency services (911) or go to the nearest emergency department. Your care team has been alerted."

## Review Focus
1. Patient message with no weight given → weight rules skipped, not treated as 0 kg (test in Task 1).
2. Patient writes in a language other than English → nurse summary still English, reply in patient language (prompt rule, checked in Task 5 manual test).
3. Drug not found in openFDA (typo, brand name) → tool returns `null`, agent says it will ask the nurse; no crash (test in Task 2).
4. Gemini call fails or key missing → API returns 500 with readable message; UI shows it and keeps state (Task 3, Task 4).
5. Page reload mid-demo → state restored from localStorage; "Reset demo" clears it (Task 4).

---

### Task 1: Types and risk rules

**Files:** Create `lib/types.ts`, `lib/rules.ts`, `lib/rules.test.ts`; add `"test": "vitest run"` to package.json scripts.

**Interfaces — Produces:**
- `type Answers = { weightKg: number|null; breathlessLyingDown: boolean|null; breathlessAtRest: boolean|null; ankleSwelling: 'none'|'same'|'worse'|null; chestPain: boolean|null; fainted: boolean|null; dizziness: boolean|null; missedMeds: string[]; medQuestion: string|null; otherConcerns: string|null }`
- `type Med = { name: string; dose: string; schedule: string; isDiuretic: boolean }`
- `type Patient = { id: string; name: string; age: number; language: string; dischargeDate: string; diagnosis: string; baselineWeightKg: number; meds: Med[]; script: Record<number, string> }` (script = scripted patient reply per day)
- `type Risk = { level: 'green'|'amber'|'red'; emergency: boolean; reasons: string[] }`
- `type ChatMsg = { from: 'agent'|'patient'|'nurse'|'system'; text: string; day: number }`
- `type CheckIn = { patientId: string; day: number; answers: Answers; risk: Risk; draftReply: string; nurseSummary: string; labelSources: { drug: string; url: string }[]; status: 'pending'|'approved'|'escalated' }`
- `assessRisk(patient: Patient, answers: Answers, prevWeightKg: number|null): Risk`

- [ ] Step 1: tests in `lib/rules.test.ts`: `green when all normal`; `red when +1.2 kg vs yesterday` (reason contains "1.2 kg"); `red when +2.0 kg vs baseline`; `null weight skips weight rules`; `chest pain → red + emergency`; `one amber → amber`; `two ambers → red`; `missed non-diuretic is not amber`.
- [ ] Step 2: `npm test` → FAIL (module missing).
- [ ] Step 3: implement `assessRisk` per Global Constraints thresholds; reasons are short English strings.
- [ ] Step 4: `npm test` → PASS.
- [ ] Step 5: commit `feat: risk rules`.

### Task 2: FDA label tool

**Files:** Create `lib/fda.ts`, `lib/fda.test.ts`.

**Interfaces — Produces:** `lookupLabel(drug: string): Promise<{ drug: string; interactions: string; warnings: string; url: string } | null>` — GET `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"<drug>"+openfda.brand_name:"<drug>"&limit=1`; texts trimmed to 1500 chars; `url` is the query URL; 404 or empty → `null`.

- [ ] Step 1: tests with `vi.stubGlobal('fetch', …)`: `returns trimmed interactions`, `returns null on 404`.
- [ ] Step 2–4: fail, implement, pass.
- [ ] Step 5: commit `feat: openFDA label lookup`.

### Task 3: Agent + API route

**Files:** Create `lib/agent.ts`, `lib/seed.ts`, `app/api/checkin/route.ts`.

**Interfaces — Consumes:** Task 1 types, `assessRisk`, `lookupLabel`. **Produces:**
- `runCheckIn(patient: Patient, day: number, patientText: string, history: ChatMsg[], prevWeightKg: number|null): Promise<CheckIn>`
- `POST /api/checkin` body `{ patient, day, patientText, history, prevWeightKg }` → `CheckIn` JSON, or `{ error }` with 500.
- `dailyQuestion(patient: Patient, day: number): string` — fixed English question set; translation done by the model in the reply; for the phone panel the question is shown via `QUESTIONS[language]` static map for `en`, `es`, `tl` (seed languages).
- `seedPatients: Patient[]` — 3 patients: Maria García (es, deteriorates: day 2 +0.4 kg, day 3 +1.3 kg + swollen ankles + breathless lying down), John Davis (en, stable), Lito Santos (tl, day 2 asks "can I take ibuprofen for knee pain with my medicines?").

- [ ] Step 1: `generateText` with `google(process.env.GEMINI_MODEL ?? 'gemini-3.5-flash')`, `tools: { lookupDrugLabel: tool({ inputSchema: z.object({ drug: z.string() }), execute: lookupLabel }) }`, `stopWhen: isStepCount(4)`, `output: Output.object({ schema: z.object({ answers: AnswersSchema, draftReply: z.string(), nurseSummary: z.string() }) })`. System prompt: extract answers only from what the patient said (unknown → null); reply in patient's language, warm, ≤3 sentences, no new medical advice beyond the discharge plan; medication questions → call tool, quote the label briefly, and say the nurse will confirm; nurse summary in English ≤2 sentences.
- [ ] Step 2: apply `assessRisk`; if `emergency`, replace `draftReply` with the emergency template for the patient's language and set status `escalated`.
- [ ] Step 3: manual check: `curl` POST with Maria day 3 → level `red`; Lito day 2 → `labelSources` contains ibuprofen.
- [ ] Step 4: commit `feat: check-in agent and API`.

### Task 4: Demo UI

**Files:** Replace `app/page.tsx`, `app/globals.css`, `app/layout.tsx` (title, distinctive font via `next/font`); create `components/PhonePanel.tsx`, `components/NurseQueue.tsx`, `lib/store.ts` (localStorage load/save, key `followup-demo-v1`).

- Layout: header (day counter, "Advance to next day", "Reset demo"), left patient picker + phone mock, right nurse queue sorted red → amber → green.
- Advance day: for each patient, post the agent question, then the scripted reply, call `/api/checkin`, add `CheckIn` to the queue.
- Phone panel: free-text input to answer as the selected patient (live demo); shows only approved/emergency messages from the agent.
- Nurse card: risk chip, reasons, summary, FDA source links, editable draft reply, Approve / Escalate (call today) buttons.
- Errors from the API show inline on the card; state never lost.

- [ ] Step 1: build; `npm run build` passes; `npm test` passes.
- [ ] Step 2: browser check: advance to day 3 → Maria red with reasons; approve John's reply → appears on John's phone; reload keeps state; reset clears.
- [ ] Step 3: commit `feat: demo UI`, push to `origin main`.

### Task 5 (stretch): FHIR patients
**Files:** Create `lib/fhir.ts` — `loadFhirPatients(baseUrl: string): Promise<Patient[]>` reading Patient, Condition (heart failure), MedicationRequest from a public R4 test server (default `https://r4.smarthealthit.org`); fallback to `seedPatients` on any error. UI toggle "Load from hospital FHIR".

### Task 6: Deploy and submission
Deploy to Vercel with `GOOGLE_GENERATIVE_AI_API_KEY` set by the user; README with pitch, architecture, safety design; 2-minute demo video script.

### Task 7 (stretch): Telegram bot
Needs a server-side store; decide after Task 6.
