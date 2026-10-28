// Typographic art before the footer: script "Colour" woven through a bold "Press".
// Over/under crossings are drawn by repeating a stroke on top inside a clip region,
// with a cream halo so the lines read as woven. Retune the clip rects if sizes change.

import TypeArtReveal from "./TypeArtReveal";

const INK = "var(--color-head)";
const BG = "var(--color-bg)";
const script = { fontFamily: "var(--font-script)", fill: INK };
const sans = { fontFamily: "var(--font-glacial)", fontWeight: 700, fill: INK };
const line = { fill: "none", stroke: INK, strokeLinecap: "round" };
const halo = { stroke: BG, paintOrder: "stroke", strokeLinejoin: "round" };

function DesktopArt() {
  const swash =
    "M232 512 C 90 640, 220 770, 520 718 C 760 676, 900 590, 1080 610 C 1230 628, 1240 740, 1120 760 C 1000 780, 960 650, 1110 600 C 1220 563, 1330 575, 1400 540";
  const colour = { x: 150, y: 520, fontSize: 440, transform: "rotate(-7 600 450)" };
  return (
    <svg viewBox="0 0 1440 860" role="img" aria-label="Colour Press" className="hidden h-auto w-full md:block">
      <defs>
        <clipPath id="ta-d-over">
          <rect x="560" y="440" width="150" height="160" />
          <rect x="960" y="400" width="140" height="200" />
        </clipPath>
        <clipPath id="ta-d-sw">
          <rect x="560" y="640" width="140" height="120" />
          <rect x="900" y="560" width="110" height="80" />
          <rect x="1150" y="600" width="140" height="180" />
        </clipPath>
      </defs>


      <g aria-hidden="true">
        <path className="ta-draw" pathLength="1" d={swash} style={line} strokeWidth="4.5" />
        <text className="ta-write" {...colour} style={script}>Colour</text>
        <g className="ta-rise"><text fontSize="370" letterSpacing="-12" transform="translate(575 750) scale(.78 1)" style={sans}>Press</text></g>
        <g clipPath="url(#ta-d-over)">
          <text className="ta-write" {...colour} strokeWidth="14" style={{ ...script, ...halo }}>Colour</text>
        </g>
        <g clipPath="url(#ta-d-sw)">
          <path className="ta-draw" pathLength="1" d={swash} style={{ ...line, stroke: BG }} strokeWidth="16" />
          <path className="ta-draw" pathLength="1" d={swash} style={line} strokeWidth="4.5" />
        </g>
      </g>
    </svg>
  );
}

function MobileArt() {
  const swash =
    "M110 545 C 30 650, 150 720, 330 665 C 500 612, 600 560, 580 470 C 560 390, 440 420, 410 470 C 380 520, 470 560, 590 520";
  const colour = { fontSize: 225, transform: "translate(34 520) rotate(-30)" };
  return (
    <svg viewBox="0 0 600 750" role="img" aria-label="Colour Press" className="block h-auto w-full md:hidden">
      <defs>
        <clipPath id="ta-m-over">
          <rect x="360" y="120" width="140" height="230" />
        </clipPath>
        <clipPath id="ta-m-sw">
          <rect x="330" y="600" width="140" height="100" />
          <rect x="380" y="430" width="70" height="90" />
        </clipPath>
      </defs>


      <g aria-hidden="true">
        <path className="ta-draw" pathLength="1" d={swash} style={line} strokeWidth="4" />
        <g className="ta-rise"><text fontSize="300" letterSpacing="-8" transform="translate(560 690) rotate(-90) scale(.78 1)" style={sans}>Press</text></g>
        <text className="ta-write" {...colour} style={script}>Colour</text>
        <g clipPath="url(#ta-m-over)">
          <text className="ta-write" {...colour} strokeWidth="10" style={{ ...script, ...halo }}>Colour</text>
        </g>
        <g clipPath="url(#ta-m-sw)">
          <path className="ta-draw" pathLength="1" d={swash} style={{ ...line, stroke: BG }} strokeWidth="14" />
          <path className="ta-draw" pathLength="1" d={swash} style={line} strokeWidth="4" />
        </g>
      </g>
    </svg>
  );
}

export default function TypeArt() {
  return (
    <TypeArtReveal aria-label="Colour Press" className="ta ta-footer overflow-hidden bg-bg px-[clamp(20px,3vw,48px)] py-[clamp(20px,3vw,48px)]">
      <DesktopArt />
      <MobileArt />
    </TypeArtReveal>
  );
}
