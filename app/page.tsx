import Link from "next/link";
import { Mark, Scene } from "@/components/Brand";
import { BothSides } from "@/components/landing/BothSides";
import { Hero, MotionToggle } from "@/components/landing/HeroPip";

export default function Landing() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-30 focus:rounded-xl focus:bg-navy focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <main id="main">
        <Hero>
          <Scene className="absolute inset-0 size-full" />
          <div className="relative z-[1] mx-auto max-w-[1280px] px-[18px] sm:px-7">
            <header className="flex items-center justify-between pt-5">
              <span className="flex items-center gap-2.5 text-xl font-extrabold tracking-[-0.01em]">
                <Mark /> Homeward
              </span>
              <MotionToggle />
            </header>
            <div className="max-w-[560px] pb-[280px] pt-9 sm:pb-[300px] sm:pt-16">
              <h1 className="text-[clamp(42px,5.4vw,72px)] font-extrabold leading-[1.02] tracking-[-0.035em]">Better care doesn’t stop at discharge.</h1>
              <p className="mb-7 mt-5 max-w-[30em] text-pretty text-xl text-dim">Homeward helps hospital nurses spot heart-failure patients who are getting worse at home.</p>
              <div className="relative z-[2] flex flex-wrap gap-3">
                <Link href="/nurse" className="btn">For nurses</Link>
                <Link href="/patient" className="btn btn-line">For patients</Link>
              </div>
            </div>
          </div>
        </Hero>

        <section className="mx-auto max-w-[1280px] px-[18px] pb-20 pt-[52px] sm:px-7 sm:pt-[72px]">
          <h2 className="text-[clamp(30px,3.4vw,44px)] font-extrabold leading-[1.08] tracking-[-0.028em]">One check-in, seen from both sides</h2>
          <p className="mb-9 mt-3 max-w-[38em] text-[19px] text-dim">Do María’s check-in on the phone, then watch the nurse’s queue. Book her a call there, and her phone answers.</p>
          <BothSides />
        </section>

        <section className="bg-navy text-white">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-16 gap-y-7 px-[18px] py-14 sm:px-7">
            <div className="max-w-[38em]">
              <h2 className="text-[clamp(26px,2.8vw,36px)] font-extrabold leading-tight tracking-[-0.025em]">Pip keeps people company. Nurses make the decisions.</h2>
              <p className="mt-3 text-lg text-[#C6DAE0]">Written rules decide who is urgent, never the AI. No care reply reaches a patient until a nurse has read it and pressed send.</p>
            </div>
            <Link href="/demo" className="btn bg-mint text-navy hover:bg-white">See both apps side by side</Link>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-x-10 gap-y-2 px-[18px] py-7 text-[15px] text-dim sm:px-7">
        <p>A hackathon project. Every patient and nurse here is made up, and it is not a medical device.</p>
        <a href="https://github.com/RacNeu/hospital-followup-ai_agent" className="link">Code on GitHub</a>
      </footer>
    </>
  );
}
