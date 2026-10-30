"use client";

import Link from "next/link";
import { howToOrder } from "@/lib/site";
import { useStorefrontCategories } from "@/lib/use-storefront-categories";

// Shop categories come first so customers reach them in one tap.
const pages = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Track order", href: "/track-order" },
  howToOrder,
  { label: "Contact", href: "/contact" },
];

export default function MobileMenu({ open, onNavigate }) {
  const mainNav = useStorefrontCategories();
  // Each row fades and rises in with a small stagger; on close they all leave together.
  let i = 0;
  const row = (extra = "") => ({
    style: { transitionDelay: `${open ? 80 + i++ * 30 : 0}ms` },
    className: `${extra} transition-[opacity,translate] duration-300 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none ${
      open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
    }`,
  });

  return (
    <div
      id="menu"
      inert={!open}
      aria-hidden={!open || undefined}
      className={`fixed inset-0 z-40 overflow-y-auto bg-bg px-pad pt-20 pb-8 font-glacial transition-[opacity,translate,visibility] duration-300 ease-out motion-reduce:translate-x-0 motion-reduce:transition-none lg:hidden ${
        open ? "visible translate-x-0 opacity-100" : "pointer-events-none invisible -translate-x-6 opacity-0"
      }`}
    >
      <nav aria-label="Mobile" className="flex flex-col gap-2 text-[18px] font-medium leading-relaxed text-ink">
        <span {...row("mb-1 text-[14px] font-normal text-ink/70")}>Categories</span>
        {mainNav.map((item) => (
          <Link key={item.href} href={item.href} onClick={onNavigate} {...row()}>
            {item.label}
          </Link>
        ))}
        <Link href="/shop" onClick={onNavigate} {...row()}>
          Shop all
        </Link>
        <span {...row("mt-6 mb-1 text-[14px] font-normal text-ink/70")}>More</span>
        {pages.map((item) => (
          <Link key={item.label} href={item.href} onClick={onNavigate} {...row()}>
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
