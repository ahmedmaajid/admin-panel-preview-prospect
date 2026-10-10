import Link from "next/link";
import { mainNav, howToOrder, site } from "@/lib/site";

const navLinks = [...mainNav, howToOrder];
const label = "mb-3.5 text-[14px] text-[#8a857e]";

export default function Footer() {
  return (
    <footer className="bg-[#111] px-pad pt-12 pb-7 font-sans text-white">
      <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-[1fr_1fr_2fr] md:gap-10">
        <div>
          <p className={label}>(Our office)</p>
          <p className="text-[15px] leading-[1.6] whitespace-pre-line text-[#c9c4bc]">
            {site.contact.address}
          </p>
          <p className={`${label} mt-8`}>(Contact us)</p>
          <a
            href={`tel:${site.contact.phone.replace(/[^+\d]/g, "")}`}
            className="text-[15px] leading-[1.6] text-[#c9c4bc]"
          >
            {site.contact.phone}
          </a>
        </div>

        <nav aria-label="Footer">
          <p className={label}>(Navigation)</p>
          <ul>
            {navLinks.map((item) => (
              <li key={item.href} className="mb-2">
                <Link href={item.href} className="text-[15px] leading-[1.6] transition-opacity hover:opacity-70">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-2 md:col-span-1">
          <p className="mb-4 text-[15px] text-[#d8d3cb]">— let&apos;s get in touch</p>
          <a
            href={`mailto:${site.contact.email}`}
            className="block border-b border-white/15 pb-[22px] text-[clamp(28px,3.4vw,46px)] font-medium tracking-[-0.02em] break-all"
          >
            {site.contact.email}
          </a>
          <div className="mt-5 flex items-center justify-between">
            <p className="text-[14px] text-[#8a857e]">(Social media)</p>
            <a
              href={site.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="grid size-[42px] place-items-center rounded-full border border-white/20 transition-colors hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="size-[17px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r=".6" fill="currentColor" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Wordmark: SVG text scales with the viewBox, so it always fits one line edge to edge */}
      <svg
        viewBox="0 0 1000 178"
        className="mt-14 mb-6 block font-tight h-auto w-full md:mt-[72px] md:mb-[30px]"
        role="img"
        aria-label={site.shortName}
      >
        <text
          x="0"
          y="168"
          textLength="980"
          lengthAdjust="spacingAndGlyphs"
          fill="currentColor"
          fontSize="220"
          fontWeight="500"
          letterSpacing="-10"
        >
          {site.shortName}
        </text>
      </svg>

      <div className="flex flex-wrap justify-between gap-x-[18px] gap-y-2.5 text-[13px]">
        <Link href="/privacy" className="underline underline-offset-[3px]">Privacy Policy</Link>
        <span className="order-3 w-full text-[#8a857e] md:order-none md:w-auto md:text-white">
          © 2026 {site.name}
        </span>
        <Link href="/terms" className="underline underline-offset-[3px]">Terms and Conditions</Link>
      </div>
    </footer>
  );
}
