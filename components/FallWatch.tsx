"use client";
import { useEffect, useRef, useState } from "react";
import { FallDetector, type FallState } from "@/lib/fall";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

const STATUS: Record<FallState | "loading" | "off", string> = {
  off: "Camera off",
  loading: "Starting camera and body tracking…",
  none: "Watching. No one in view.",
  ok: "Watching. All normal.",
  down: "Person on the floor. Waiting a few seconds before alerting…",
  fall: "Possible fall. Care team alerted.",
};

/** Webcam fall detection. Video is processed in this browser only; nothing but the alert leaves the device. */
export function FallWatch({ patientName, onFall }: { patientName: string; onFall: () => void }) {
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<FallState | "loading" | "off">("off");
  const [error, setError] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef<(() => void) | null>(null);
  const onFallRef = useRef(onFall);
  onFallRef.current = onFall;

  useEffect(() => () => stop.current?.(), []);

  async function start() {
    setError(null);
    setState("loading");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
      const v = video.current!;
      v.srcObject = stream;
      await v.play();
      const { FilesetResolver, PoseLandmarker, DrawingUtils } = await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks(WASM);
      const landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
      });
      const ctx = canvas.current!.getContext("2d")!;
      const draw = new DrawingUtils(ctx);
      const detector = new FallDetector({ holdMs: 3000 });
      let raf = 0;
      let last = "";
      const loop = () => {
        if (v.readyState >= 2) {
          const now = performance.now();
          const res = landmarker.detectForVideo(v, now);
          const pts = res.landmarks[0] ?? null;
          ctx.clearRect(0, 0, canvas.current!.width, canvas.current!.height);
          if (pts) {
            draw.drawConnectors(pts, PoseLandmarker.POSE_CONNECTIONS, { color: "#ffffff", lineWidth: 3 });
            draw.drawLandmarks(pts, { color: "#1f5f8b", radius: 3 });
          }
          const s = detector.update(now, pts);
          if (s === "fall") onFallRef.current();
          // keep "fall" on screen until the person is upright again
          const shown = s === "fall" || (last === "fall" && s === "down") ? "fall" : s;
          if (shown !== last) setState((last = shown));
        }
        raf = requestAnimationFrame(loop);
      };
      loop();
      stop.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        landmarker.close();
      };
    } catch (e) {
      setState("off");
      setError(e instanceof Error ? `Could not start the camera: ${e.message}` : "Could not start the camera.");
    }
  }

  const running = state !== "off";
  return (
    <div className="mt-6 rounded-lg border border-tape bg-panel p-4">
      <h2 className="text-lg font-bold">Home fall watch</h2>
      <p className="mt-1 text-sm text-chalk-dim">
        Video is analysed on this device and never uploaded. Only a fall alert reaches the care team.
      </p>

      <label className="mt-3 flex items-start gap-2 text-sm">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} disabled={running} className="mt-1 size-4 accent-mgreen" />
        <span>{patientName} agreed to camera fall detection at home.</span>
      </label>

      <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-md bg-glass">
        <video ref={video} muted playsInline className="absolute inset-0 size-full -scale-x-100 object-cover" />
        <canvas ref={canvas} width={640} height={480} className="absolute inset-0 size-full -scale-x-100" />
        {!running && <p className="absolute inset-0 grid place-items-center p-4 text-center text-chalk-dim">Camera off</p>}
      </div>

      <p
        role="status"
        className={`mt-2 font-bold ${state === "fall" ? "text-mred" : state === "down" ? "text-mamber" : "text-chalk-dim"}`}
      >
        {STATUS[state]}
      </p>
      {error && <p className="mt-1 text-sm text-mred">{error}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        {running ? (
          <button
            onClick={() => {
              stop.current?.();
              stop.current = null;
              setState("off");
            }}
            className="rounded-md border border-tape px-4 hover:bg-panel-2 py-2 font-bold"
          >
            Stop camera
          </button>
        ) : (
          <button onClick={start} disabled={!consent} className="rounded-md bg-chalk px-4 py-2 font-bold text-glass hover:bg-white disabled:opacity-40">
            Start fall watch
          </button>
        )}
        <button onClick={() => onFallRef.current()} disabled={!consent} className="rounded-md border border-tape px-4 hover:bg-panel-2 py-2 text-sm disabled:opacity-40">
          Simulate a fall (demo)
        </button>
      </div>
    </div>
  );
}
