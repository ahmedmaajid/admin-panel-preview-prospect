import Link from "next/link";

// Rounded "pill" link with a round arrow on the right.
// variant "light" sits on photos, "dark" sits on the page background.
const variants = {
  light: { pill: "bg-cream text-head", arrow: "bg-foil text-white" },
  dark: { pill: "bg-brand-navy text-cream hover:opacity-90", arrow: "bg-cream text-head" },
  // soft outline for home section CTAs: thin ink border, no fill
  outline: { pill: "border border-ink bg-transparent text-ink hover:bg-ink hover:text-white", arrow: "border border-ink text-ink" },
  // same on dark photos
  outlineLight: { pill: "border border-white bg-transparent text-white hover:bg-white/10", arrow: "border border-white text-white" },
};

export default function Button({ href, variant = "dark", compact = false, className = "", children, ...props }) {
  const styles = variants[variant];
  // outline pills are text only: no arrow circle, fixed height, optically centred text
  const bare = variant === "outline" || variant === "outlineLight";
  const sizing = bare ? "h-7 justify-center px-6 text-[12px] uppercase" : compact
    ? "gap-2 py-[3px] pr-[3px] pl-4 text-[13px]"
    : "gap-3 py-[5px] pr-[5px] pl-4 text-[13px]";

  return (
    <Link
      href={href}
      className={`group inline-flex items-center rounded-full font-montreal leading-none font-normal tracking-normal whitespace-nowrap transition-[background-color,color,opacity,scale] duration-350 ease-smooth active:scale-[0.98] ${sizing} ${styles.pill} ${className}`}
      {...props}
    >
      <span>{children}</span>
      {!bare && (
      <span
        className={`grid flex-none place-items-center rounded-full transition-transform duration-450 ease-expo group-hover:-rotate-45 ${compact ? "size-6" : "size-7"} ${styles.arrow}`}
      >
        <svg
          viewBox="0 0 24 24"
          className={compact ? "size-3" : "size-3.5"}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      </span>
      )}
    </Link>
  );
}
