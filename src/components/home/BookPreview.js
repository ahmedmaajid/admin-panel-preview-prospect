"use client";

import { useId } from "react";

// Live planner cover, ported from the Colour Press previewer (SVG drawn with React).

// Placeholder colours from the previewer until the client sends real hex codes.
export const COLOURS = [
  { id: "forest", name: "Forest Green", hex: "#2F4034" },
  { id: "navy", name: "Midnight Navy", hex: "#252E40" },
  { id: "charcoal", name: "Charcoal", hex: "#3B3B3D" },
  { id: "pink", name: "Dusty Pink", hex: "#CDA7A0" },
  { id: "cream", name: "Cream", hex: "#E8DFCE" },
  { id: "terracotta", name: "Terracotta", hex: "#A8603F" },
];

export const FOILS = [
  { id: "Gold", stops: ["#B08A3E", "#D8BA72", "#F2E2AA"], ribbon: "#B8954A" },
  { id: "Rose gold", stops: ["#B06E5E", "#DAA593", "#F6D8CC"], ribbon: "#C48C80" },
  { id: "Silver", stops: ["#9A9FA4", "#CFD3D7", "#F6F7F8"], ribbon: "#A6AAAF" },
];

// Name styles. The client will supply 2-3 real fonts; these are stand-ins.
export const FONT_STYLES = {
  Classic: { family: 'var(--font-inter-tight), "Inter Tight", ui-sans-serif, system-ui, sans-serif', upper: true },
  Script: { family: "var(--font-parisienne), cursive", upper: false, scale: 1.5 },
  Modern: { family: "var(--font-switzer), ui-sans-serif, system-ui, sans-serif", upper: true },
};

// Name group y offset (base sits near the bottom of the cover)
const PLACEMENT_Y = { Bottom: 0, Centre: -80, Top: -300 };

/* ---------- line-art motifs (centred on 0,0), as SVG strings ---------- */
const P = (d, extra = "") => `<path d="${d}" ${extra}/>`;
const C = (x, y, r, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;
const L = (x1, y1, x2, y2) =>
  `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
const leaf = (x, y, rot, s = 1, flip = false) =>
  `<g transform="translate(${x} ${y}) ${flip ? "scale(-1 1)" : ""} rotate(${rot}) scale(${s})">` +
  P("M0 0 C10 -14 34 -18 48 -8 C34 2 12 6 0 0 Z") + P("M2 -1 L40 -8") + `</g>`;
const sparkle = (x, y, s) =>
  P(`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`);

function roots() {
  let out = "";
  const br = (x, y, ang, len, depth) => {
    if (depth === 0) return;
    const r = (ang * Math.PI) / 180;
    const x2 = x + Math.cos(r) * len, y2 = y + Math.sin(r) * len;
    const cx = x + Math.cos(r + 0.25) * len * 0.5, cy = y + Math.sin(r + 0.25) * len * 0.5;
    out += P(`M${x.toFixed(1)} ${y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    br(x2, y2, ang - 24, len * 0.7, depth - 1);
    br(x2, y2, ang + 22, len * 0.66, depth - 1);
  };
  br(0, -24, 90, 34, 5);
  return out;
}

const MOTIF_FNS = {
  hold: () =>
    P("M-74 -6 C-74 58 -36 92 0 92 C36 92 74 58 74 -6") +
    P("M-50 12 C-50 50 -26 70 0 70 C26 70 50 50 50 12") +
    C(0, -30, 20) + C(0, -30, 3) +
    L(0, -64, 0, -76) + L(-24, -56, -31, -65) + L(24, -56, 31, -65),
  verdure: () => {
    let s = P("M0 108 C-8 40 8 -30 0 -108");
    const pts = [[0, 78, 1], [0, 44, 0.95], [0, 10, 0.88], [0, -24, 0.8], [0, -56, 0.7], [0, -84, 0.56]];
    pts.forEach(([x, y, sc], i) => { s += leaf(x, y, -32, sc, i % 2 === 0); });
    return s + leaf(0, -106, -78, 0.42);
  },
  root: () =>
    P("M-92 -24 H92") + P("M0 -24 C-1 -44 1 -60 0 -78") +
    leaf(0, -60, -36, 0.55) + leaf(0, -72, -36, 0.45, true) + roots(),
  aurea: () => {
    let s = C(0, 0, 30) + C(0, 0, 92, 'stroke-width="0.8"') + C(0, 0, 4);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2, r2 = i % 2 ? 60 : 78;
      s += L(Math.cos(a) * 42, Math.sin(a) * 42, Math.cos(a) * r2, Math.sin(a) * r2);
    }
    return s;
  },
  calm: () => {
    let s = "";
    for (let i = 0; i < 5; i++) {
      const y = -64 + i * 32, amp = 8 - Math.abs(i - 2) * 2.2, w = 88 - Math.abs(i - 2) * 12;
      let d = `M${-w} ${y}`;
      for (let x = -w; x < w; x += 22) d += ` q11 ${i % 2 ? amp : -amp} 22 0`;
      s += P(d);
    }
    return s + C(0, -104, 6);
  },
  warmth: () =>
    C(0, 8, 50) + C(0, 8, 70, 'stroke-dasharray="1.5 7"') + C(0, 8, 92, 'stroke-width="0.8"') +
    P("M0 -38 C14 -16 24 0 24 16 A24 24 0 0 1 -24 16 C-24 0 -14 -16 0 -38 Z") +
    P("M0 -8 C6 2 10 10 10 18 A10 10 0 0 1 -10 18 C-10 10 -6 2 0 -8 Z"),
  nocturne: () =>
    `<g transform="translate(-6 -6) rotate(-24)">` + P("M0 -54 A54 54 0 0 0 0 54 A72 72 0 0 1 0 -54 Z") + `</g>` +
    sparkle(46, -58, 11) + sparkle(62, 22, 7) + sparkle(-58, 74, 8) + sparkle(30, 86, 5) +
    C(70, -16, 1.6) + C(-70, -66, 1.6) + C(14, -96, 1.6) + C(-34, 102, 1.4),
  rise: () => {
    let s = P("M-96 34 H96") + P("M-38 34 A38 38 0 0 1 38 34");
    for (let i = 1; i < 10; i++) {
      const a = Math.PI + (i / 10) * Math.PI, r2 = i % 2 ? 76 : 66;
      s += L(Math.cos(a) * 50, 34 + Math.sin(a) * 50, Math.cos(a) * r2, 34 + Math.sin(a) * r2);
    }
    return s + P("M-62 52 H62") + P("M-40 68 H40") + P("M-20 84 H20");
  },
  soft: () => {
    let s = C(0, 0, 66, 'stroke-width="0.8"') + C(0, 0, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      s += C((Math.cos(a) * 30).toFixed(1), (Math.sin(a) * 30).toFixed(1), 30);
    }
    return s;
  },
};

// Built once at module load, so server and client markup match.
export const MOTIFS = Object.fromEntries(Object.entries(MOTIF_FNS).map(([k, fn]) => [k, fn()]));

export const DESIGNS = [
  ["hold", "Hold"], ["verdure", "Verdure"], ["root", "Root"],
  ["aurea", "Aurea"], ["calm", "Calm"], ["warmth", "Warmth"],
  ["nocturne", "Nocturne"], ["rise", "Rise"], ["soft", "Soft"],
].map(([id, name]) => ({ id, name }));

/* ---------- colour helpers ---------- */
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160;
};

const ease = "0.6s cubic-bezier(.22,1,.36,1)";

export default function BookPreview({
  colour = "forest",
  design = "verdure",
  name = "",
  foil = "Gold",
  placement = "Bottom",
  fontStyle = "Classic",
  layoutLabel = "Weekly planner",
  cover = "hardcover",
  binding = "hardbound",
  spiralColour = "black",
  offWhite = false,
  band = false,
  ribbon = false,
  pages = "dotted",
  view = "cover",
  className = "",
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (s) => `${s}-${uid}`;
  const url = (s) => `url(#${id(s)})`;

  const c = COLOURS.find((x) => x.id === colour) ?? COLOURS[0];
  const d = DESIGNS.find((x) => x.id === design) ?? DESIGNS[1];
  const f = FOILS.find((x) => x.id === foil) ?? FOILS[0];
  const light = isLight(c.hex);
  const fs = light ? [shade(f.stops[0], -0.32), shade(f.stops[1], -0.36), shade(f.stops[2], -0.3)] : f.stops;
  const coverDark = shade(c.hex, -0.28);
  const bandCol = light ? shade(c.hex, -0.42) : shade(c.hex, -0.38);

  const soft = cover === "softcover";
  const spiral = String(binding || "").toLowerCase().includes("spiral");
  const wire = spiralColour === "white"
    ? ["#FFFFFF", "#E7E4DD", "#BDB9B0"]
    : ["#555555", "#1C1C1C", "#050505"];
  const edge = offWhite ? ["#EFEADF", "#E2DCCF"] : ["#FBFBF9", "#ECECE8"];

  // name / monogram
  const raw = name.trim();
  const letters = raw.replace(/[^\p{L}\p{N}]/gu, "");
  const mono = letters.length > 0 && letters.length <= 3;
  const style = FONT_STYLES[fontStyle] ?? FONT_STYLES.Classic;
  const text = mono ? letters : raw;
  const shown = style.upper ? text.toUpperCase() : text;
  const baseSize = (mono ? 21 : 19) * (style.scale ?? 1);
  // Rough fit without measuring the DOM: keep long names inside ~250 units.
  const est = shown.length * baseSize * (style.upper ? 0.68 : 0.5);
  const nameSize = est > 250 ? (baseSize * 250) / est : baseSize;
  const paper = offWhite ? "#F6F1E6" : "#FFFFFF";
  const patternFill = { dotted: url("pDots"), lined: url("pLines"), grid: url("pGrid") }[pages] ?? "none";
  const dy = PLACEMENT_Y[placement] ?? 0;

  const tr = { transition: `fill ${ease}, stop-color ${ease}, opacity ${ease}, transform ${ease}` };
  const stop = (o, col) => <stop offset={o} stopColor={col} style={tr} />;

  return (
    <div className={`relative aspect-square w-full ${className}`}>
    <svg
      viewBox="0 0 460 600"
      role="img"
      aria-label={`${d.name} ${layoutLabel.toLowerCase()} cover preview`}
      aria-hidden={view === "inside"}
      className="absolute inset-0 size-full origin-[20%_50%] overflow-visible"
      style={{ transition: `opacity ${ease}, transform 0.7s cubic-bezier(.22,1,.36,1)`, opacity: view === "inside" ? 0 : 1, transform: view === "inside" ? "perspective(1600px) rotateY(-24deg) scale(.96)" : "none" }}
    >
      <defs>
        <linearGradient id={id("foil")} gradientUnits="userSpaceOnUse" x1="80" y1="60" x2="400" y2="540">
          {stop(0, fs[0])}{stop(0.28, fs[1])}{stop(0.5, fs[2])}{stop(0.72, fs[1])}{stop(1, fs[0])}
        </linearGradient>
        <linearGradient id={id("foilM")} gradientUnits="userSpaceOnUse" x1="-110" y1="-120" x2="110" y2="120">
          {stop(0, fs[1])}{stop(0.35, fs[2])}{stop(0.65, fs[1])}{stop(1, fs[0])}
        </linearGradient>
        <linearGradient id={id("spine")} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".42" />
          <stop offset=".35" stopColor="#000" stopOpacity=".14" />
          <stop offset=".62" stopColor="#fff" stopOpacity=".10" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        <linearGradient id={id("sweep")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".10" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={soft ? ".08" : ".16"} />
        </linearGradient>
        <linearGradient id={id("bandShade")} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".30" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".10" />
          <stop offset="1" stopColor="#000" stopOpacity=".35" />
        </linearGradient>
        <linearGradient id={id("ribbonShade")} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".22" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".18" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        <linearGradient id={id("edge")} x1="0" x2="0" y1="0" y2="1">
          {stop(0, edge[0])}{stop(1, edge[1])}
        </linearGradient>
        <pattern id={id("lines")} width="3" height="3" patternUnits="userSpaceOnUse">
          <rect width="3" height="3" fill={url("edge")} />
          <rect y="0" width="3" height="1" fill="#000" opacity=".05" />
        </pattern>
        <filter id={id("linen")} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.25" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 -.18" />
        </filter>
        <clipPath id={id("clip")}>
          <path d="M58 30 H392 a10 10 0 0 1 10 10 V540 a10 10 0 0 1 -10 10 H58 a4 4 0 0 1 -4 -4 V34 a4 4 0 0 1 4 -4Z" />
        </clipPath>
      </defs>

      {/* back board + page block for thickness (softcover is thinner) */}
      <path
        d={soft ? "M58 32 H396 a8 8 0 0 1 8 8 V550 a8 8 0 0 1 -8 8 H58Z" : "M64 38 H398 a10 10 0 0 1 10 10 V548 a10 10 0 0 1 -10 10 H64Z"}
        fill={coverDark}
        style={tr}
      />
      <rect x="60" y="34" width={soft ? 338 : 342} height={soft ? 518 : 514} rx={soft ? 4 : 6} fill={url("lines")} />

      {/* front cover board */}
      <g clipPath={url("clip")}>
        <rect x="50" y="26" width="360" height="530" fill={c.hex} style={tr} />
        <rect x="50" y="26" width="360" height="530" filter={url("linen")} opacity=".55" />
        <rect x="50" y="26" width="360" height="530" fill={url("sweep")} />
        {/* hard bound spine and hinge crease (not on spiral) */}
        <g style={{ ...tr, opacity: spiral ? 0 : 1 }}>
          <rect x="54" y="26" width="38" height="530" fill={url("spine")} opacity={soft ? 0.6 : 1} />
          <line x1="95" y1="26" x2="95" y2="556" stroke="#000" strokeOpacity={soft ? ".12" : ".22"} strokeWidth="1.4" />
          <line x1="97" y1="26" x2="97" y2="556" stroke="#fff" strokeOpacity=".10" strokeWidth="1" />
        </g>
        {/* punched holes for the spiral */}
        {spiral && (
          <g fill="#000" fillOpacity=".5">
            {Array.from({ length: 22 }, (_, i) => (
              <circle key={i} cx="70" cy={48 + i * 23.4} r="3.2" />
            ))}
          </g>
        )}
        <rect x="55" y="31" width="346" height="518" rx="8" fill="none" stroke="#fff" strokeOpacity=".07" />

        {/* motif */}
        <g
          key={d.id}
          transform="translate(246 300)"
          fill="none"
          stroke={url("foilM")}
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          dangerouslySetInnerHTML={{ __html: MOTIFS[d.id] }}
        />

        {/* foil type */}
        <g fill={url("foil")}>
          <text x="246" y="104" textAnchor="middle" style={{ fontFamily: FONT_STYLES.Classic.family, fontSize: 14, fontWeight: 500 }}>
            {layoutLabel}
          </text>
          <text x="246" y="162" textAnchor="middle" style={{ fontFamily: FONT_STYLES.Classic.family, fontSize: 46, fontWeight: 500 }}>
            {d.name}
          </text>
          <line x1="226" y1="452" x2="266" y2="452" stroke={url("foil")} strokeWidth="1" opacity={dy === 0 ? 1 : 0} style={tr} />
          <g style={{ ...tr, transform: `translateY(${dy}px)`, opacity: raw ? 1 : 0 }}>
            <circle cx="246" cy="497" r="27" fill="none" stroke={url("foil")} strokeWidth="1" style={{ ...tr, opacity: mono ? 1 : 0 }} />
            <text
              x="246"
              y={mono ? 506 : 503}
              textAnchor="middle"
              style={{ fontFamily: style.family, fontSize: nameSize, fontWeight: mono ? 600 : 500 }}
            >
              {shown}
            </text>
          </g>
        </g>

        {/* elastic band on cover */}
        <g style={{ ...tr, opacity: band ? 1 : 0 }}>
          <rect x="364" y="20" width="13" height="542" fill={bandCol} />
          <rect x="364" y="20" width="13" height="542" fill={url("bandShade")} />
        </g>
      </g>

      {/* spiral rings down the spine */}
      {spiral && (
        <g fill="none" strokeLinecap="round">
          <defs>
            <linearGradient id={id("wire")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={wire[0]} />
              <stop offset=".5" stopColor={wire[1]} />
              <stop offset="1" stopColor={wire[2]} />
            </linearGradient>
          </defs>
          {Array.from({ length: 22 }, (_, i) => {
            const y = 48 + i * 23.4;
            const d = `M70 ${y} C64 ${y - 9} 48 ${y - 10} 43 ${y - 2} C40 ${y + 4} 44 ${y + 8} 50 ${y + 7}`;
            return (
              <g key={i}>
                <path d={d} stroke="#000" strokeOpacity=".22" strokeWidth="3.6" transform="translate(1 1.5)" />
                <path d={d} stroke={url("wire")} strokeWidth="2.6" />
                <path d={d} stroke="#fff" strokeOpacity=".55" strokeWidth=".7" transform="translate(0 -.6)" />
              </g>
            );
          })}
        </g>
      )}

      {/* band wraps over top/bottom edges */}
      <g style={{ ...tr, opacity: band ? 1 : 0 }}>
        <rect x="364" y="24" width="13" height="10" rx="2" fill={bandCol} />
        <rect x="364" y="548" width="13" height="12" rx="2" fill={bandCol} />
        <rect x="364" y="548" width="13" height="12" rx="2" fill="#000" opacity=".25" />
      </g>

      {/* ribbon bookmark */}
      <g style={{ ...tr, opacity: ribbon ? 1 : 0, transform: ribbon ? "none" : "translateY(-14px)" }}>
        <path d="M136 548 L148 548 L151 592 L142 584 L133 594 Z" fill={f.ribbon} style={tr} />
        <path d="M136 548 L148 548 L151 592 L142 584 L133 594 Z" fill={url("ribbonShade")} />
      </g>
    </svg>

      {/* ---------- open inside spread ---------- */}
      <svg
        viewBox="0 0 840 600"
        role="img"
        aria-label={`Open planner, ${pages} ${offWhite ? "off-white" : "white"} pages`}
        aria-hidden={view !== "inside"}
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
        style={{ transition: `opacity ${ease}, transform 0.7s cubic-bezier(.22,1,.36,1)`, opacity: view === "inside" ? 1 : 0, transform: view === "inside" ? "none" : "perspective(1600px) scale(.94) rotateY(10deg)" }}
      >
        <defs>
          <pattern id={id("pDots")} width="16" height="16" patternUnits="userSpaceOnUse" x="6" y="6">
            <circle cx="8" cy="8" r="1.1" fill="#3a352d" fillOpacity=".38" />
          </pattern>
          <pattern id={id("pLines")} width="20" height="20" patternUnits="userSpaceOnUse" y="4">
            <line x1="0" y1="19.5" x2="20" y2="19.5" stroke="#3a352d" strokeOpacity=".22" strokeWidth=".8" />
          </pattern>
          <pattern id={id("pGrid")} width="14" height="14" patternUnits="userSpaceOnUse" x="3" y="3">
            <path d="M14 0 V14 M0 14 H14" fill="none" stroke="#3a352d" strokeOpacity=".16" strokeWidth=".7" />
          </pattern>
          <linearGradient id={id("gutterL")} x1="0" x2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset=".75" stopColor="#000" stopOpacity=".04" />
            <stop offset="1" stopColor="#000" stopOpacity=".20" />
          </linearGradient>
          <linearGradient id={id("gutterR")} x1="1" x2="0">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset=".75" stopColor="#000" stopOpacity=".04" />
            <stop offset="1" stopColor="#000" stopOpacity=".20" />
          </linearGradient>
        </defs>
        {/* open boards */}
        <rect x="28" y="34" width="784" height="522" rx="9" fill={c.hex} style={tr} />
        <rect x="28" y="34" width="784" height="522" rx="9" filter={url("linen")} opacity=".5" />
        {/* page stacks */}
        <path d="M44 48 H418 V544 H44 Z" fill={offWhite ? "#E6E0D3" : "#E9E9E5"} style={tr} />
        <path d="M422 48 H796 V544 H422 Z" fill={offWhite ? "#E6E0D3" : "#E9E9E5"} style={tr} />
        {/* pages: premium off-white vs white */}
        <path d="M48 44 H418 V540 H48 Z" fill={paper} style={tr} />
        <path d="M422 44 H792 V540 H422 Z" fill={paper} style={tr} />
        {/* page pattern */}
        {patternFill !== "none" && (
          <g key={pages}>
            <rect x="76" y="112" width="314" height="400" fill={patternFill} />
            <rect x="450" y="112" width="314" height="400" fill={patternFill} />
          </g>
        )}
        <text x="76" y="86" style={{ fontFamily: FONT_STYLES.Classic.family, fontSize: 16, fontWeight: 500 }} fill="#5b554b">Today, I am grateful for…</text>
        <text x="764" y="86" textAnchor="end" style={{ fontFamily: FONT_STYLES.Classic.family, fontSize: 11 }} fill="#9a948a">Date ______ / ______</text>
        <text x="233" y="530" textAnchor="middle" style={{ fontFamily: FONT_STYLES.Classic.family, fontSize: 11 }} fill="#a09a90">12</text>
        <text x="607" y="530" textAnchor="middle" style={{ fontFamily: FONT_STYLES.Classic.family, fontSize: 11 }} fill="#a09a90">13</text>
        {/* gutter */}
        <rect x="350" y="44" width="68" height="496" fill={url("gutterL")} />
        <rect x="422" y="44" width="68" height="496" fill={url("gutterR")} />
        <line x1="420" y1="40" x2="420" y2="544" stroke="#000" strokeOpacity=".18" />
        {/* ribbon across right page */}
        <g style={{ ...tr, opacity: ribbon ? 1 : 0 }}>
          <path d="M423 40 C 452 200, 486 380, 514 588 L 507 580 L 502 591 C 476 392, 443 206, 416 42 Z" fill={f.ribbon} style={tr} />
          <path d="M423 40 C 452 200, 486 380, 514 588 L 507 580 L 502 591 C 476 392, 443 206, 416 42 Z" fill={url("ribbonShade")} />
        </g>
        {/* band resting on back board */}
        <g style={{ ...tr, opacity: band ? 1 : 0 }}>
          <rect x="798" y="28" width="11" height="534" rx="2" fill={bandCol} />
          <rect x="798" y="28" width="11" height="534" rx="2" fill={url("bandShade")} />
        </g>
      </svg>
    </div>
  );
}
