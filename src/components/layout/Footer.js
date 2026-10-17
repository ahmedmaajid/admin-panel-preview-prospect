"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mainNav, howToOrder, site } from "@/lib/site";

const heading = "text-[15px] font-medium text-[#111]";
const quiet = "text-[13px] font-medium leading-[1.55] text-[#6f6b64]";
const colLabel = "mb-4 glacial-medium text-[13px] font-normal uppercase tracking-[0.04em] text-mid";
const item = "text-[14px] font-medium leading-[1.7] text-[#111] transition-opacity hover:opacity-60";

const support = [
  howToOrder,
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms and Conditions", href: "/terms" },
];

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/checkout")) return null;

  return (
    <footer className="bg-[#f3f1ec] px-pad pt-16 pb-8 font-glacial font-normal text-[#111]">
      <div className="grid gap-12 md:grid-cols-[minmax(0,1.4fr)_auto_auto] md:gap-x-20">
        <div>
          <p className={heading}>Customer Service</p>
          <a href={`mailto:${site.contact.email}`} className={`mt-2 block py-1.5 ${quiet} hover:text-[#111]`}>
            {site.contact.email}
          </a>
          {site.contact.phone && !site.contact.phone.includes("[") && (
            <a href={`tel:${site.contact.phone.replace(/[^\d+]/g, "")}`} className={`block py-1.5 ${quiet} hover:text-[#111]`}>
              {site.contact.phone}
            </a>
          )}

          {site.contact.address && !site.contact.address.includes("[") && (
            <div className="mt-6 border-t border-[#ddd8d0] pt-6">
              <p className={heading}>Our office</p>
              <p className={`mt-2 whitespace-pre-line ${quiet}`}>{site.contact.address}</p>
            </div>
          )}

          <div className="mt-6 border-t border-[#ddd8d0] pt-6">
            <a
              href={site.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className={heading}
            >
              Instagram
            </a>
          </div>
        </div>

        <nav aria-label="Footer">
          <p className={colLabel}>Learn more</p>
          <ul>
            {mainNav.map((itemLink) => (
              <li key={itemLink.href}>
                <Link href={itemLink.href} className={item}>{itemLink.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Support">
          <p className={colLabel}>Support</p>
          <ul>
            {support.map((itemLink) => (
              <li key={itemLink.href}>
                <Link href={itemLink.href} className={item}>{itemLink.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="mt-20 flex flex-col gap-3 text-[13px] font-medium text-[#6f6b64] sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 {site.name}. All rights reserved.</p>
        <p className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/privacy" className="transition-opacity hover:opacity-60">Privacy Policy</Link>
          <Link href="/terms" className="transition-opacity hover:opacity-60">Terms and Conditions</Link>
          <a
            href="https://www.instagram.com/framewallio"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-opacity hover:opacity-60"
          >
            Site by Framewall Designs
          </a>
        </p>
      </div>
    </footer>
  );
}
