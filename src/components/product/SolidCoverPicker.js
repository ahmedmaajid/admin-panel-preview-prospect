"use client";

import { useState } from "react";
import { SOLID_COVER_GROUPS, SOLID_COVERS } from "@/config/solid-covers";

const familyFor = (value) => SOLID_COVERS.find(colour => colour.name === value)?.group || SOLID_COVER_GROUPS[0].name;

export default function SolidCoverPicker({ value, onChange, compact = false, selectionVisible = true }) {
  const [browsing, setBrowsing] = useState(null);
  const family = browsing?.value === value ? browsing.family : familyFor(value);

  const colours = SOLID_COVER_GROUPS.find(group => group.name === family)?.colours || SOLID_COVER_GROUPS[0].colours;

  return <div>
    <div className="flex flex-wrap items-end justify-between gap-2">
      <label className="block min-w-[170px] flex-1 font-montreal text-[13px] text-neutral-700">
        Colour family
        <select value={family} onChange={event => setBrowsing({ value, family: event.target.value })} className="mt-1 block min-h-10 w-full rounded-sm border border-neutral-200 bg-white px-3 text-[14px] text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-500">
          {SOLID_COVER_GROUPS.map(group => <option key={group.name} value={group.name}>{group.name}</option>)}
        </select>
      </label>
      <span className="pb-2 font-montreal text-[12px] text-neutral-500">{selectionVisible && value ? `Selected: ${value}` : "Choose one colour"}</span>
    </div>
    <div className={`mt-3 grid gap-1.5 ${compact ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-5"}`} role="group" aria-label={`${family} solid cover colours`}>
      {colours.map(([name, hex]) => {
        const selected = selectionVisible && value === name;
        return <button key={name} type="button" aria-pressed={selected} onClick={() => onChange(name)} className={`flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-sm px-2 py-2.5 text-center font-montreal text-[12px] leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-500 ${selected ? "bg-[#eae5df] text-[#51483f]" : "bg-white text-neutral-800 hover:bg-[#f1eeea]"}`}>
          <span aria-hidden="true" className="block size-10 shrink-0 rounded-full border border-black/10 sm:size-11" style={{ backgroundColor: hex }} />
          <span>{name}</span>
        </button>;
      })}
    </div>
  </div>;
}
