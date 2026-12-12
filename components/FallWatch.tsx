"use client";
import { useEffect, useRef, useState } from "react";
import { FallDetector, type FallState, type Point } from "@/lib/fall";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

const STATUS: Record<Shown, string> = {
  off: "Camera off",
  lost: "Camera lost. No one is watching.",
  loading: "Starting camera and body tracking…",
  none: "Watching. No one in view.",
  ok: "Watching. All normal.",
  down: "Sudden drop seen. Alerting in 3 seconds unless they get up…",
  fall: "Possible fall. Care team alerted.",
};

/** Can the camera judge a fall at all? Shoulders, hips and knees must be in the picture. */
const wellFramed = (pts: Point[]) => [11, 12, 23, 24, 25, 26].every((i) => (pts[i].visibility ?? 1) > 0.5 && pts[i].y > 0 && pts[i].y < 1);

export type Shown = FallState | "loading" | "off" | "lost";
const clock = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** Webcam fall detection, shown as large as the screen allows. Video is processed in this browser only; nothing but the alert leaves the device. */
export function FallWatch({
  patientName,
  onFall,
  onState,
  onOpenQueue,
  children,
}: {
  patientName: string;
  onFall: () => void;
  onState: (s: Shown) => void;
  onOpenQueue: () => void;
  children?: React.ReactNode; // who is being watched, above the log
}) {
  const [consent, setConsent] = useState(false);
  const [state, setStateRaw] = useState<Shown>("off");
  const [log, setLog] = useState<{ at: string; state: Shown }[]>([]);
  const [alertAt, setAlertAt] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tooClose, setTooClose] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef<(() => void) | null>(null);
  const run = useRef(0); // bumped on stop, so a start that is still loading knows to give up
  const onFallRef = useRef(onFall);
  const onStateRef = useRef(onState);
  useEffect(() => {
    onFallRef.current = onFall;
    onStateRef.current = onState;
  });
  const first = patientName.split(" ")[0];

  function setState(next: Shown) {
    setStateRaw(next);
    onStateRef.current(next);
    if (next !== "loading") setLog((l) => [{ at: clock(), state: next }, ...l].slice(0, 12));
  }

  function raise() {
    setAlertAt(clock());
    onFallRef.current();
  }

  function halt() {
    run.current++;
    stop.current?.();
    stop.current = null;
  }

  useEffect(
    () => () => {
      halt();
      onStateRef.current("off");
    },
    [],
  );

  // the browser can leave full screen on its own (Esc); keep our state in step
  useEffect(() => {
    const onChange = () => !document.fullscreenElement && setFull(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function toggleFull() {
    if (full) {
      setFull(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else {
      setFull(true); // fills the window even where the browser refuses real full screen (iPhone)
      stage.current?.requestFullscreen?.().catch(() => {});
    }
  }

  async function start() {
    const mine = ++run.current;
    setError(null);
    setAlertAt(null);
    setState("loading");
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      const tracks = stream.getTracks();
      stop.current = () => tracks.forEach((t) => t.stop());
      if (mine !== run.current) return stop.current();
      const v = video.current!;
      v.srcObject = stream;
      await v.play();
      const c = canvas.current!;
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      const { FilesetResolver, PoseLandmarker, DrawingUtils } = await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks(WASM);
      const landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
      });
      if (mine !== run.current) return landmarker.close();
      const ctx = c.getContext("2d")!;
      const draw = new DrawingUtils(ctx);
      const detector = new FallDetector({ holdMs: 3000, aspect: v.videoWidth / v.videoHeight });
      let raf = 0;
      let framedAt = performance.now(); // last time the body was in view well enough
      let last = "";
      const loop = () => {
        // unplugged, or taken by another app: never keep saying "Watching" over a dead picture
        if (tracks.some((t) => t.readyState === "ended")) {
          halt();
          setState("lost");
          setError(`The camera stopped at ${clock()}. Check that it is plugged in and not used by another app, then start it again.`);
          return;
        }
        if (v.readyState >= 2) {
          const now = performance.now();
          const res = landmarker.detectForVideo(v, now);
          const pts = res.landmarks[0] ?? null;
          ctx.clearRect(0, 0, c.width, c.height);
          if (pts) {
            draw.drawConnectors(pts, PoseLandmarker.POSE_CONNECTIONS, { color: "#e9ece8", lineWidth: 5 });
            draw.drawLandmarks(pts, { color: "#e9ece8", fillColor: "#0b0d0e", radius: 5 });
          }
          if (!pts || wellFramed(pts)) framedAt = now;
          setTooClose(now - framedAt > 2000);
          const s = detector.update(now, pts);
          if (s === "fall") raise();
          // keep "fall" on screen until the person is upright again
          const shown = s === "fall" || (last === "fall" && s === "down") ? "fall" : s;
          if (shown !== last) setState((last = shown));
        }
        raf = requestAnimationFrame(loop);
      };
      loop();
      stop.current = () => {
        cancelAnimationFrame(raf);
        tracks.forEach((t) => t.stop());
        landmarker.close();
      };
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      if (mine !== run.current) return;
      stop.current = null;
      setState("off");
      setError(e instanceof Error ? `Could not start the camera: ${e.message}` : "Could not start the camera.");
    }
  }

  const running = state !== "off" && state !== "lost";
  const fallen = alertAt !== null;
  const tone = fallen ? "border-mred" : state === "down" || state === "lost" ? "border-mamber" : "border-tape";

  return (
    <div className="grid gap-6 lg:h-[calc(100svh-14.5rem)] lg:min-h-[460px] lg:grid-cols-[minmax(0,1fr)_300px]">
      <div
        ref={stage}
        className={`flex min-h-0 flex-col overflow-hidden bg-glass ${full ? `fixed inset-0 z-50 border-4 ${tone}` : `rounded-lg border-2 ${tone} max-lg:min-h-[70svh]`}`}
      >
        <div className="relative min-h-0 flex-1 overflow-y-auto bg-black">
          <video ref={video} muted playsInline className={`absolute inset-0 size-full -scale-x-100 object-contain ${running ? "" : "invisible"}`} />
          <canvas ref={canvas} className={`absolute inset-0 size-full -scale-x-100 object-contain ${running ? "" : "invisible"}`} />
          {!running && !fallen && (
            <div className="grid min-h-full justify-items-start gap-4 p-6 [align-content:safe_center] sm:p-12 lg:absolute lg:inset-0 lg:overflow-y-auto">
              <h3 className="max-w-[18ch] text-3xl font-bold tracking-tight text-balance sm:text-5xl">Watch {first} at home for falls.</h3>
              <p className="max-w-[52ch] text-lg text-chalk-dim">
                Video is analysed on this device and never uploaded. Only a fall alert reaches the care team.
              </p>
              <label className="flex items-start gap-3 text-lg">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-5 accent-chalk" />
                <span>{patientName} agreed to camera fall detection at home.</span>
              </label>
              <button
                onClick={start}
                disabled={!consent}
                className="rounded-md bg-chalk px-6 py-3 text-lg font-bold text-glass hover:bg-white active:scale-[0.97] disabled:opacity-40"
              >
                Start the camera
              </button>
              <p className="max-w-[52ch] text-chalk-dim">
                {consent ? "Place the camera about 2 to 3 metres away, so it sees the whole body and some floor." : "Tick the box to turn the camera on."}
              </p>
              {error && (
                <p role="alert" className="max-w-[60ch] font-bold text-mred">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 ${fallen ? "bg-mred text-glass" : "bg-panel"}`}>
          <div role="status" className="min-w-0">
            <p className={`font-bold tracking-tight text-balance ${full ? "text-3xl sm:text-5xl" : "text-2xl"} ${!fallen && (state === "down" || state === "lost") ? "text-mamber" : ""}`}>
              {fallen ? `Possible fall. Call ${first} now.` : STATUS[state]}
            </p>
            <p className={`mt-0.5 ${fallen ? "" : "text-chalk-dim"}`}>
              {fallen
                ? `Care team alerted at ${alertAt}.`
                : running && tooClose && state === "ok"
                  ? "Too close to judge a fall. Step back until your head and knees are in the picture."
                  : running
                    ? `${patientName}, home camera`
                    : "Nothing is being recorded."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {fallen && (
              <>
                <button
                  onClick={() => {
                    if (full) toggleFull();
                    onOpenQueue();
                  }}
                  className="rounded-md bg-glass px-4 py-2.5 font-bold text-chalk hover:bg-panel-2"
                >
                  Open the alert
                </button>
                <button onClick={() => setAlertAt(null)} className="rounded-md border border-glass px-4 py-2.5 font-bold hover:bg-glass/10">
                  Keep watching
                </button>
              </>
            )}
            {running && !fallen && (
              <button
                onClick={() => {
                  halt();
                  setState("off");
                }}
                className="rounded-md border border-tape px-4 py-2.5 font-bold hover:bg-panel-2"
              >
                Stop camera
              </button>
            )}
            <button
              onClick={toggleFull}
              aria-pressed={full}
              className={`rounded-md border px-4 py-2.5 font-bold ${fallen ? "border-glass hover:bg-glass/10" : "border-tape hover:bg-panel-2"}`}
            >
              {full ? "Exit full screen" : "Full screen"}
            </button>
          </div>
        </div>
      </div>

      <aside aria-label="Monitoring details" className="flex min-h-0 flex-col gap-6 lg:overflow-y-auto">
        {children}
        <div>
          <h3 className="font-bold">Camera log</h3>
          {log.length === 0 ? (
            <p className="mt-2 text-chalk-dim">Changes show here once the camera is on.</p>
          ) : (
            <ol className="mt-2 divide-y divide-tape border-y border-tape">
              {log.map((l, i) => (
                <li key={log.length - i} className="flex gap-3 py-2 text-[15px]">
                  <span className="shrink-0 tabular-nums text-chalk-dim">{l.at}</span>
                  <span className={l.state === "fall" ? "text-mred" : l.state === "down" || l.state === "lost" ? "text-mamber" : ""}>{STATUS[l.state]}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>
          <button onClick={raise} disabled={!consent} className="rounded-md border border-tape px-4 py-2 font-bold hover:bg-panel-2 disabled:opacity-40">
            Simulate a fall (demo)
          </button>
          {!consent && <p className="mt-2 text-sm text-chalk-dim">Needs the consent box ticked.</p>}
        </div>
      </aside>
    </div>
  );
}
