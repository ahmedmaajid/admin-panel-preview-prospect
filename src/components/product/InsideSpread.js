"use client";

// Open-book inside spread, ported from the Colour Press demo. All values come from props.
const EASE = "cubic-bezier(.22,.7,.2,1)";
const INK = "#3a352d";
const PATTERNS = { ruled: "lines", lined: "lines", dotted: "dots", dots: "dots", grid: "grid", blank: "", plain: "" };
const RIBBON = "M423 40 C 452 200, 486 380, 514 588 L 507 580 L 502 591 C 476 392, 443 206, 416 42 Z";

export default function InsideSpread({
  id,
  cloth = "#243832",
  band = "#1f2721",
  ribbon = "#B8954A",
  pageStyle = "ruled",
  showRibbon = false,
  showBand = false,
  showPenLoop = false,
  insideImage = "",
  header = "",
  dateLine = "",
  folios = [12, 13],
  view = "inside",
  className = "",
}) {
  const style = String(pageStyle).toLowerCase();
  const planner = style === "planner";
  const fillKey = planner ? "lines" : PATTERNS[style] ?? "lines";
  const fill = fillKey ? `url(#${id(fillKey)})` : "none";
  const head = header || (planner ? "This week" : "");
  const date = dateLine || (planner ? "Date ______ / ______" : "");
  const top = head || date ? 112 : 76;
  const on = view === "inside";
  // Client page guides are complete images, not textures for the drawn book.
  if (insideImage) return (
    <svg viewBox="0 0 840 600" role="img" aria-label="Inside preview" className={className} style={{ opacity: on ? 1 : 0, transition: `opacity .55s ${EASE}` }}>
      <image href={insideImage} x="0" y="0" width="840" height="600" preserveAspectRatio="xMidYMid meet" />
    </svg>
  );
  const t = (p) => `${p} .55s ${EASE}`;
  const addon = (shown, from) => ({ opacity: shown ? 1 : 0, transform: shown ? "none" : from, transition: `opacity .45s ${EASE}, transform .55s ${EASE}` });

  return (
    <svg
      viewBox="0 0 840 600"
      role="img"
      aria-label="Inside preview"
      className={className}
      style={{
        opacity: on ? 1 : 0,
        transform: on ? "none" : "scale(.94) rotateY(10deg)",
        transition: `opacity .55s ${EASE}, transform .7s ${EASE}`,
      }}
    >
      <defs>
        <pattern id={id("dots")} width="16" height="16" patternUnits="userSpaceOnUse" x="6" y="6">
          <circle cx="8" cy="8" r="1.1" fill={INK} fillOpacity=".38" />
        </pattern>
        <pattern id={id("lines")} width="20" height="20" patternUnits="userSpaceOnUse" y="4">
          <line x1="0" y1="19.5" x2="20" y2="19.5" stroke={INK} strokeOpacity=".22" strokeWidth=".8" />
        </pattern>
        <pattern id={id("grid")} width="14" height="14" patternUnits="userSpaceOnUse" x="3" y="3">
          <path d="M14 0 V14 M0 14 H14" fill="none" stroke={INK} strokeOpacity=".16" strokeWidth=".7" />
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
        <linearGradient id={id("ribbonShade")} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".22" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".18" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        <linearGradient id={id("bandShade")} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".30" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".10" />
          <stop offset="1" stopColor="#000" stopOpacity=".35" />
        </linearGradient>
        <filter id={id("soft")} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id={id("linen")} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.25" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 -.18" />
        </filter>
      </defs>

      <ellipse cx="420" cy="566" rx="380" ry="18" fill="#1d1a16" opacity=".22" filter={`url(#${id("soft")})`} />
      <rect x="28" y="34" width="784" height="522" rx="9" fill={cloth} style={{ transition: t("fill") }} />
      <rect x="28" y="34" width="784" height="522" rx="9" filter={`url(#${id("linen")})`} opacity=".5" />

      <path d="M44 48 H418 V544 H44 Z" fill="#E6E0D3" />
      <path d="M422 48 H796 V544 H422 Z" fill="#E6E0D3" />
      <path d="M48 44 H418 V540 H48 Z" fill="#FBF9F4" />
      <path d="M422 44 H792 V540 H422 Z" fill="#FBF9F4" />

      {insideImage ? (
        <image href={insideImage} x="48" y="44" width="744" height="496" preserveAspectRatio="xMidYMid slice" />
      ) : (
        <>
          <g key={fill + top} style={{ animation: `cp-fade .55s ${EASE}` }}>
            <rect x="76" y={top} width="314" height={512 - top} fill={fill} />
            <rect x="450" y={top} width="314" height={512 - top} fill={fill} />
          </g>
          {head && <text x="76" y="86" fill="#5b554b" style={{ fontSize: 16, fontWeight: 400 }}>{head}</text>}
          {date && <text x="764" y="86" textAnchor="end" fill="#9a948a" style={{ fontSize: 11, fontWeight: 400 }}>{date}</text>}
          <text x="233" y="530" textAnchor="middle" fill="#a09a90" style={{ fontSize: 11, fontWeight: 400 }}>{folios[0]}</text>
          <text x="607" y="530" textAnchor="middle" fill="#a09a90" style={{ fontSize: 11, fontWeight: 400 }}>{folios[1]}</text>
        </>
      )}

      <rect x="350" y="44" width="68" height="496" fill={`url(#${id("gutterL")})`} />
      <rect x="422" y="44" width="68" height="496" fill={`url(#${id("gutterR")})`} />
      <line x1="420" y1="40" x2="420" y2="544" stroke="#000" strokeOpacity=".18" />

      <g style={addon(showRibbon, "translateY(-14px)")}>
        <path d={RIBBON} fill="#000" opacity=".12" transform="translate(3 3)" />
        <path d={RIBBON} fill={ribbon} style={{ transition: t("fill") }} />
        <path d={RIBBON} fill={`url(#${id("ribbonShade")})`} />
      </g>
      <g style={addon(showBand, "translateX(14px)")}>
        <rect x="798" y="28" width="11" height="534" rx="2" fill={band} style={{ transition: t("fill") }} />
        <rect x="798" y="28" width="11" height="534" rx="2" fill={`url(#${id("bandShade")})`} />
        <rect x="796" y="292" width="15" height="16" rx="2" fill={band} />
        <rect x="796" y="292" width="15" height="16" rx="2" fill={`url(#${id("bandShade")})`} />
      </g>
      <g style={addon(showPenLoop, "translateX(-18px)")}>
        <rect x="808" y="262" width="26" height="74" rx="12" fill={band} style={{ transition: t("fill") }} />
        <rect x="808" y="262" width="26" height="74" rx="12" fill={`url(#${id("bandShade")})`} />
      </g>
      <style>{`@keyframes cp-fade { from { opacity: 0 } to { opacity: 1 } } @media (prefers-reduced-motion: reduce) { svg * { transition: none !important; animation: none !important } }`}</style>
    </svg>
  );
}
