"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { mainNav, howToOrder } from "@/lib/site";

const pages = [
  { label: "Shop", href: "/shop", shop: true },
  { label: "About", href: "/about" },
  { label: "Corporate Gifting", href: "/corporate" },
  { label: "FAQ", href: "/faq" },
  howToOrder,
  { label: "Contact", href: "/contact" },
];

const tiles = [
  { href: "/shop/planners", label: "2027 Year Planners", image: "/images/home/hero.webp" },
  { href: "/about", label: "About", image: "/images/home/gift-banner.jpg" },
];

export default function MobileMenu({ open, onNavigate }) {
  const [shop, setShop] = useState(false);

  return (
    <div
      id="menu"
      inert={!open}
      className={`fixed inset-0 z-40 overflow-y-auto bg-bg px-pad pt-20 pb-8 font-montreal transition-[opacity,visibility] duration-500 ease-smooth lg:hidden ${
        open ? "visible opacity-100" : "invisible opacity-0"
      }`}
    >
      <div className="grid overflow-x-hidden">
        <nav aria-label="Shop" inert={!shop} className={`col-start-1 row-start-1 transition-[translate,opacity] duration-500 ease-smooth flex flex-col gap-1 text-[16px] font-medium text-ink ${shop ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"}`}>
          <button type="button" onClick={() => setShop(false)} className="mb-1 inline-flex items-center gap-1.5 text-left">
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
            Back
          </button>
          {mainNav.map((item) => (
            <Link key={item.href} href={item.href} onClick={onNavigate}>
              {item.label}
            </Link>
          ))}
          <Link href="/shop" onClick={onNavigate} className="mt-2">
            Shop all
          </Link>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {tiles.map((tile) => (
              <Link key={tile.href} href={tile.href} onClick={onNavigate}>
                <span className="relative block aspect-[4/3] overflow-hidden bg-[#f3f1ec]">
                  <Image src={tile.image} alt="" fill className="object-cover" sizes="45vw" />
                </span>
                <span className="mt-2 block text-[14px]">{tile.label}</span>
              </Link>
            ))}
          </div>
        </nav>
        <nav aria-label="Mobile" inert={shop} className={`col-start-1 row-start-1 transition-[translate,opacity] duration-500 ease-smooth flex flex-col gap-1 text-[16px] font-medium text-ink ${shop ? "-translate-x-1/3 opacity-0" : "translate-x-0 opacity-100"}`}>
          {pages.map((item) =>
            item.shop ? (
              <button key={item.label} type="button" onClick={() => setShop(true)} className="w-fit text-left">
                {item.label}
              </button>
            ) : (
              <Link key={item.label} href={item.href} onClick={onNavigate}>
                {item.label}
              </Link>
            ),
          )}
        </nav>
      </div>
    </div>
  );
}
