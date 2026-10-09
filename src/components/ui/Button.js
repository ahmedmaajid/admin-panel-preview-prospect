import Link from "next/link";

// Rounded "pill" link with a round arrow on the right.
// variant "light" sits on photos, "dark" sits on the page background.
const variants = {
  light: { pill: "bg-cream text-head", arrow: "bg-foil text-white" },
  dark: { pill: "bg-head text-cream hover:bg-[#2b2622]", arrow: "bg-cream text-head" },
};

export default function Button({ href, variant = "dark", className = "", children, ...props }) {
  const styles = variants[variant];

  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-3 rounded-full py-[5px] pr-[5px] pl-4 text-[13px] leading-none font-medium tracking-[-0.005em] whitespace-nowrap transition-[background-color,scale] duration-350 ease-smooth active:scale-[0.98] ${styles.pill} ${className}`}
      {...props}
    >
      <span>{children}</span>
      <span
        className={`grid size-7 flex-none place-items-center rounded-full transition-transform duration-450 ease-expo group-hover:-rotate-45 ${styles.arrow}`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-3.5"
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
    </Link>
  );
}
