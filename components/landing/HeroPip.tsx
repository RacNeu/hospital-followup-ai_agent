"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pip, setStill, useStill } from "@/components/pip/Pip";
import type { Move } from "@/lib/pip/moves";

const MOVES = { wave: "Wave", walk: "Walk", run: "Run", listen: "Listen", think: "Think", comfort: "Comfort", celebrate: "Celebrate" } as const;
type Ask = keyof typeof MOVES;

/** Pip runs in from the left, waves, and does what the visitor asks. The hero's own content is `children`. */
export function Hero({ children }: { children: React.ReactNode }) {
  const hero = useRef<HTMLElement>(null);
  const walker = useRef<HTMLDivElement>(null);
  const trip = useRef<Animation | null>(null);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const x = useRef<number | null>(null);
  const [move, setMove] = useState<Move>("run");
  const [dir, setDir] = useState<1 | -1>(1);
  const [asked, setAsked] = useState<Ask | null>(null);
  const still = useStill();

  const home = () => {
    const w = hero.current!.clientWidth;
    return Math.max(8, w * (w < 900 ? 0.5 : 0.63) - walker.current!.clientWidth / 2);
  };
  const place = (to: number) => {
    x.current = to;
    walker.current!.style.transform = `translateX(${to}px)`;
  };
  const settle = (m: Move, ms: number) => {
    setMove(m);
    clearTimeout(rest.current);
    rest.current = setTimeout(() => {
      setMove("idle");
      setAsked(null);
    }, ms);
  };
  const go = useCallback((to: number, how: "walk" | "run", then: () => void) => {
    const el = walker.current!;
    const from = new DOMMatrix(getComputedStyle(el).transform).m41; // where Pip is now, also halfway through a trip
    trip.current?.cancel();
    clearTimeout(rest.current);
    setDir(to > from ? 1 : -1);
    setMove(how);
    place(to);
    const t = (trip.current = el.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], { duration: (Math.abs(to - from) / (how === "run" ? 620 : 210)) * 1000 }));
    t.onfinish = () => {
      setDir(1);
      then();
    };
  }, []);

  useEffect(() => {
    const el = walker.current!;
    if (still) {
      trip.current?.cancel();
      place(home());
    } else if (x.current === null) {
      place(-el.clientWidth);
      go(home(), "run", () => settle("wave", 2600));
    }
    el.style.visibility = "visible";
  }, [still, go]);
  useEffect(() => {
    const onResize = () => place(Math.min(x.current ?? 0, hero.current!.clientWidth - walker.current!.clientWidth - 8));
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(rest.current);
    };
  }, []);

  function ask(m: Ask) {
    setAsked(m);
    if ((m === "walk" || m === "run") && !still) {
      const w = hero.current!.clientWidth;
      const pip = walker.current!.clientWidth;
      return go((x.current ?? 0) > w * 0.45 ? 20 : w - pip - 20, m, () => settle("idle", 0));
    }
    trip.current?.finish();
    setDir(1);
    settle(m, 6000);
  }

  return (
    <>
      <section ref={hero} className="relative overflow-hidden bg-linear-to-b from-[#F8FBFB] to-[#DCEFEB]">
        {children}
        <div ref={walker} className="absolute bottom-[34px] left-0 w-[clamp(210px,27vw,360px)] will-change-transform" style={{ visibility: "hidden" }}>
          <Pip move={still && !asked ? "wave" : move} dir={dir} />
          <button onClick={() => ask("wave")} aria-label="Say hello to Pip" className="absolute inset-[12%_8%_4%] rounded-full" />
        </div>
      </section>
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-2 px-[18px] py-4 sm:px-7">
          <p className="mr-2 font-bold">Ask Pip to</p>
          {(Object.keys(MOVES) as Ask[]).map((m) => (
            <button key={m} aria-pressed={asked === m} onClick={() => ask(m)} className="min-h-11 rounded-full bg-soft px-[18px] font-semibold transition-colors duration-150 hover:bg-[#D3E8E3] aria-pressed:bg-navy aria-pressed:text-white">
              {MOVES[m]}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export function MotionToggle({ className = "" }: { className?: string }) {
  const still = useStill();
  return (
    <button onClick={() => setStill(!still)} className={`min-h-11 text-[15px] link ${className}`}>
      {still ? "Turn on animation" : "Turn off animation"}
    </button>
  );
}
