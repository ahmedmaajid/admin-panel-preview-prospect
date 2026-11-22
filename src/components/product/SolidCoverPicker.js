"use client";

import { useMemo, useState } from "react";
import { SOLID_COVER_GROUPS } from "@/config/solid-covers";

const legacyColours = SOLID_COVER_GROUPS.flatMap(({ name: group, colours }) => colours.map(([label, hex]) => ({ value: `${group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, label, name: label, hex, group })));

export default function SolidCoverPicker({ value, onChange, colours: managedColours, compact = false, selectionVisible = true }) {
  const [browsing, setBrowsing] = useState(null);
  const colours = managedColours?.length ? managedColours : legacyColours;
  const groups = useMemo(() => [...new Set(colours.map((item) => item.group).filter(Boolean))].map((name) => ({ name, colours: colours.filter((item) => item.group === name) })), [colours]);
  const selectedColour = colours.find((item) => item.value === value || item.label === value || item.name === value);
  const family = browsing?.value === value ? browsing.family : selectedColour?.group || groups[0]?.name || "Colours";
  const familyColours = groups.find((item) => item.name === family)?.colours || groups[0]?.colours || [];

  return <div>
    <div className="flex flex-wrap items-end justify-between gap-2">
      <label className="block min-w-[170px] flex-1 font-montreal text-[13px] text-neutral-700">
        Colour family
        <select value={family} onChange={(event) => setBrowsing({ value, family: event.target.value })} className="mt-1 block min-h-10 w-full rounded-sm border border-neutral-200 bg-white px-3 text-[14px] text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-500">
          {groups.map((group) => <option key={group.name} value={group.name}>{group.name}</option>)}
        </select>
      </label>
      <span className="pb-2 font-montreal text-[12px] text-neutral-500">{selectionVisible && selectedColour ? `Selected: ${selectedColour.label || selectedColour.name}` : "Choose one colour"}</span>
    </div>
    <div className={`mt-3 grid gap-1.5 ${compact ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-5"}`} role="group" aria-label={`${family} solid cover colours`}>
      {familyColours.map((item) => {
        const selected = selectionVisible && value === item.value;
        return <button key={item.value} type="button" aria-pressed={selected} onClick={() => onChange(item.value)} className={`flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-sm px-2 py-2.5 text-center font-montreal text-[12px] leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-500 ${selected ? "bg-[#eae5df] text-[#51483f]" : "bg-white text-neutral-800 hover:bg-[#f1eeea]"}`}>
          <span aria-hidden="true" className="block size-10 shrink-0 rounded-full border border-black/10 sm:size-11" style={{ backgroundColor: item.hex }} />
          <span>{item.label || item.name}</span>
        </button>;
      })}
    </div>
  </div>;
}
