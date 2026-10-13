"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

// One list for the shop-by-category showcase. Swap this for a database read later.
// const items = [
//   {
//     id: "year-planners",
//     name: "2027 Year Planners",
//     image: "/images/corporate/teams-offices.webp",
//     alt: "Open planner on a wooden desk in morning light",
//     text: "Daily, weekly or dated. Choose a layout, pick a cover and add your name, or send your own design.",
//     cta: "Shop 2027 Year Planners",
//     href: "/shop?category=year-planners",
//   },
//   {
//     id: "notebooks",
//     name: "Notebooks",
//     image: "/images/corporate/logo-printing.webp",
//     alt: "Notebook with a name pressed into the cover",
//     text: "Ruled, blank or dotted pages. Softcover or hardcover, made when you order.",
//     cta: "Shop Notebooks",
//     href: "/shop?category=notebooks",
//   },
//   {
//     id: "personalised-stationery",
//     name: "Personalised Stationery",
//     image: "/images/corporate/events-weddings.webp",
//     alt: "Personalised stationery laid out on a table",
//     text: "Names and monograms in foil, on notebooks, planners and small sets made for you.",
//     cta: "Shop Personalised Stationery",
//     href: "/shop?category=personalised-stationery",
//   },
//   {
//     id: "gift-sets",
//     name: "Gift Sets",
//     image: "/images/corporate/gift-packaging.webp",
//     alt: "A wrapped gift tied with a black velvet ribbon",
//     text: "A planner or notebook, boxed and ready to hand over.",
//     cta: "Shop Gift Sets",
//     href: "/shop?category=gift-sets",
//   },
//   {
//     id: "corporate",
//     name: "Corporate Gifting",
//     image: "/images/corporate/bulk-pricing.webp",
//     alt: "A stack of matching notebooks",
//     text: "Branded planners and notebooks for teams, clients and events. Tell us what you need and we will send a quote.",
//     cta: "Request a quote",
//     href: "/corporate",
//   },
// ];

const items = [
  {
    id: "year-planners",
    name: "2027 Year Planners",
    image: "/images/corporate/teams-offices.webp",
    alt: "Open planner on a wooden desk in morning light",
    text: "A place for the plans, the little details and everything the year has in store. Choose a daily, weekly or dated layout, find a cover you love, and make it yours with your name or your own design.",
    cta: "Shop 2027 Year Planners",
    href: "/shop?category=year-planners",
  },
  {
    id: "notebooks",
    name: "Notebooks",
    image: "/images/corporate/logo-printing.webp",
    alt: "Notebook with a name pressed into the cover",
    text: "For passing thoughts, big ideas, lists that keep growing and everything in between. Choose ruled, blank or dotted pages, with a softcover or hardcover made to order.",
    cta: "Shop Notebooks",
    href: "/shop?category=notebooks",
  },
  {
    id: "personalised-stationery",
    name: "Personalised Stationery",
    image: "/images/corporate/events-weddings.webp",
    alt: "Personalised stationery laid out on a table",
    text: "The little details make something feel like yours. Add a name or monogram in foil to notebooks, planners and stationery sets, and give everyday essentials a more personal touch.",
    cta: "Shop Personalised Stationery",
    href: "/shop?category=personalised-stationery",
  },
  {
    id: "gift-sets",
    name: "Gift Sets",
    image: "/images/corporate/gift-packaging.webp",
    alt: "A wrapped gift tied with a black velvet ribbon",
    text: "For birthdays, thoughtful gestures and the people who deserve something a little more personal. Discover planners and notebooks thoughtfully put together in gift boxes, ready for the moment you hand them over.",
    cta: "Shop Gift Sets",
    href: "/shop?category=gift-sets",
  },
  {
    id: "corporate",
    name: "Corporate Gifting",
    image: "/images/corporate/bulk-pricing.webp",
    alt: "A stack of matching notebooks",
    text: "Thoughtful stationery, made for teams, clients and occasions worth remembering. From branded planners to notebooks for your next event, tell us a little about what you have in mind and we'll put together a quote.",
    cta: "Request a quote",
    href: "/corporate",
  },
];
const fade =
  "transition-[opacity,transform] duration-700 ease-smooth motion-reduce:transition-none";

export default function CategoryShowcase() {
  const [active, setActive] = useState(0);
  const current = items[active];

  return (
    <section
      id="corporate"
      aria-labelledby="corporate-title"
      className="w-full font-montreal px-4 py-[clamp(64px,8vw,120px)] text-[#111] md:px-8"
    >
      <h2
        id="corporate-title"
        className="mb-8 min-w-0 text-[clamp(26px,8vw,44px)] leading-[1.08] font-medium tracking-tight text-head md:mb-12"
      >
        <span className="block font-tight font-normal">
          Everything we make,
        </span>
        <span className="block font-normal text-subtle">all in one place.</span>
      </h2>

      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-[clamp(96px,16vw,260px)]">
        {/* Photo with thumbnail strip sitting on the right edge, aligned to baseline */}
        <div className="relative flex items-end gap-2 lg:block lg:pr-8">
          <div
            id="corporate-photo"
            className="relative aspect-[4/5] min-w-0 flex-1 overflow-hidden bg-[#e9e4da] lg:aspect-[3/4] lg:w-[clamp(300px,30vw,420px)] lg:flex-none"
          >
            {items.map((item, i) => (
              <Image
                key={item.id}
                src={item.image}
                alt={i === active ? item.alt : ""}
                aria-hidden={i === active ? undefined : true}
                fill
                sizes="(min-width: 1024px) 420px, 100vw"
                priority={i === 0}
                className={`object-cover ${fade} ${i === active ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"}`}
              />
            ))}
          </div>

          <div
            className="flex shrink-0 flex-col gap-1.5 self-end lg:absolute lg:right-0 lg:bottom-0 lg:z-10 lg:translate-x-1/2"
            role="group"
            aria-label="Corporate photos"
          >
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActive(i)}
                aria-pressed={i === active}
                aria-controls="corporate-photo corporate-detail"
                aria-label={item.name}
                className={`relative h-[52px] w-[40px] shrink-0 overflow-hidden outline outline-1 outline-offset-2 transition-[opacity,outline-color] duration-500 ease-smooth motion-reduce:transition-none lg:h-14 lg:w-11 ${
                  i === active
                    ? "opacity-100 outline-[#111]"
                    : "opacity-45 outline-transparent hover:opacity-80"
                }`}
              >
                <Image
                  src={item.image}
                  alt=""
                  fill
                  sizes="46px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* List and detail */}
        <div className="flex flex-col">
          <ul className="flex flex-col font-tight text-[clamp(24px,6.2vw,30px)] leading-[1.12] font-normal md:text-[clamp(32px,3.6vw,36px)] md:leading-[1.2]">
            {items.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={i === active}
                  aria-controls="corporate-photo corporate-detail"
                  className={`inline-flex items-baseline text-left transition-colors duration-500 ease-smooth motion-reduce:transition-none ${
                    i === active
                      ? "text-black"
                      : "text-[#8A8A85] hover:text-[#111]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block overflow-hidden align-baseline transition-[width,opacity,margin] duration-500 ease-smooth motion-reduce:transition-none ${
                      i === active
                        ? "mr-[0.28em] w-[0.7em] opacity-100"
                        : "mr-0 w-0 opacity-0"
                    }`}
                  >
                    &mdash;
                  </span>
                  {item.name}
                </button>
              </li>
            ))}
          </ul>

          <div
            id="corporate-detail"
            aria-live="polite"
            className="mt-8 flex flex-col items-start gap-6 lg:mt-12"
          >
            <p
              key={current.id}
              className="max-w-[26rem] animate-[corp-in_0.55s_var(--ease-smooth)] font-montreal text-[16px] leading-[1.5] text-[#111] motion-reduce:animate-none"
            >
              {current.text}
            </p>
            <Link
              key={`${current.id}-cta`}
              href={current.href}
              className="inline-flex h-7 animate-[corp-in_0.55s_var(--ease-smooth)] items-center rounded-full border border-[#111] bg-white px-4 text-[14px] font-regular uppercase text-[#111] transition-colors motion-reduce:animate-none hover:bg-[#F5F5F3]"
            >
              {current.cta}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
