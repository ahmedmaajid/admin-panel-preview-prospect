// Brand type block under the hero: full-width headline, a small labels row, and
// script "Colour" crossed by a regular sans "Press" with a long swash.
// Reuses TypeArt's fonts and its one-time draw-in (TypeArtReveal + .ta classes).

import TypeArtReveal from "./TypeArtReveal";

const INK = "#111";
const BG = "var(--color-bg)";
const script = { fontFamily: "var(--font-script)", fill: INK };
const sans = { fontFamily: "var(--font-sans)", fontWeight: 400, fill: INK };
const line = { fill: "none", stroke: INK, strokeLinecap: "round" };
const halo = { stroke: BG, paintOrder: "stroke", strokeLinejoin: "round" };

function Plus() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-3 size-3 md:size-4">
      <path d="M0 8h16M8 0v16" stroke={INK} strokeWidth="1.2" />
    </svg>
  );
}

function Label({ children }) {
  return (
    <span className="inline-flex h-6 items-center rounded-full border border-[#111] px-2.5 text-[9px] leading-none whitespace-nowrap md:h-7 md:px-3.5 md:text-[11px]">
      {children}
    </span>
  );
}

export default function BrandType() {
  const swash =
    "M300 330 C 120 420, 40 560, 230 590 C 430 622, 640 520, 820 470 C 980 425, 1110 450, 1150 520";
  const colour = { x: 120, y: 360, fontSize: 330, transform: "rotate(-6 420 300)" };
  // Mobile: script runs up from lower left over a vertical "Press".
  const mSwash =
    "M150 470 C 40 600, 120 720, 330 690 C 470 670, 560 600, 545 520 C 530 440, 420 450, 410 510 C 400 570, 500 590, 590 545";
  const mColour = { fontSize: 210, transform: "translate(30 560) rotate(-34)" };

  return (
    <TypeArtReveal
      aria-labelledby="brandtype-title"
      className="ta w-full overflow-hidden bg-bg px-[clamp(12px,2vw,32px)] pt-[clamp(28px,4vw,64px)] pb-[clamp(40px,6vw,96px)] text-[#111]"
    >
      {/* <h2
        id="brandtype-title"
        className="font-tight text-[8.3vw] leading-[0.9] font-normal whitespace-nowrap uppercase text-center"
      >
        Made to be written in
      </h2> */}

      {/* Labels row removed (all sizes)
      <div className="mt-[clamp(14px,2vw,28px)] grid grid-cols-[1fr_auto_1fr] items-start gap-3 font-montreal text-[9px] leading-[1.3] md:text-[11px]">
        <div className="flex flex-col items-start">
          <Label>Personalised</Label>
          <Plus />
        </div>
        <p className="pt-1 text-center">
          Paper made for
          <br />
          your every day
        </p>
        <div className="flex flex-col items-end">
          <Label>Made to order</Label>
          <Plus />
        </div>
      </div>
      */}

      <svg
        viewBox="0 70 1200 560"
        role="img"
        aria-label="Colour Press"
        className="mx-auto mt-[clamp(8px,2vw,24px)] block h-auto w-full max-w-[1100px]"
      >
        <defs>
          <clipPath id="bt-over">
            <rect x="560" y="300" width="200" height="140" />
          </clipPath>
        </defs>
        <g aria-hidden="true">
          <path className="ta-draw" pathLength="1" d={swash} style={line} strokeWidth="3.5" />
          <text className="ta-write" {...colour} style={script}>Colour</text>
          <g className="ta-rise">
            <text x="560" y="470" fontSize="250" transform="scale(.86 1) translate(90 0)" style={sans}>Press</text>
          </g>
          <g clipPath="url(#bt-over)">
            <text className="ta-write" {...colour} strokeWidth="12" style={{ ...script, ...halo }}>Colour</text>
          </g>
        </g>
      </svg>

      {/* Mobile-only layout disabled: desktop SVG now scales on all sizes
      <svg
        viewBox="0 0 600 780"
        role="img"
        aria-label="Colour Press"
        className="mt-2 block h-auto w-full md:hidden"
      >
        <defs>
          <clipPath id="bt-m-over">
            <rect x="350" y="150" width="160" height="200" />
          </clipPath>
          <clipPath id="bt-m-sw">
            <rect x="360" y="610" width="130" height="90" />
            <rect x="380" y="380" width="120" height="110" />
          </clipPath>
        </defs>
        <g aria-hidden="true">
          <path className="ta-draw" pathLength="1" d={mSwash} style={line} strokeWidth="3.5" />
          <g className="ta-rise">
            <text fontSize="300" transform="translate(585 700) rotate(-90) scale(.84 1)" style={{ ...sans, fontWeight: 500 }}>Press</text>
          </g>
          <text className="ta-write" {...mColour} style={script}>Colour</text>
          <g clipPath="url(#bt-m-over)">
            <text className="ta-write" {...mColour} strokeWidth="10" style={{ ...script, ...halo }}>Colour</text>
          </g>
          <g clipPath="url(#bt-m-sw)">
            <path className="ta-draw" pathLength="1" d={mSwash} style={{ ...line, stroke: BG }} strokeWidth="14" />
            <path className="ta-draw" pathLength="1" d={mSwash} style={line} strokeWidth="3.5" />
          </g>
          <path d="M24 752h18M33 743v18" stroke={INK} strokeWidth="1.4" />
          <text x="580" y="758" textAnchor="end" style={{ ...sans, fontSize: 15 }}>WRITTEN IN YOUR NAME</text>
        </g>
      </svg>
      */}
    </TypeArtReveal>
  );
}
