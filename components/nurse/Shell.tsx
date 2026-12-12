"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Mark } from "@/components/Brand";
import { NURSE, rows as toRows } from "@/lib/care";
import { dismiss, finishDrafts, resetDemo, tomorrow, useCare, useNow, usePref, useProblems } from "@/lib/store";
import { isLang, LANGS } from "@/lib/translate";
import { Case } from "./Case";
import { Monitoring } from "./Monitoring";
import { useTelegram } from "./useTelegram";
import { Avatar, recordNo, Sheet, Tag, WardProvider } from "./ui";

const NAV = [
  ["/nurse", "Dashboard", "M3 10L10 4L17 10V16.5H12V12H8V16.5H3Z"],
  ["/nurse/patients", "Patients", "M7 9A3 3 0 1 0 7 3A3 3 0 1 0 7 9M1.5 16.5C1.5 10.5 12.5 10.5 12.5 16.5M13 9A2.6 2.6 0 1 0 13 3.8M14.5 11.6C17 12 18.5 13.6 18.5 16.5"],
  ["/nurse/monitoring", "Monitoring", "M2.5 4H17.5V14H2.5ZM7 17H13M5 9.5H7.5L9 6.5L11.5 11.5L13 9.5H15"],
  ["/nurse/follow-ups", "Follow-ups", "M3 5H17V17H3ZM3 8.5H17M7 3V6M13 3V6M7 12.5L9 14.5L13 10.8"],
  ["/nurse/reports", "Reports", "M3 17H17M5 14V9M10 14V4M15 14V11"],
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const care = useCare();
  const now = useNow();
  if (!care || !now) return <div className="grid min-h-svh place-items-center text-dim" role="status">Opening the ward…</div>;
  return <Loaded care={care} now={now}>{children}</Loaded>;
}

function Loaded({ care, now, children }: { care: NonNullable<ReturnType<typeof useCare>>; now: number; children: React.ReactNode }) {
  const path = usePathname();
  const [lang, setLang] = usePref("translate-to", "en");
  const readIn = isLang(lang) ? lang : "en";
  const [opened, setOpened] = useState<string | null>(null);
  const problems = useProblems();
  useTelegram();
  useEffect(finishDrafts, []);
  const rows = toRows(care, now);
  const alerts = rows.filter((r) => r.state === "urgent" || r.state === "review");
  const urgent = alerts.filter((r) => r.state === "urgent").length;
  const row = rows.find((r) => r.patient.id === opened);
  const active = (href: string) => (href === "/nurse" ? path === href : path.startsWith(href));
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [path]);

  return (
    <WardProvider value={{ care, now, rows, readIn, open: setOpened }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-40 focus:rounded-xl focus:bg-navy focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <div className="min-h-svh pb-20 text-[16px] lg:pb-0 lg:pl-[224px]">
        <aside className="fixed inset-y-0 left-0 hidden w-[224px] flex-col bg-navy px-3.5 py-5 text-[#C6DAE0] lg:flex">
          <Link href="/" target="_top" className="flex items-center gap-2.5 rounded-xl px-2.5 py-1 text-lg font-extrabold tracking-tight text-white focus-visible:outline-white"><Mark className="h-6 w-[26px]" /> Homeward</Link>
          <nav aria-label="Main" className="mt-6">
            <ul className="grid gap-1">
              {NAV.map(([href, label, d]) => (
                <li key={href}>
                  <Link href={href} aria-current={active(href) ? "page" : undefined} className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-white aria-[current]:bg-teal aria-[current]:text-white">
                    <Icon d={d} /> {label}
                    {href === "/nurse" && urgent > 0 && <span className="ml-auto rounded-lg bg-white px-2 text-sm font-bold tabular-nums text-alert-ink"><span className="sr-only">urgent: </span>{urgent}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <DemoTools className="mt-auto" />
        </aside>

        <header className="sticky top-0 z-20 border-b border-line bg-white">
          <div className="mx-auto flex max-w-[1400px] items-center gap-2.5 px-4 py-2.5 sm:gap-4 sm:px-7">
            <Link href="/" target="_top" aria-label="Homeward start page" className="lg:hidden"><Mark /></Link>
            <Search key={path} />
            <label className="ml-auto flex items-center gap-2 text-[15px] max-md:hidden">
              <span className="text-dim">I read in</span>
              <TranslateTo value={readIn} onChange={setLang} />
            </label>
            <Bell rows={alerts} onOpen={setOpened} />
            <div className="flex items-center gap-2.5">
              <Avatar name={NURSE} className="size-10 text-[15px]" />
              <p className="text-[15px] leading-tight max-xl:hidden"><b className="block">{NURSE}</b><span className="text-dim">Heart failure nurse</span></p>
            </div>
          </div>
        </header>

        {problems.length > 0 && (
          <div role="alert" className="mx-auto mt-4 max-w-[1400px] px-4 sm:px-7">
            {problems.map((p) => (
              <p key={p.id} className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-alert-bg px-4 py-3">
                {p.text}
                {p.retry && <button onClick={() => (dismiss(p.id), p.retry!())} className="font-semibold underline underline-offset-4">Try again</button>}
                <button onClick={() => dismiss(p.id)} className="font-semibold underline underline-offset-4">Dismiss</button>
              </p>
            ))}
          </div>
        )}

        <main id="main" className="mx-auto max-w-[1400px] px-4 py-6 sm:px-7">
          {/* stays mounted, so the camera keeps watching while the nurse works on another page */}
          <div className={path === "/nurse/monitoring" ? "" : "hidden"}><Monitoring /></div>
          <Suspense>{children}</Suspense>
          <label className="mt-10 flex items-center justify-between gap-3 px-1 md:hidden">
            <span className="text-dim">I read patients’ messages in</span>
            <TranslateTo value={readIn} onChange={setLang} />
          </label>
          <DemoTools light className="mt-4 md:mt-10 lg:hidden" />
        </main>

        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white lg:hidden">
          <ul className="mx-auto grid max-w-xl grid-cols-5">
            {NAV.map(([href, label, d]) => (
              <li key={href}>
                <Link href={href} aria-current={active(href) ? "page" : undefined} className="relative flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] font-semibold text-dim aria-[current]:text-deep">
                  <Icon d={d} /> {label}
                  {href === "/nurse" && urgent > 0 && <span className="absolute right-[22%] top-2 size-2.5 rounded-full bg-alert ring-2 ring-white"><span className="sr-only">{urgent} urgent</span></span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {row && <Sheet title={row.patient.name} onClose={() => setOpened(null)}><Case row={row} /></Sheet>}
    </WardProvider>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 20 20" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

const TranslateTo = ({ value, onChange }: { value: string; onChange: (code: string) => void }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} className="min-h-10 rounded-xl bg-white px-2.5 font-semibold ring-1 ring-inset ring-line hover:ring-teal">
    {Object.entries(LANGS).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
  </select>
);

function DemoTools({ className = "", light = false }: { className?: string; light?: boolean }) {
  const item = `flex min-h-10 w-full items-center rounded-lg px-2.5 text-left text-[15px] font-semibold ${light ? "hover:bg-white" : "hover:bg-white/10 hover:text-white focus-visible:outline-white"}`;
  return (
    <div className={`rounded-xl p-2 ring-1 ${light ? "ring-line" : "ring-white/20"} ${className}`}>
      <p className={`px-2.5 pb-1 pt-1.5 text-sm ${light ? "text-dim" : ""}`}>Demo tools. All patients are made up.</p>
      <button onClick={tomorrow} className={item}>Skip to tomorrow</button>
      <button onClick={resetDemo} className={item}>Reset the sample</button>
      <Link href="/patient" className={item}>Open the patient app</Link>
      <Link href="/" target="_top" className={item}>Back to the start page</Link>
    </div>
  );
}

function Search() {
  const [q, setQ] = useState("");
  const care = useCare()!;
  const router = useRouter();
  const hits = q.trim() ? care.patients.filter((p) => `${p.name} ${recordNo(care, p)}`.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().includes(q.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase())).slice(0, 6) : [];
  return (
    <form role="search" onSubmit={(e) => (e.preventDefault(), hits[0] && router.push(`/nurse/patients/${hits[0].id}`))} onKeyDown={(e) => e.key === "Escape" && setQ("")} className="relative w-full max-w-[380px]">
      <label htmlFor="search" className="sr-only">Search patients by name or ID</label>
      <input id="search" type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or ID" className="min-h-11 w-full rounded-xl bg-bg px-4 ring-1 ring-inset ring-line placeholder:text-dim hover:ring-teal" />
      {q.trim() && (
        <ul className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl bg-white p-1.5 shadow-[0_16px_40px_-16px_#17384a66] ring-1 ring-line">
          {hits.map((p) => <li key={p.id}><Link href={`/nurse/patients/${p.id}`} className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 font-semibold hover:bg-soft">{p.name}<span className="font-normal text-dim">{recordNo(care, p)}</span></Link></li>)}
          {hits.length === 0 && <li className="px-3 py-2.5 text-dim">No patient with that name or ID.</li>}
        </ul>
      )}
    </form>
  );
}

function Bell({ rows, onOpen }: { rows: ReturnType<typeof toRows>; onOpen: (id: string) => void }) {
  const [on, setOn] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on) return;
    const off = (e: Event) => ((e as KeyboardEvent).key === "Escape" || (e.type === "pointerdown" && !box.current!.contains(e.target as Node))) && setOn(false);
    document.addEventListener("pointerdown", off);
    document.addEventListener("keydown", off);
    return () => {
      document.removeEventListener("pointerdown", off);
      document.removeEventListener("keydown", off);
    };
  }, [on]);
  return (
    <div ref={box} className="relative max-md:ml-auto">
      <button onClick={() => setOn((v) => !v)} aria-expanded={on} aria-label={`Alerts: ${rows.length}`} className="relative grid size-11 place-items-center rounded-xl hover:bg-soft">
        <Icon d="M5 14C5.8 13 6 11.5 6 9A4 4 0 0 1 14 9C14 11.5 14.2 13 15 14ZM8.5 16.5C9 17.4 11 17.4 11.5 16.5" />
        {rows.length > 0 && <span className="absolute right-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-alert-ink px-1 text-xs font-bold tabular-nums text-white">{rows.length}</span>}
      </button>
      {on && (
        <div className="absolute right-0 top-full z-30 mt-1.5 w-[min(360px,calc(100vw-32px))] rounded-2xl bg-white p-2 shadow-[0_16px_40px_-16px_#17384a66] ring-1 ring-line max-sm:-right-12">
          {rows.length === 0 && <p className="px-3 py-3 text-dim">No open alerts.</p>}
          <ul>
            {rows.map((r) => (
              <li key={r.patient.id}>
                <button onClick={() => (setOn(false), onOpen(r.patient.id))} className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-soft">
                  <span><b className="block">{r.patient.name}</b><span className="text-[15px] text-dim">{r.reasons[0]}</span></span>
                  <Tag state={r.state} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
