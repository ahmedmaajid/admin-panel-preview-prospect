"use client";

import { useId } from "react";
import InsideSpread from "@/components/product/InsideSpread";
import { cloudinaryImageDelivery } from "@/lib/cloudinary-image";

// Name position on the board for the customiser's placement choice (x/y in % of the 460x600 viewBox)
const PLACE_AREA = {
  top: { x: 50, y: 17, align: "middle" },
  bottom: { x: 50, y: 86, align: "middle" },
  right: { x: 80, y: 86, align: "end" },
  "top-left": { x: 25, y: 25, align: "start" },
  "top-centre": { x: 50, y: 25, align: "middle" },
  "top-right": { x: 75, y: 25, align: "end" },
  "bottom-left": { x: 25, y: 72, align: "start" },
  "bottom-centre": { x: 50, y: 72, align: "middle" },
  "bottom-right": { x: 75, y: 72, align: "end" },
};
const PREMIUM_PHOTO_AREA = {
  top: { x: 192, y: 165, anchor: "middle" },
  bottom: { x: 200, y: 475, anchor: "middle" },
  right: { x: 340, y: 475, anchor: "end" },
  "top-left": { x: 105, y: 170, anchor: "start" },
  "top-centre": { x: 192, y: 165, anchor: "middle" },
  "top-right": { x: 275, y: 170, anchor: "end" },
  "bottom-left": { x: 105, y: 390, anchor: "start" },
  "bottom-centre": { x: 200, y: 450, anchor: "middle" },
  "bottom-right": { x: 318, y: 450, anchor: "end" },
};

const EASE = "cubic-bezier(.22,.7,.2,1)";
const FOIL = {
  gold: ["#B08A3E", "#F2E2AA", "#8C6A2E"],
  silver: ["#9A9FA4", "#F6F7F8", "#6E747A"],
  rose: ["#B06E5E", "#F6D8CC", "#8A5144"],
  "rose gold": ["#B06E5E", "#F6D8CC", "#8A5144"],
  navy: ["#000080", "#000080", "#000080"],
  teal: ["#17b7ab", "#17b7ab", "#17b7ab"],
  lime: ["#bbd53c", "#bbd53c", "#bbd53c"],
  purple: ["#a150d1", "#a150d1", "#a150d1"],
  pink: ["#e71880", "#e71880", "#e71880"],
  black: ["#242424", "#242424", "#242424"],
  white: ["#f5f3ee", "#f5f3ee", "#f5f3ee"],
};

function shade(hex, amt) {
  const raw = String(hex || "#243832").replace("#", "");
  const n = parseInt(
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw,
    16,
  );
  if (Number.isNaN(n)) return "#243832";
  const mix = (channel) =>
    Math.round(
      (amt < 0 ? 0 : 255) * Math.abs(amt) + channel * (1 - Math.abs(amt)),
    );
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export default function CustomPreview({
  preview = {},
  colour = "",
  designImage = "",
  name = "",
  monogram = "",
  monogramFontFamily = "Georgia, serif",
  foil = "gold",
  foilHex = "",
  letteringMethod = "",
  bandColour = "",
  ribbonColour = "",
  fontFamily = "var(--font-sans), sans-serif",
  pageStyle = "ruled",
  addons = [],
  showInside = false,
  view = "cover",
  onView,
  binding = "",
  spiralColour = "black",
  spiralColourHex = "",
  // bare: fill the parent with no backdrop, cropped to the book (used in the product gallery)
  bare = false,
  premiumPhoto = false,
  cropPhotoEdge = false,
  // customiser placement: "top" | "bottom" | "right"; falls back to preview.nameArea
  place = "",
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name) => `${name}-${uid}`;
  const cloth = colour || preview.clothColour || "#243832";
  const stops = /^#[0-9a-f]{6}$/i.test(foilHex) ? [foilHex, foilHex, foilHex] : FOIL[String(foil).toLowerCase()] || null;
  const deboss = letteringMethod === "debossing";
  const ribbon = ribbonColour || preview.ribbonColour || "#B8954A";
  const band = bandColour || shade(cloth, -0.38);
  const area = PLACE_AREA[place] || preview.nameArea || { x: 50, y: 78, w: 62, align: "middle" };
  const premiumArea = PREMIUM_PHOTO_AREA[place] || PREMIUM_PHOTO_AREA["bottom-centre"];
  const letters = name.trim();
  const mono = letters.length > 0 && letters.length <= 3;
  const has = (key) => addons.includes(key) && (key !== "ribbon" || !String(binding || "").toLowerCase().includes("spiral"));
  const pattern =
    pageStyle === "dotted"
      ? "dots"
      : pageStyle === "blank"
        ? "blank"
        : pageStyle === "planner"
          ? "planner"
          : "ruled";
  const coverArt = cloudinaryImageDelivery(designImage || preview.coverImage || "", 1000);
  const usePhoto = Boolean(coverArt);
  const spiral = String(binding || "").toLowerCase().includes("spiral");
  const wire = spiralColourHex ? [spiralColourHex, spiralColourHex, spiralColourHex] : spiralColour === "white"
    ? ["#FFFFFF", "#E7E4DD", "#BDB9B0"]
    : ["#555555", "#1C1C1C", "#050505"];
  const motion = "motion-reduce:!transition-none motion-reduce:!animate-none";

  return (
    <div className={bare ? "absolute inset-0 flex flex-col" : "flex h-full flex-col bg-[#f3f1ec]"}>
      <div className="relative min-h-0 flex-1">
        <svg
          viewBox={bare ? "50 32 360 560" : "0 0 460 600"}
          role="img"
          aria-label="Cover preview"
          className={`pointer-events-none absolute inset-0 m-auto ${bare ? "h-full w-full" : "h-[82%] w-auto"} origin-[20%_50%] overflow-hidden ${motion}`}
          style={{
            opacity: view === "inside" ? 0 : 1,
            transform:
              view === "inside"
                ? "perspective(1600px) rotateY(-24deg) scale(.96)"
                : "none",
            transition: `opacity .55s ${EASE}, transform .7s ${EASE}`,
          }}
        >
          <defs>
            <filter id={id("book-shadow")} x="-20%" y="-15%" width="150%" height="145%">
              <feDropShadow dx="5" dy="8" stdDeviation="7" floodColor="#25221c" floodOpacity=".2" />
            </filter>
            <linearGradient id={id("cover-light")} x1="0" x2="1">
              <stop offset="0" stopColor="#000" stopOpacity=".23" />
              <stop offset=".04" stopColor="#fff" stopOpacity=".2" />
              <stop offset=".09" stopColor="#000" stopOpacity=".07" />
              <stop offset=".2" stopColor="#fff" stopOpacity=".06" />
              <stop offset=".94" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity=".1" />
            </linearGradient>
            <linearGradient id={id("paper-edge")} x1="0" x2="1">
              <stop offset="0" stopColor="#bdb8ad" />
              <stop offset=".45" stopColor="#f8f5ec" />
              <stop offset="1" stopColor="#d6d1c6" />
            </linearGradient>
            <linearGradient id={id("foil")} x1="0" y1="0" x2="1" y2="1">
              {(stops || ["#2a2a2a", "#2a2a2a", "#2a2a2a"]).map((stop, i) => (
                <stop
                  key={stop + i}
                  offset={i / 2}
                  stopColor={stop}
                  style={{ transition: "stop-color .6s" }}
                />
              ))}
            </linearGradient>
            <filter id={id("noise")}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.85"
                numOctaves="2"
                seed="4"
              />
              <feColorMatrix
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .4 -.12"
              />
            </filter>
            <filter id={id("deboss")} x="-20%" y="-20%" width="140%" height="140%">
              <feOffset dx="1" dy="1" result="highlightOffset" />
              <feGaussianBlur in="highlightOffset" stdDeviation=".65" result="highlightBlur" />
              <feColorMatrix in="highlightBlur" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .2 0" result="highlight" />
              <feOffset dx="-1" dy="-1" result="shadowOffset" />
              <feGaussianBlur in="shadowOffset" stdDeviation=".6" result="shadowBlur" />
              <feColorMatrix in="shadowBlur" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .3 0" result="shadow" />
              <feMerge><feMergeNode in="highlight" /><feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <linearGradient id={id("wire")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={wire[0]} />
              <stop offset=".5" stopColor={wire[1]} />
              <stop offset="1" stopColor={wire[2]} />
            </linearGradient>
            <clipPath id={id("board")}>
              <rect x="70" y="36" width="320" height="520" rx="6" />
            </clipPath>
          </defs>
          {!usePhoto && <g>
            <rect x="76" y="43" width="326" height="522" rx="6" fill={shade(cloth, -.3)} filter={`url(#${id("book-shadow")})`} />
            <rect x="83" y="45" width="314" height="515" rx="3" fill={`url(#${id("paper-edge")})`} />
            {[0, 1, 2, 3].map(line => <path key={line} d={`M${391 + line * 1.6} 51 V554 M86 ${556 + line} H392`} fill="none" stroke="#b4aea1" strokeOpacity=".5" strokeWidth=".55" />)}
          </g>}
          <rect
            x="78"
            y="48"
            width="312"
            height="508"
            rx="6"
            fill={shade(cloth, -0.28)}
            style={{ transition: "fill .6s" }}
          />
          <g clipPath={premiumPhoto ? undefined : `url(#${id("board")})`}>
            <rect
              x="70"
              y="36"
              width="320"
              height="520"
              fill={cloth}
              style={{ transition: "fill .6s" }}
            />
            {usePhoto && (
              <image
                href={coverArt}
                x={premiumPhoto ? "0" : cropPhotoEdge ? "54" : "70"}
                y={premiumPhoto ? "0" : cropPhotoEdge ? "10" : "36"}
                width={premiumPhoto ? "460" : cropPhotoEdge ? "352" : "320"}
                height={premiumPhoto ? "600" : cropPhotoEdge ? "572" : "520"}
                preserveAspectRatio="xMidYMid slice"
              />
            )}
            {usePhoto && monogram && <g aria-label={`Centre letter ${monogram}`}>
              <text x="230" y="296" dominantBaseline="central" textAnchor="middle" fill={stops ? `url(#${id("foil")})` : "#b89b68"} style={{ fontFamily: monogramFontFamily, fontSize: premiumPhoto ? 150 : 176, fontWeight: 400 }}>{monogram}</text>
            </g>}
            <rect
              x="70"
              y="36"
              width="320"
              height="520"
              filter={`url(#${id("noise")})`}
              opacity=".12"
            />
            {!usePhoto && <>
              <rect x="70" y="36" width="320" height="520" fill={`url(#${id("cover-light")})`} />
              {!spiral && <path d="M91 42 V550" fill="none" stroke={shade(cloth, -.35)} strokeOpacity=".45" strokeWidth="1.2" />}
              <path d="M77 39 H384 Q387 39 387 43 V549" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="1" />
            </>}
            {has("gift-wrap") && (
              <rect
                x="70"
                y="36"
                width="320"
                height="520"
                fill="#f4efe4"
                opacity=".28"
              />
            )}
            <g
              key={letters + foil + letteringMethod + fontFamily}
              className={motion}
              style={{ animation: "cp-name .28s ease" }}
              fill={deboss ? "#75695f" : stops ? `url(#${id("foil")})` : "#2a2a2a"}
              filter={deboss ? `url(#${id("deboss")})` : undefined}
              opacity={deboss ? 0.72 : 1}
            >
              {mono ? (
                <text
                  x={premiumPhoto ? premiumArea.x : PLACE_AREA[place] ? area.x * 4.6 : 230}
                  y={premiumPhoto ? premiumArea.y : PLACE_AREA[place] ? area.y * 6 + (place === "top" ? 20 : 0) : 310}
                  textAnchor={premiumPhoto ? premiumArea.anchor : PLACE_AREA[place] ? area.align : "middle"}
                  style={{ fontFamily, fontSize: premiumPhoto ? 25 : 28, fontWeight: 400 }}
                >
                  {letters}
                </text>
              ) : (
                letters && (
                  <text
                    x={premiumPhoto ? premiumArea.x : area.x * 4.6}
                    y={premiumPhoto ? premiumArea.y : area.y * 6}
                    textAnchor={premiumPhoto ? premiumArea.anchor : area.align || "middle"}
                    style={{ fontFamily, fontSize: premiumPhoto ? (place === "right" ? 15 : 18) : 22, fontWeight: 400 }}
                  >
                    {letters}
                  </text>
                )
              )}
            </g>
            <g
              style={{
                opacity: has("band") ? 1 : 0,
                transition: "opacity .4s",
              }}
            >
              <rect
                x="362"
                y="36"
                width="14"
                height="520"
                fill={band}
                style={{ transition: "fill .4s" }}
              />
            </g>
          </g>
          {/* spiral coil down the left edge */}
          {spiral && (
            <g fill="none" strokeLinecap="round">
              {Array.from({ length: 22 }, (_, i) => {
                const y = 58 + i * 22.6;
                const d = `M86 ${y} C80 ${y - 9} 64 ${y - 10} 59 ${y - 2} C56 ${y + 4} 60 ${y + 8} 66 ${y + 7}`;
                return (
                  <g key={i}>
                    <circle cx="86" cy={y} r="3.2" fill="#000" fillOpacity=".5" />
                    <path d={d} stroke="#000" strokeOpacity=".22" strokeWidth="3.6" transform="translate(1 1.5)" />
                    <path d={d} stroke={`url(#${id("wire")})`} strokeWidth="2.6" />
                    <path d={d} stroke="#fff" strokeOpacity=".55" strokeWidth=".7" transform="translate(0 -.6)" />
                  </g>
                );
              })}
            </g>
          )}
          <g
            style={{
              opacity: has("ribbon") ? 1 : 0,
              transform: has("ribbon") ? "none" : "translateY(-18px)",
              transition: `opacity .45s ${EASE}, transform .55s ${EASE}`,
            }}
          >
            <path
              d="M150 540 L166 540 L170 586 L158 576 L146 588 Z"
              fill={ribbon}
            />
          </g>
          <g
            style={{
              opacity: has("pen-loop") ? 1 : 0,
              transform: has("pen-loop") ? "none" : "translateX(16px)",
              transition: `opacity .4s ${EASE}, transform .55s ${EASE}`,
            }}
          >
            <rect
              x="378"
              y="250"
              width="22"
              height="64"
              rx="8"
              fill={shade(cloth, -0.2)}
            />
          </g>
        </svg>

        {showInside && (
          <InsideSpread
            id={id}
            cloth={cloth}
            band={band}
            ribbon={ribbon}
            pageStyle={pageStyle}
            showRibbon={has("ribbon")}
            showBand={has("band")}
            showPenLoop={has("pen-loop")}
            insideImage={preview.insideImage || ""}
            header={preview.insideHeader || ""}
            dateLine={preview.insideDate || ""}
            view={view}
            className={`pointer-events-none absolute inset-0 m-auto h-[82%] w-auto overflow-visible ${motion}`}
          />
        )}
      </div>
      {showInside && (
        <div className="flex justify-center gap-2 pb-4">
          {["cover", "inside"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onView?.(item);
              }}
              className={`h-8 rounded-full border px-4 text-[12px] font-normal uppercase ${view === item ? "border-[#111] bg-[#FAF7F0] text-[#111]" : "border-[#e7e4de] bg-white text-[#111]"}`}
            >
              {item}
            </button>
          ))}
        </div>
      )}
      <style>{`@keyframes cp-name { from { opacity: 0 } to { opacity: 1 } }`}</style>
    </div>
  );
}
