import Link from "next/link";
import { Board, DemoPlate } from "@/components/Board";

const SOURCES = [
  {
    text: "AHRQ, Healthcare Cost and Utilization Project, Statistical Brief #278 (2018 data)",
    href: "https://hcup-us.ahrq.gov/reports/statbriefs/sb278-Conditions-Frequent-Readmissions-By-Payer-2018.jsp",
  },
  {
    text: "AHRQ, Healthcare Cost and Utilization Project, Statistical Brief #230 (2014 data)",
    href: "https://hcup-us.ahrq.gov/reports/statbriefs/sb230-7-Day-Versus-30-Day-Readmissions.jsp",
  },
  {
    text: "CMS, Hospital Readmissions Reduction Program",
    href: "https://www.cms.gov/medicare/payment/prospective-payment-systems/acute-inpatient-pps/hospital-readmissions-reduction-program-hrrp",
  },
];

const STEPS = [
  {
    title: "Patient replies in her own words",
    body: "“Setenta kilos. Me cuesta respirar cuando me acuesto y olvidé la pastilla del agua.” Typed or spoken; voice is transcribed in her language.",
  },
  {
    title: "Gemini reads the reply",
    body: "Pulls out today's answers only: weight 70.0 kg, short of breath lying down, missed furosemide. Anything not said stays empty.",
  },
  {
    title: "Rules set the risk",
    body: "Up 1 kg in a day or 2 kg since discharge is red. Two amber signs make red. The model never sets this.",
  },
  {
    title: "Gemini drafts the reply",
    body: "In Spanish, three sentences at most, nothing beyond the discharge plan. Medicine questions cite the FDA label.",
  },
  {
    title: "Nurse decides",
    body: "Approves the draft, edits it, or books a call today. Nothing the model wrote reaches María before this.",
  },
];

const RULES = [
  ["Risk comes from written heart-failure rules.", "Weight gain and red-flag symptoms are counted the same way every time, and the reasons are printed on the card."],
  ["A nurse approves every care reply.", "Answers to check-ins and medical questions wait in the queue until a person sends them. The companion chat replies by itself, but only about the plan and for company."],
  ["Emergencies get fixed text, at once.", "Chest pain, breathlessness at rest or fainting shows a pre-written call 911 message in the patient's language, never generated words."],
  ["Translations never hide the original.", "Nurses read and write in their own language with both versions on screen. If a dose or weight changes in translation, the card says so."],
  ["Silence is a signal.", "No reply today is amber. Two days without one is red."],
  ["Medicine answers cite the label.", "Questions are checked against the official FDA drug label, and the link travels with the reply."],
  ["Crisis words reach a human.", "Mentions of self-harm in the companion chat show the 988 crisis line immediately and alert the nurse."],
  ["The camera stays home.", "Fall detection is opt-in and runs on the patient's device. Video is never uploaded."],
];

export default function Landing() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-chalk focus:px-4 focus:py-2 focus:text-glass">
        Skip to content
      </a>
      <header className="mx-auto flex max-w-[1360px] items-center justify-between gap-6 px-5 py-4 md:px-8">
        <Link href="/" className="group -m-2 flex items-center gap-2.5 p-2 text-lg font-bold" aria-current="page">
          <svg viewBox="0 0 24 24" className="size-6 origin-left text-mred transition-transform duration-150 group-hover:scale-x-125" aria-hidden>
            <path d="M3 12 H8 L10 7 L13 17 L15 12 H21" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Homeward
        </Link>
        <nav aria-label="Sections" className="flex items-center gap-5 text-[15px] text-chalk-dim">
          <a href="#how" className="hidden py-2 underline-offset-4 hover:text-chalk hover:underline sm:inline">
            How it works
          </a>
          <a href="#safety" className="hidden py-2 underline-offset-4 hover:text-chalk hover:underline sm:inline">
            Safety
          </a>
          <Link href="/demo" className="py-2 font-bold text-chalk underline decoration-tape underline-offset-4 hover:decoration-chalk">
            Live demo
          </Link>
        </nav>
      </header>

      <main id="main">
        {/* first viewport: the board */}
        <section className="mx-auto max-w-[1360px] md:px-8" aria-labelledby="title">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 px-5 pb-6 pt-4 md:px-0 md:pt-6">
            <div className="max-w-[44rem]">
              <h1 id="title" className="text-[clamp(2.2rem,4.6vw,4.1rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-balance">
                Catch the patient slipping on day 3, not in the ER on day 6.
              </h1>
              <p className="mt-4 max-w-[38rem] text-lg leading-relaxed text-chalk-dim text-pretty">
                Homeward helps hospital nurses follow every heart-failure patient after discharge. It checks in daily in the patient&apos;s own
                language, written rules flag who is getting worse, and a nurse approves every care reply.
              </p>
            </div>
            <DemoPlate id="primary-action" />
          </div>
          <Board />
          <p className="px-5 pt-3 text-sm text-chalk-dim md:px-0">
            Pick a day on the rail. These are the demo&apos;s synthetic patients, not real people.
          </p>
        </section>

        {/* why the first week */}
        <section className="mx-auto mt-28 grid max-w-[1360px] gap-10 px-5 md:mt-40 md:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] md:px-8" aria-labelledby="why">
          <div>
            <h2 id="why" className="text-[clamp(1.6rem,2.6vw,2.2rem)] font-bold leading-tight tracking-[-0.02em]">
              The first week is where it goes wrong.
            </h2>
            <p className="mt-6 text-[clamp(1.35rem,2.4vw,2rem)] leading-[1.35] text-chalk-dim text-pretty">
              Within 30 days,{" "}
              <strong className="font-marker text-[1.35em] font-bold text-chalk">22.9%</strong>{" "}
              <span className="text-chalk">of Medicare heart-failure hospital stays end in another admission.</span>
              <sup>
                <a href="#src-1" className="ml-0.5 inline-block px-1.5 py-1 text-base text-chalk-dim underline decoration-tape underline-offset-2 transition-colors duration-150 hover:text-chalk hover:decoration-chalk">
                  1
                </a>
              </sup>{" "}
              About <strong className="font-marker text-[1.35em] font-bold text-chalk">a third</strong> of those come back within the first
              7 days.
              <sup>
                <a href="#src-2" className="ml-0.5 inline-block px-1.5 py-1 text-base text-chalk-dim underline decoration-tape underline-offset-2 transition-colors duration-150 hover:text-chalk hover:decoration-chalk">
                  2
                </a>
              </sup>{" "}
              Heart failure is also one of the conditions Medicare reduces hospital payments for, by up to 3%.
              <sup>
                <a href="#src-3" className="ml-0.5 inline-block px-1.5 py-1 text-base text-chalk-dim underline decoration-tape underline-offset-2 transition-colors duration-150 hover:text-chalk hover:decoration-chalk">
                  3
                </a>
              </sup>
            </p>
            <p className="mt-6 max-w-[40rem] text-lg leading-relaxed text-chalk-dim">
              The warning signs usually show up at home first: a kilo or two of fluid, a pillow added at night, a missed water pill. Nobody
              is there to see them, and a nurse cannot call everyone every day.
            </p>
          </div>
          <ol className="self-end border-t border-tape pt-4 text-sm leading-relaxed text-chalk-dim" aria-label="Sources">
            {SOURCES.map((s, i) => (
              <li key={s.href} id={`src-${i + 1}`} className="flex gap-3 py-1.5">
                <span className="font-code text-chalk">{i + 1}</span>
                <a href={s.href} className="underline decoration-tape underline-offset-4 hover:text-chalk hover:decoration-chalk">
                  {s.text}
                </a>
              </li>
            ))}
          </ol>
        </section>

        {/* one reply, start to finish */}
        <section id="how" className="mx-auto mt-28 max-w-[1360px] scroll-mt-8 px-5 md:mt-40 md:px-8" aria-labelledby="how-title">
          <h2 id="how-title" className="max-w-[40rem] text-[clamp(1.6rem,2.6vw,2.2rem)] font-bold leading-tight tracking-[-0.02em]">
            One reply, from María&apos;s phone to a nurse&apos;s decision.
          </h2>
          <ol className="mt-10 grid border-y border-tape md:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-tape py-6 max-md:border-t max-md:first:border-t-0 md:border-l md:px-5 md:first:border-l-0 md:first:pl-0">
                <p className="font-marker text-3xl text-chalk-dim" aria-hidden>
                  {i + 1}
                </p>
                <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-chalk-dim">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* what the agent may not do */}
        <section id="safety" className="mx-auto mt-28 grid max-w-[1360px] scroll-mt-8 gap-10 px-5 md:mt-40 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:px-8" aria-labelledby="safety-title">
          <div>
            <h2 id="safety-title" className="text-[clamp(1.6rem,2.6vw,2.2rem)] font-bold leading-tight tracking-[-0.02em] md:sticky md:top-10">
              Where the agent is not allowed to decide.
            </h2>
          </div>
          <ul className="border-t border-tape">
            {RULES.map(([rule, why]) => (
              <li key={rule} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 border-b border-tape py-5 sm:grid-cols-[1.5rem_minmax(0,16rem)_minmax(0,1fr)] sm:gap-x-6">
                <svg viewBox="0 0 20 20" className="mt-1 size-5 text-chalk-dim max-sm:row-span-2" aria-hidden>
                  <path d="M3 11 L8 16 L17 4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <p className="font-bold">{rule}</p>
                <p className="text-[15px] leading-relaxed text-chalk-dim">{why}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* the patient side stays paper-light */}
        <section className="mx-auto mt-28 grid max-w-[1360px] items-center gap-12 px-5 md:mt-40 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:px-8" aria-labelledby="patient-title">
          <PhoneSample />
          <div>
            <h2 id="patient-title" className="max-w-[30rem] text-[clamp(1.6rem,2.6vw,2.2rem)] font-bold leading-tight tracking-[-0.02em]">
              For the patient, it is one friendly question a day.
            </h2>
            <p className="mt-5 max-w-[36rem] text-lg leading-relaxed text-chalk-dim">
              The nurse&apos;s board is dark for long shifts. The patient&apos;s side is the opposite: white, large type, plain words, in Spanish,
              Tagalog or English. Patients can type or just talk.
            </p>
            <p className="mt-4 max-w-[36rem] text-lg leading-relaxed text-chalk-dim">
              A companion chat explains their own discharge plan, reminds them of medicine times and the next visit, and keeps them company
              on a hard day. It says plainly that it is an AI, and it hands medical questions to the nurse.
            </p>
          </div>
        </section>

        {/* close */}
        <section className="mx-auto mt-28 max-w-[1360px] px-5 pb-10 md:mt-40 md:px-8" aria-labelledby="close-title">
          <div className="border-t border-tape pt-12">
            <h2 id="close-title" className="max-w-[46rem] text-[clamp(1.9rem,3.6vw,3.2rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-balance">
              Run a week of follow‑up in two minutes.
            </h2>
            <p className="mt-4 max-w-[40rem] text-lg leading-relaxed text-chalk-dim">
              Work the queue as the nurse, open a patient&apos;s record, and import heart-failure patients from a FHIR test server. To see the
              other side, use the demo tools to play a patient by text, voice or Telegram.
            </p>
            <DemoPlate className="mt-8" />
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-[1360px] border-t border-tape px-5 py-8 text-sm leading-relaxed text-chalk-dim md:px-8">
        <p>
          Built for Agent Stack 48, December 2026, with Gemini through the AI SDK, openFDA drug labels, FHIR R4 (SMART Health IT sandbox),
          MediaPipe Pose and Next.js.
        </p>
        <p className="mt-1">All patients shown are synthetic. Homeward is a prototype and does not give medical advice.</p>
      </footer>
    </>
  );
}

function PhoneSample() {
  return (
    <div className="paper mx-auto w-full max-w-[340px] rounded-[2.4rem] border-[9px] border-panel-2 bg-white text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]" aria-label="Example patient conversation in Spanish" role="img">
      <div className="border-b border-line px-5 pb-3 pt-5">
        <p className="text-lg font-bold">María García</p>
        <p className="text-sm text-muted">Messages from your heart-failure care team</p>
      </div>
      <div className="space-y-3 px-4 py-5 text-[17px] leading-snug">
        <p className="mr-8 rounded-2xl rounded-bl-sm bg-linen px-4 py-2.5">
          ¡Buenos días María! ¿Cuánto pesa esta mañana? ¿Le cuesta respirar al acostarse?
        </p>
        <p className="ml-10 rounded-2xl rounded-br-sm bg-care px-4 py-2.5 text-white">
          70,0 kilos. Me cuesta respirar cuando me acuesto.
        </p>
        <p className="mr-8 rounded-2xl rounded-bl-sm bg-linen px-4 py-2.5">
          Gracias, María. Su enfermera la llamará hoy mismo para revisarlo.
        </p>
      </div>
    </div>
  );
}
