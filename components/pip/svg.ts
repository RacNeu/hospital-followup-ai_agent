/* eslint-disable @typescript-eslint/ban-ts-comment, @typescript-eslint/no-unused-expressions */
// @ts-nocheck -- drawing code: every value is a number from moves.ts going straight into an SVG attribute
// Pip as one jointed SVG. Every move eases from wherever Pip is now, so moves can interrupt each other.
import { MOVES, REST } from "@/lib/pip/moves";

const NS = "http://www.w3.org/2000/svg";
let uid = 0;
const S = Math.sin;
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
const GLASSES = `<g fill="none" stroke="#17384A" stroke-width="6.5" stroke-linecap="round"><circle cx="154" cy="185" r="34" fill="#fff" fill-opacity=".2"/><circle cx="246" cy="185" r="34" fill="#fff" fill-opacity=".2"/><path d="M188 181Q200 173 212 181M120 181L92 173M280 181L308 173"/><path d="M134 170Q141 160 151 158M226 170Q233 160 243 158" stroke="#fff" stroke-width="4.5" stroke-opacity=".9"/></g>`;
const BODY = "M200 120C211 94 254 79 296 96C344 117 357 182 342 243C328 302 282 358 200 358C118 358 72 302 58 243C43 182 56 117 104 96C146 79 189 94 200 120Z";

export class PipSvg {
  dir: 1 | -1 = 1;
  constructor(host, { move = "idle", glasses = false } = {}) {
    const id = "pip" + ++uid, u = (n) => `url(#${id}${n})`;
    this.seed = uid;
    this.s = { ...REST }; this.t0 = performance.now() / 1000; this.move = move; this.dir = 1; this.blinkAt = 2;
    host.innerHTML = `<svg viewBox="0 0 400 440" aria-hidden="true" style="overflow:visible;display:block;width:100%">
    <defs>
      <radialGradient id="${id}w" cx=".36" cy=".24" r=".86"><stop offset="0" stop-color="#fff"/><stop offset=".42" stop-color="#EEF9F5"/><stop offset=".76" stop-color="#CBE9E1"/><stop offset="1" stop-color="#A3D2C9"/></radialGradient>
      <linearGradient id="${id}t" x1=".1" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#86CFC2"/><stop offset=".5" stop-color="#5DB2AA"/><stop offset="1" stop-color="#388A8B"/></linearGradient>
      <radialGradient id="${id}sh" cx=".42" cy=".36" r=".64"><stop offset=".62" stop-color="#1F6670" stop-opacity="0"/><stop offset="1" stop-color="#1F6670" stop-opacity=".34"/></radialGradient>
      <radialGradient id="${id}hl"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}bl"><stop offset="0" stop-color="#FF8F86" stop-opacity=".85"/><stop offset=".5" stop-color="#FF9E94" stop-opacity=".48"/><stop offset="1" stop-color="#FFA79C" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}ey" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#2E4550"/><stop offset=".55" stop-color="#132029"/><stop offset="1" stop-color="#0A1218"/></radialGradient>
      <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2=".9"><stop offset="0" stop-color="#F9FEFC"/><stop offset=".55" stop-color="#D3EDE6"/><stop offset="1" stop-color="#9ECFC6"/></linearGradient>
      <linearGradient id="${id}sk" gradientUnits="userSpaceOnUse" x1="0" y1="346" x2="0" y2="392"><stop offset="0" stop-color="#CFA892"/><stop offset=".45" stop-color="#F3D8C6"/><stop offset="1" stop-color="#FBE9DD"/></linearGradient>
      <linearGradient id="${id}lf" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#3C8F62"/><stop offset=".55" stop-color="#62B47C"/><stop offset="1" stop-color="#A2DBA0"/></linearGradient>
      <radialGradient id="${id}g"><stop offset="0" stop-color="#1B5560" stop-opacity=".34"/><stop offset=".6" stop-color="#1B5560" stop-opacity=".13"/><stop offset="1" stop-color="#1B5560" stop-opacity="0"/></radialGradient>
      <clipPath id="${id}c"><path d="${BODY}"/></clipPath>
    </defs>
    <ellipse data-k="ground" cx="200" cy="408" rx="140" ry="17" fill="${u("g")}"/>
    <g data-k="all">
      <g data-k="legL"></g><g data-k="legR"></g>
      <g data-k="root">
        <g data-k="armBack"></g>
        <g data-k="leaf"><path d="M199 122C196 102 199 88 206 74" fill="none" stroke="#3F8F63" stroke-width="8" stroke-linecap="round"/>
          <path d="M204 80C198 38 240 8 294 18C292 68 250 100 204 80Z" fill="${u("lf")}"/><path d="M208 77C234 64 258 46 284 24" fill="none" stroke="#E2F6DA" stroke-opacity=".65" stroke-width="3" stroke-linecap="round"/>
          <path d="M202 86C180 90 163 77 159 57C184 53 202 64 202 86Z" fill="${u("lf")}"/></g>
        <path d="${BODY}" fill="${u("w")}"/>
        <g clip-path="url(#${id}c)">
          <g data-k="pants"><path d="M20 226C86 232 132 258 200 258C268 258 314 232 380 226V380H20Z" fill="${u("t")}"/><path d="M20 226C86 232 132 258 200 258C268 258 314 232 380 226" fill="none" stroke="#B9E6DC" stroke-width="3.5" stroke-opacity=".75"/></g>
          <rect x="40" y="70" width="320" height="300" fill="${u("sh")}"/>
          <ellipse cx="132" cy="134" rx="54" ry="32" transform="rotate(-32 132 134)" fill="${u("hl")}"/>
        </g>
        <path d="M176 112C186 128 214 128 224 112C214 120 186 120 176 112Z" fill="#7DB9AE" opacity=".55"/>
        <g data-k="badge"><path d="M200 272L230 296C233 299 231 303 227 303H224V324C224 327 222 329 219 329H181C178 329 176 327 176 324V303H173C169 303 167 299 170 296Z" fill="#2F7B7E" opacity=".35" transform="translate(2 4)"/><path d="M200 270L230 295C233 298 231 302 227 302H224V323C224 326 222 328 219 328H181C178 328 176 326 176 323V302H173C169 302 167 298 170 295Z" fill="#FCFFFE"/><path d="M193 328V312C193 303 207 303 207 312V328Z" fill="#8CCFC0"/></g>
        <g data-k="face">
          <ellipse data-k="bL" cx="114" cy="215" rx="30" ry="20" fill="${u("bl")}"/><ellipse data-k="bR" cx="286" cy="215" rx="30" ry="20" fill="${u("bl")}"/>
          <g data-k="eyes">${[154, 246].map((x) => `<g data-eye="${x}"><ellipse cx="${x}" cy="184" rx="17.5" ry="22.5" fill="${u("ey")}"/><g data-k="gl"><ellipse cx="${x - 5}" cy="175" rx="6.4" ry="7.6" fill="#fff"/><circle cx="${x + 6.5}" cy="193" r="3.2" fill="#fff" opacity=".85"/></g></g>`).join("")}</g>
          <g data-k="arcs" fill="none" stroke="#132029" stroke-width="6.5" stroke-linecap="round"><path d="M137 189Q154 169 171 189"/><path d="M229 189Q246 169 263 189"/></g>
          ${glasses ? GLASSES : ""}<path data-k="mouth" stroke="#132029" stroke-linejoin="round" stroke-linecap="round"/><path data-k="tongue" fill="#FF7F78"/>
        </g>
        <g data-k="armL"></g><g data-k="armR"></g>
      </g>
      <g data-k="feet"></g>
    </g>
    <g data-k="fx"></g></svg>`;
    this.svg = host.firstElementChild; this.k = {};
    this.svg.querySelectorAll("[data-k]").forEach((e) => (this.k[e.dataset.k] = e));
    this.eyes = [...this.svg.querySelectorAll("[data-eye]")]; this.gl = [...this.svg.querySelectorAll('[data-k="gl"]')];
    const arm = "M-15 -2C-20 16 -27 36 -24 54C-20 76 18 78 24 56C28 38 20 16 14 -3C9 -17 -10 -17 -15 -2Z";
    for (const a of ["armL", "armR"]) { el("path", { d: arm, fill: "#2A7378", opacity: 0.13, transform: "translate(1.5 4)" }, this.k[a]); el("path", { d: arm, fill: u("a") }, this.k[a]); }
    for (const a of ["legL", "legR"]) { this.k[a].l = el("path", { fill: "none", stroke: u("sk"), "stroke-width": 46, "stroke-linecap": "round" }, this.k[a]); this.k[a].f = el("ellipse", { rx: 34, ry: 19, fill: u("a") }, this.k[a]); }
    this.k.ff = [-1, 1].map((s) => { const g = el("g", {}, this.k.feet); el("ellipse", { cx: 200 + s * 54, cy: 388, rx: 33, ry: 29, fill: u("a") }, g); el("ellipse", { cx: 200 + s * 54, cy: 391, rx: 17, ry: 14, fill: "#F5DCCB", opacity: 0.9 }, g); return g; });
    this.fx = {}; this.buildFx(); this.s = { ...REST, ...MOVES[move](0.6) }; this.draw(0.6, true);
  }
  buildFx() {
    const g = this.k.fx, mk = (n, html) => { const e = el("g", { opacity: 0 }, g); e.innerHTML = html; this.fx[n] = e; };
    mk("think", `<circle cx="318" cy="92" r="6" fill="#fff" stroke="#BFE0D9" stroke-width="2.5"/><circle cx="336" cy="68" r="10" fill="#fff" stroke="#BFE0D9" stroke-width="2.5"/><path d="M340 34C328 8 362 -10 378 6C398 -12 428 8 414 30C422 52 390 60 378 48C362 60 340 52 340 34Z" fill="#fff" stroke="#BFE0D9" stroke-width="2.5"/>${[362, 379, 396].map((x) => `<circle data-dot cx="${x}" cy="28" r="4.6" fill="#367F83"/>`).join("")}`);
    mk("comfort", `<path d="M0 8C-14 -9 -35 8 0 32C35 8 14 -9 0 8Z" fill="#F29A92"/>`);
    mk("listen", [0, 1, 2].map((i) => `<path data-arc d="M${398 + i * 17} ${150 - i * 9}Q${411 + i * 21} 174 ${398 + i * 17} ${198 + i * 9}" fill="none" stroke="#5DB2AA" stroke-width="6" stroke-linecap="round"/>`).join(""));
    mk("run", [0, 1, 2].map((i) => `<path data-line d="M${8 - i * 12} ${214 + i * 52}H${-66 - i * 14}" stroke="#8CCFC0" stroke-width="7" stroke-linecap="round"/>`).join(""));
    const col = ["#F2B45E", "#F29A92", "#5DB2AA", "#A2DBA0", "#7FB4DA"];
    mk("celebrate", Array.from({ length: 16 }, (_, i) => `<rect data-c x="-6" y="-3.5" width="12" height="7" rx="2.5" fill="${col[i % 5]}"/>`).join(""));
  }
  /** still: jump to the pose and stay there (reduced motion, or animation turned off) */
  set(move, still = false) { if (move === this.move && !still) return; this.move = move; this.t0 = performance.now() / 1000; this.blinkAt = 2; if (still) { this.s = { ...REST, ...MOVES[move](0.6) }; this.draw(0.6, true); } }
  tick(now, dt) {
    const t = now - this.t0, goal = { ...REST, ...MOVES[this.move](t) };
    const fast = this.move === "run" || this.move === "celebrate" ? 24 : 13;
    for (const k in REST) this.s[k] += (goal[k] - this.s[k]) * (1 - Math.exp(-dt * (k === "sit" || k === "turn" || k === "hug" ? 8 : fast)));
    this.draw(t);
  }
  draw(t, still) {
    const s = this.s, k = this.k, d = this.dir, at = (e, v) => e.setAttribute("transform", v), face = (s.turn * 27 + s.look * 15) * d;
    const sitY = s.sit * 33, sx = 1 - s.squash, sy = 1 + s.squash;
    at(k.all, `translate(0 ${s.y.toFixed(2)})`);
    at(k.root, `translate(200 ${384 + sitY}) rotate(${((s.lean + 0) * d + s.tilt).toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(-200 -384)`);
    k.ground.setAttribute("rx", 140 + s.y * 0.9); k.ground.setAttribute("opacity", Math.max(0.3, 1 + s.y / 90));
    at(k.leaf, `rotate(${(s.leaf * d).toFixed(2)} 200 120)`);
    at(k.face, `translate(${face.toFixed(2)} ${(s.sit * 4).toFixed(2)}) translate(200 0) scale(${(1 - Math.abs(s.turn) * 0.1).toFixed(3)} 1) translate(-200 0)`);
    at(k.badge, `translate(${(face * 1.05).toFixed(2)} 0) translate(200 0) scale(${(1 - Math.abs(s.turn) * 0.16).toFixed(3)} 1) translate(-200 0)`); k.badge.setAttribute("opacity", 1);
    // blink
    let open = 1; if (!still) { const b = t - this.blinkAt; if (b > 0) { open = b < 0.16 ? Math.abs(b / 0.08 - 1) : 1; if (b > 0.16) this.blinkAt = t + 2.2 + ((this.seed * 7.3 + t * 3.1) % 2.6); } if (b < -6) this.blinkAt = t + 1.5; }
    const ez = Math.max(0.06, open * (1 - s.happy));
    this.eyes.forEach((e) => { const x = +e.dataset.eye; at(e, `translate(${x + (s.px * d || 0)} ${184 + s.py}) scale(1 ${ez.toFixed(3)}) translate(${-x} -184)`); e.setAttribute("opacity", s.happy > 0.6 ? 0 : 1); });
    k.arcs.setAttribute("opacity", s.happy > 0.6 ? 1 : 0);
    k.bL.setAttribute("opacity", s.blush); k.bR.setAttribute("opacity", s.blush);
    // mouth: top curve and bottom curve; closes into a smile line
    const w = s.mw, y = 209, top = y + s.smile * 0.35, o = Math.max(0, s.mo);
    k.mouth.setAttribute("d", o > 3 ? `M${200 - w} ${y}Q200 ${top + 3} ${200 + w} ${y}C${200 + w} ${y + o * 1.25} ${200 + w * 0.5} ${y + o * 1.5} 200 ${y + o * 1.5}C${200 - w * 0.5} ${y + o * 1.5} ${200 - w} ${y + o * 1.25} ${200 - w} ${y}Z` : `M${200 - w} ${y}Q200 ${y + s.smile * 1.9} ${200 + w} ${y}`);
    k.mouth.setAttribute("fill", o > 3 ? "#5B1F2A" : "none"); k.mouth.setAttribute("stroke-width", o > 3 ? 3.5 : 5.5);
    k.tongue.setAttribute("d", o > 8 ? `M${200 - w * 0.55} ${y + o * 1.28}Q200 ${y + o * 0.62} ${200 + w * 0.55} ${y + o * 1.28}Q200 ${y + o * 1.62} ${200 - w * 0.55} ${y + o * 1.28}Z` : "");
    // arms: hug folds them over the tummy
    const h = s.hug, half = this.move === "think";
    const aL = s.aL + (half ? 0 : h * -78), aR = s.aR + (half ? h * 2 * 136 : h * 78);
    at(k.armL, `translate(${68 + (half ? 0 : h * 22)} ${234 + (half ? 0 : h * 28)}) rotate(${aL.toFixed(2)})`);
    at(k.armR, `translate(${332 - h * (half ? 44 : 22)} ${234 + h * (half ? 54 : 28)}) rotate(${aR.toFixed(2)})`);
    // the far arm tucks behind the body while Pip is turned
    const turned = s.turn > 0.45;
    if (turned !== this.tucked || this.tuckDir !== d) { this.tucked = turned; this.tuckDir = d; k.root.append(k.armL, k.armR); if (turned) k.armBack.append(d > 0 ? k.armR : k.armL); }
    // legs
    [["legL", 156, s.lx, s.ly, 0], ["legR", 244, s.rx, s.ry, 1]].forEach(([n, x, dx, dy]) => {
      const hx = x + (200 - x) * 0.25 * s.turn, fx = hx + dx * d, fy = 394 - dy; const g = k[n];
      g.l.setAttribute("d", `M${hx} ${340 + sitY}L${fx} ${fy - 12}`); g.f.setAttribute("cx", fx + s.turn * 8 * d); g.f.setAttribute("cy", fy); g.setAttribute("opacity", s.sit > 0.5 ? 0 : 1);
    });
    k.ff.forEach((g) => { g.setAttribute("opacity", s.sit > 0.5 ? 1 : 0); at(g, `translate(0 ${6 - s.sit * 6})`); });
    // extras
    for (const n in this.fx) { const e = this.fx[n], on = n === this.move; e.o = (e.o || 0) + ((on ? 1 : 0) - (e.o || 0)) * (still ? 1 : 0.14); e.setAttribute("opacity", e.o < 0.02 ? 0 : e.o.toFixed(2)); }
    if (this.move === "think") this.fx.think.querySelectorAll("[data-dot]").forEach((c, i) => c.setAttribute("cy", 28 - Math.max(0, S(t * 4 - i * 0.7)) * 6));
    if (this.move === "listen") this.fx.listen.querySelectorAll("[data-arc]").forEach((c, i) => c.setAttribute("opacity", (0.25 + 0.75 * Math.max(0, S(t * 4 - i * 0.8))).toFixed(2)));
    if (this.move === "run") { at(this.fx.run, d < 0 ? "translate(400 0) scale(-1 1)" : ""); this.fx.run.querySelectorAll("[data-line]").forEach((c, i) => c.setAttribute("opacity", (0.3 + 0.7 * Math.abs(S(t * 9 + i * 1.3))).toFixed(2))); }
    if (this.move === "comfort") at(this.fx.comfort, `translate(${340 + S(t * 1.3) * 5} ${96 - S(t * 1.5) * 8}) scale(${(1 + S(t * 3) * 0.05).toFixed(3)})`);
    if (this.move === "celebrate") this.fx.celebrate.querySelectorAll("[data-c]").forEach((c, i) => { const q = (t * 0.55 + i / 16) % 1, a = (i * 137.5 * Math.PI) / 180; at(c, `translate(${200 + Math.cos(a) * (120 + q * 130)} ${150 + S(a) * 70 - 120 * q + 300 * q * q}) rotate(${i * 40 + t * 190})`); c.setAttribute("opacity", (1 - q) * 0.95); });
  }
  dispose() { this.svg.remove(); }
}
