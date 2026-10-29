"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Container from "@/components/ui/Container";
import BookPreview, { COLOURS, DESIGNS, FOILS, MOTIFS } from "@/components/home/BookPreview";
import { ADD_ONS, LAYOUTS } from "@/config/pricing";

// Showcase only: picks here drive the live preview. The real customiser lives on the product page.

const rupees = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rs = (n) => `LKR ${rupees.format(n)}`;
const addOn = (slug) => ADD_ONS.find((a) => a.slug === slug);

// Short cover eyebrow for each layout
const EYEBROW = {
  weekly: "Weekly planner",
  daily: "Daily planner",
  "dated-full": "Dated diary",
  "dated-half": "Dated diary",
  "notebook-planner": "Notebook planner",
  notebook: "Notebook",
};
const SHORT = {
  weekly: "Weekly",
  daily: "Daily",
  "dated-full": "Dated, full day",
  "dated-half": "Dated, half day",
  "notebook-planner": "Notebook planner",
  notebook: "Notebook",
};

const PAGES = [
  { id: "ruled", name: "Ruled", bg: "bg-[repeating-linear-gradient(transparent_0_8px,#3a352d40_8px_9px)]" },
  { id: "blank", name: "Blank", bg: "" },
  { id: "dotted", name: "Dotted", bg: "bg-[radial-gradient(#3a352d66_0.9px,transparent_1.2px)] bg-size-[8px_8px]" },
];
// BookPreview still draws lined / plain / dotted patterns.
const previewPages = { ruled: "lined", blank: "plain", dotted: "dotted" };

const EXTRAS = [
  { slug: "book-band", label: "Book band", key: "band" },
  { slug: "book-ribbon", label: "Ribbon", key: "ribbon" },
  { slug: "gift-wrap", label: "Gift wrap", key: "gift" },
];

const TABS = [
  { id: "layout", title: "Layout", line: "Plan your year your way." },
  { id: "cover", title: "Cover", line: "Hard or soft, spiral or hard bound." },
  { id: "design", title: "Cover design", line: "Pick a cover, or upload your own." },
  { id: "colour", title: "Colour", line: "Choose the colour of your cover." },
  { id: "name", title: "Your name", line: "Type it and watch it land on the cover." },
  { id: "placement", title: "Placement and style", line: "Where your name sits, and how it reads." },
  { id: "foil", title: "Foil", line: "Pressed onto the cover in metal foil." },
  { id: "pages", title: "Inner pages", line: "The paper you will write on." },
  { id: "extras", title: "Finishing touches", line: "Optional extras, added if you like." },
];

const chip = (on) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium text-black transition-colors ${
    on ? "border-black bg-[#F8F6F2]" : "border-black/10 hover:border-black/30"
  }`;

function Chip({ on, onClick, children, className = "", ...props }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`${chip(on)} ${className}`} {...props}>
      {children}
    </button>
  );
}

function Price({ children }) {
  return <span className="font-montreal font-normal">{children}</span>;
}

export default function Customise() {
  const [tab, setTab] = useState("layout");
  const [layout, setLayout] = useState("weekly");
  const [cover, setCover] = useState("hardcover");
  const [binding, setBinding] = useState("hardbound");
  const [design, setDesign] = useState("verdure");
  const [colour, setColour] = useState("forest");
  const [name, setName] = useState("Amaya");
  const [placement, setPlacement] = useState("Bottom");
  const [fontStyle, setFontStyle] = useState("Classic");
  const [foil, setFoil] = useState("Gold");
  const [pages, setPages] = useState("dotted");
  const [offWhite, setOffWhite] = useState(false);
  const [extras, setExtras] = useState({ band: true, ribbon: true, gift: false });

  const [card, setCard] = useState(0); // mobile: card most visible in the scroller
  const rowRef = useRef(null);

  const onRowScroll = () => {
    const row = rowRef.current;
    if (!row || !row.children.length) return;
    const step = row.children[0].offsetWidth + 10;
    const i = Math.round(row.scrollLeft / step);
    setCard(Math.max(0, Math.min(TABS.length - 1, i)));
  };
  const goToCard = (i) => {
    const el = rowRef.current?.children[i];
    if (el) rowRef.current.scrollTo({ left: el.offsetLeft - rowRef.current.children[0].offsetLeft, behavior: "smooth" });
  };

  const lay = LAYOUTS.find((l) => l.value === layout) ?? LAYOUTS[0];
  const active = TABS.find((t) => t.id === tab);
  const foilPrice = addOn("custom-foiling")?.price ?? 0;
  const offWhitePrice = addOn("off-white-pages")?.price ?? 0;

  // Running total: layout + cover, plus priced add-ons (foil only when a name is entered)
  let total = lay[cover] ?? 0;
  if (name.trim()) total += foilPrice;
  if (offWhite) total += offWhitePrice;
  EXTRAS.forEach((e) => { if (extras[e.key]) total += addOn(e.slug)?.price ?? 0; });

  const totalLabel = `${EYEBROW[layout] ?? lay.label}, ${cover}`;

  const controls = {
    layout: (
      <div className="flex flex-wrap gap-2">
        {LAYOUTS.map((l) => (
          <Chip key={l.value} on={layout === l.value} onClick={() => setLayout(l.value)}>
            {SHORT[l.value] ?? l.label}
          </Chip>
        ))}
      </div>
    ),
    cover: (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Chip on={cover === "hardcover"} onClick={() => setCover("hardcover")}>Hardcover <Price>{rs(lay.hardcover)}</Price></Chip>
          <Chip on={cover === "softcover"} onClick={() => setCover("softcover")}>Softcover <Price>{rs(lay.softcover)}</Price></Chip>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip on={binding === "spiral"} onClick={() => setBinding("spiral")}>Spiral</Chip>
          <Chip on={binding === "hardbound"} onClick={() => setBinding("hardbound")}>Hard bound</Chip>
        </div>
      </div>
    ),
    design: (
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {DESIGNS.map((d) => {
          const on = design === d.id;
          return (
            <button
              key={d.id}
              type="button"
              aria-pressed={on}
              aria-label={d.name}
              onClick={() => setDesign(d.id)}
              className={`flex flex-col items-center gap-2 rounded-[16px] p-2.5 text-[13px] font-medium text-black transition-[opacity,background-color,transform] duration-500 ease-smooth ${on ? "bg-[#F1EDE6] opacity-100" : "opacity-55 hover:opacity-100"}`}
            >
              <svg viewBox="-115 -115 230 230" aria-hidden="true" className="aspect-square w-full rounded-[12px]" style={{ background: COLOURS.find((c) => c.id === colour)?.hex }}>
                <g fill="none" stroke="#D8BA72" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: MOTIFS[d.id] }} />
              </svg>
              {d.name}
            </button>
          );
        })}
        <span className="flex aspect-square items-center justify-center self-start rounded-[16px] bg-[#F8F6F2] p-2.5 text-center text-[13px] font-medium text-black">
          + Your PDF
        </span>
      </div>
    ),
    colour: (
      // Placeholder colours from the previewer until the client sends hex codes.
      <div className="flex flex-wrap gap-2.5">
        {COLOURS.map((c) => {
          const on = colour === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              aria-label={c.name}
              title={c.name}
              onClick={() => setColour(c.id)}
              className={`size-9 rounded-full ring-offset-2 ring-offset-white ${on ? "ring-1 ring-black" : "ring-1 ring-black/10"}`}
              style={{ background: c.hex }}
            />
          );
        })}
        <p className="w-full text-[13px] font-medium text-black">{COLOURS.find((c) => c.id === colour)?.name}</p>
      </div>
    ),
    name: (
      <div className="flex flex-col gap-2">
        <label className="relative block rounded-[12px] bg-bg px-3.5 py-3">
          <span className="sr-only">Your name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 16))}
            maxLength={16}
            placeholder="Your name"
            className="w-full border-b border-black/15 bg-transparent pb-1.5 text-[16px] font-medium text-black outline-none focus:border-black"
          />
        </label>
        <p className="text-[13px] font-medium text-black">
          {name.trim() ? <>Your planner will read <span className="font-semibold">{name.trim().toUpperCase()}</span></> : "Leave it blank for a plain cover."}
        </p>
      </div>
    ),
    placement: (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {["Bottom", "Centre", "Top"].map((p) => (
            <Chip key={p} on={placement === p} onClick={() => setPlacement(p)}>{p}</Chip>
          ))}
        </div>
        {/* Stand-in fonts: the client will supply 2-3 real ones. */}
        <div className="flex flex-wrap gap-2">
          <Chip on={fontStyle === "Classic"} onClick={() => setFontStyle("Classic")}>Classic</Chip>
          <Chip on={fontStyle === "Script"} onClick={() => setFontStyle("Script")} style={{ fontFamily: "var(--font-parisienne), cursive", fontSize: 16 }}>Script</Chip>
          <Chip on={fontStyle === "Modern"} onClick={() => setFontStyle("Modern")} style={{ fontFamily: "var(--font-switzer), sans-serif" }}>Modern</Chip>
        </div>
      </div>
    ),
    foil: (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {FOILS.map((f) => (
            <Chip key={f.id} on={foil === f.id} onClick={() => setFoil(f.id)}>
              <span className="size-3 rounded-full" style={{ background: `linear-gradient(135deg,${f.stops[0]},${f.stops[2]} 50%,${f.stops[1]})` }} />
              {f.id}
            </Chip>
          ))}
        </div>
        <p className="text-[13px] font-medium text-black">Custom foiling, <span className="font-montreal">{rs(foilPrice)}</span></p>
      </div>
    ),
    pages: (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {PAGES.map((p) => {
            const on = pages === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPages(p.id)}
                className={`flex flex-col items-center gap-1 rounded-[10px] border p-1.5 text-[12px] font-medium text-black ${on ? "border-black bg-[#F8F6F2]" : "border-black/10"}`}
              >
                <span className={`block h-14 w-11 rounded-[4px] ${offWhite ? "bg-[#F4EFE4]" : "bg-white"} ${p.bg}`} />
                {p.name}
              </button>
            );
          })}
        </div>
        <Chip on={offWhite} onClick={() => setOffWhite((v) => !v)} className="self-start">
          Premium off-white <Price>{rs(offWhitePrice)}</Price>
        </Chip>
      </div>
    ),
    extras: (
      <ul className="flex flex-col gap-1">
        {EXTRAS.map((e) => {
          const a = addOn(e.slug);
          if (!a) return null;
          return (
            <li key={e.slug}>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] px-1 py-1.5 text-[13px] font-medium text-black">
                <input
                  type="checkbox"
                  checked={extras[e.key]}
                  onChange={() => setExtras((x) => ({ ...x, [e.key]: !x[e.key] }))}
                  className="size-4 accent-black"
                />
                <span className="flex-1">{e.label}</span>
                <span className="font-montreal">{rs(a.price)}</span>
              </label>
            </li>
          );
        })}
      </ul>
    ),
  };

  return (
    <Container
      as="section"
      id="personalise"
      aria-labelledby="personalise-title"
      className="bg-brand-lime-tint pt-[clamp(48px,6vw,96px)] pb-[clamp(48px,6vw,96px)]"
    >
      <div className="reveal flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2
          id="personalise-title"
          className="min-w-0 font-serif italic text-[clamp(34px,3.8vw,48px)] leading-[1] font-normal tracking-[-0.018em] text-black"
        >
          <span className="block font-normal whitespace-nowrap">
            Design your own
            <span className="ml-[0.22em] inline-flex items-end align-baseline">
              <Image
                src="/images/personalise/dot-cover.webp"
                alt=""
                width={64}
                height={64}
                className="size-[0.74em] rounded-full object-cover ring-2 ring-bg"
              />
              <Image
                src="/images/personalise/dot-foil.webp"
                alt=""
                width={64}
                height={64}
                className="-ml-[0.28em] size-[0.74em] rounded-full object-cover ring-2 ring-bg"
              />
            </span>
          </span>
          <span className="block font-normal text-black lowercase italic">
            planner, page by page.
          </span>
        </h2>
        <p className="max-w-[24rem] shrink-0 glacial-medium text-[13px] font-normal uppercase tracking-[0.04em] leading-[1.45] lg:max-w-[20rem]">
          Choose a cover, add your name in foil and pick the pages you love.
        </p>
      </div>

      <div className="reveal mt-[clamp(28px,3.4vw,44px)] hidden gap-3 lg:grid lg:grid-cols-[300px_1fr]">
        {/* Tabs: horizontal pill row on mobile, numbered list on desktop */}
        <div
          role="tablist"
          aria-label="Personalise options"
          aria-orientation="vertical"
          className="flex flex-col gap-0.5 rounded-[20px] bg-[#F8F6F2] p-2.5"
        >
          {TABS.map((t, i) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                id={`pz-tab-${t.id}`}
                role="tab"
                type="button"
                aria-selected={on}
                aria-controls="pz-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => {
                  const dir = ["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : ["ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 0;
                  if (!dir) return;
                  e.preventDefault();
                  const next = TABS[(i + dir + TABS.length) % TABS.length];
                  setTab(next.id);
                  document.getElementById(`pz-tab-${next.id}`)?.focus();
                }}
                className={`flex items-center gap-3 rounded-full px-3.5 py-2.5 text-left text-[14px] font-medium whitespace-nowrap text-black transition-colors ${
                  on ? "bg-white" : "hover:bg-white/60"
                }`}
              >
                <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                {t.title}
              </button>
            );
          })}
        </div>

        {/* Panel: book on the left, the active tab's controls on the right */}
        <div
          id="pz-panel"
          role="tabpanel"
          aria-labelledby={`pz-tab-${tab}`}
          className="grid grid-cols-2 gap-3 rounded-[20px] bg-[#F8F6F2] p-4"
        >
          <div className="flex items-center justify-center px-4 py-6">
            <BookPreview
              colour={colour}
              design={design}
              name={name}
              foil={foil}
              placement={placement}
              fontStyle={fontStyle}
              layoutLabel={EYEBROW[layout] ?? lay.label}
              cover={cover}
              binding={binding}
              offWhite={offWhite}
              band={extras.band}
              ribbon={extras.ribbon}
              pages={previewPages[pages] ?? "dotted"}
              view={tab === "pages" ? "inside" : "cover"}
              className="max-w-[380px]"
            />
          </div>

          <div className="flex flex-col gap-4 rounded-[14px] bg-bg p-4 sm:p-5">
            <div>
              <h3 className="text-[18px] leading-tight font-semibold text-black">{active.title}</h3>
              <p className="mt-1 text-[14px] font-medium text-black">{active.line}</p>
            </div>
            <div className="flex-1">{controls[tab]}</div>
            <p className="flex items-baseline justify-between text-[14px] font-medium text-black">
              <span>{totalLabel}</span>
              <span className="font-montreal text-[18px] font-semibold tabular-nums">{rs(total)}</span>
            </p>
          </div>
        </div>
      </div>
      {/* Mobile: book, then swipeable option cards */}
      <div className="reveal mt-[clamp(28px,3.4vw,44px)] lg:hidden">
        <div className="flex justify-center rounded-[20px] bg-[#F8F6F2] px-4 py-5">
          <BookPreview
            colour={colour}
            design={design}
            name={name}
            foil={foil}
            placement={placement}
            fontStyle={fontStyle}
            layoutLabel={EYEBROW[layout] ?? lay.label}
            cover={cover}
            binding={binding}
            offWhite={offWhite}
            band={extras.band}
            ribbon={extras.ribbon}
            pages={previewPages[pages] ?? "dotted"}
            view={TABS[card].id === "pages" ? "inside" : "cover"}
            className="max-w-[320px]"
          />
        </div>

        <ul
          ref={rowRef}
          onScroll={onRowScroll}
          aria-label="Personalise options"
          className="relative mt-3 -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-[calc(var(--spacing-inset)+var(--spacing-fp))] px-[calc(var(--spacing-inset)+var(--spacing-fp))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((t, i) => (
            <li
              key={t.id}
              aria-current={card === i ? "true" : undefined}
              className="flex w-[80%] shrink-0 snap-start flex-col gap-3 rounded-[18px] bg-[#F8F6F2] p-4 sm:w-[60%]"
            >
              <div>
                <p className="text-[12px] font-medium text-black tabular-nums">
                  {String(i + 1).padStart(2, "0")} / {String(TABS.length).padStart(2, "0")}
                </p>
                <h3 className="mt-1.5 text-[15px] leading-tight font-semibold text-black">{t.title}</h3>
                <p className="mt-0.5 text-[14px] font-medium text-black">{t.line}</p>
              </div>
              <div className="flex-1 rounded-[12px] bg-bg p-3.5">{controls[t.id]}</div>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-center justify-center gap-1.5">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              type="button"
              aria-label={`Go to ${t.title}`}
              aria-current={card === i ? "true" : undefined}
              onClick={() => goToCard(i)}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${card === i ? "w-[18px] bg-black" : "w-1.5 bg-black/15"}`}
            />
          ))}
        </div>

        <p className="mt-4 flex items-baseline justify-between gap-4 text-[14px] font-medium text-black">
          <span>{totalLabel}</span>
          <span className="font-montreal text-[18px] font-semibold tabular-nums">{rs(total)}</span>
        </p>
      </div>
    </Container>
  );
}
