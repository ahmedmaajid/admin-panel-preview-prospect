// Big faint petal flourish used as a soft background watermark (decorative only).
// Place it inside a parent with `relative isolate overflow-hidden`.
export default function Flourish({ className = "" }) {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      className={`pointer-events-none absolute -z-10 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="7"
      strokeLinecap="round"
    >
      {petals.map((deg) => (
        <path key={deg} d="M0 -14 C 16 -40, 12 -78, 0 -94 C -12 -78, -16 -40, 0 -14 Z" transform={`rotate(${deg})`} />
      ))}
    </svg>
  );
}
