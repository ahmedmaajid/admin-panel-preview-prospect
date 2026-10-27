// The highlight replays when a tab becomes active. It never affects layout,
// and reduced-motion visitors receive only the active text colour.
export default function SelectionLabel({ active, replayKey = 0, tone = "teal", children }) {
  const text = tone === "black" ? "text-black" : tone === "purple" ? "text-brand-purple" : "text-brand-teal-dark";
  const highlight = tone === "black" ? "bg-black/5" : tone === "purple" ? "bg-brand-purple/15" : "bg-brand-teal/15";
  return <span className={`relative inline-block transition-colors duration-300 motion-reduce:transition-none ${active ? text : ""}`}>
    {active && <span key={replayKey} aria-hidden="true" className={`pointer-events-none absolute -inset-x-1 -inset-y-0.5 rounded-sm animate-[brand-selection_650ms_ease-out_both] motion-reduce:hidden ${highlight}`} />}
    <span className="relative">{children}</span>
  </span>;
}
