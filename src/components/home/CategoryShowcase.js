"use client";

import { useState } from "react";
import Image from "next/image";
import { cloudinaryImageDelivery, isCloudinaryImage } from "@/lib/cloudinary-image";
import Link from "next/link";
import { PRODUCT_CATEGORIES } from "@/lib/products";
import { useStorefrontCategories } from "@/lib/use-storefront-categories";
import SelectionLabel from "@/components/ui/SelectionLabel";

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

const imageDefaults = [
  {
    id: "planners",
    name: "2027 Year Planners",
    image: "/images/categories/2027-year-planner-showcase.png",
    alt: "Open planner on a wooden desk in morning light",
    text: "A place for the plans, the little details and everything the year has in store. Choose a daily, weekly or dated layout, find a cover you love, and make it yours with your name or your own design.",
    cta: "Shop 2027 Year Planners",
    href: PRODUCT_CATEGORIES.planners.href,
  },
  {
    id: "notebooks",
    name: "Notebooks",
    image: "/images/corporate/what-we-make/logo-printing.png",
    alt: "Notebook with a name pressed into the cover",
    text: "For passing thoughts, big ideas, lists that keep growing and everything in between. Choose ruled, dotted, blank or mixed pages, with a softcover or hardcover made to order.",
    cta: "Shop Notebooks",
    href: PRODUCT_CATEGORIES.notebooks.href,
  },
  {
    id: "personalised-stationery",
    name: "Personalised Stationery",
    image: "/images/products/hd/spiral-planner-ivory-monogram.webp",
    alt: "Personalised stationery laid out on a table",
    text: "The little details make something feel like yours. Add a name or monogram in foil to notebooks, planners and stationery sets, and give everyday essentials a more personal touch.",
    cta: "Shop Personalised Stationery",
    href: PRODUCT_CATEGORIES["personalised-stationery"].href,
  },
  {
    id: "gift-sets",
    name: "Gift Sets",
    image: "/images/corporate/what-we-make/corporate-gifts.png",
    alt: "A wrapped gift tied with a black velvet ribbon",
    text: "For birthdays, thoughtful gestures and the people who deserve something a little more personal. Discover planners and notebooks thoughtfully put together in gift boxes, ready for the moment you hand them over.",
    cta: "Shop Gift Sets",
    href: PRODUCT_CATEGORIES["gift-sets"].href,
  },
  {
    id: "corporate",
    name: "Corporate Gifting",
    image: "/images/corporate/what-we-make/evens-and-weddings.png",
    alt: "A stack of matching notebooks",
    text: "Thoughtful stationery, made for teams, clients and occasions worth remembering. From branded planners to notebooks for your next event, tell us a little about what you have in mind and we'll put together a quote.",
    cta: "Request a quote",
    href: "/corporate",
  },
];
const fade =
  "transition-[opacity,transform] duration-700 ease-smooth motion-reduce:transition-none";

// This original photo has the binding on the right; turn it upright wherever
// it appears in the showcase, without rotating future admin-uploaded images.
const imageOrientation = (src) =>
  src === "/images/products/hd/spiral-planner-ivory-monogram.webp"
    ? "rotate-180 object-left"
    : "";

export default function CategoryShowcase() {
  const categories = useStorefrontCategories();
  const items = categories.filter(category => category.isFeatured).map(category => ({
    id: category.id, name: category.label, href: category.href,
    image: category.image || imageDefaults.find(item => item.href === category.href || item.name === category.label)?.image || "/images/categories/notebooks.webp",
    alt: category.label, text: category.description, cta: `Shop ${category.label}`,
  }));
  const [selected, setActive] = useState(0);
  const active = Math.min(selected, Math.max(0, items.length - 1));
  const [selectionTick, setSelectionTick] = useState(0);
  const choose = (index) => {
    setActive(index);
    setSelectionTick((value) => value + 1);
  };

  if (!items.length) return null;

  return (
    <section
      id="corporate"
      aria-label="Shop by category"
      className="w-full  px-4 py-[clamp(64px,8vw,120px)] font-glacial text-[#111] md:px-8"
    >
      <div className="flex flex-col gap-12 lg:grid lg:grid-cols-2 lg:items-start lg:gap-0">
        {/* Photo with thumbnail strip sitting on the right edge, aligned to baseline */}
        <div className="relative flex w-full min-w-0 items-end gap-1 lg:pr-14">
          <div
            id="corporate-photo"
            className="relative aspect-[.69] min-w-0 w-[82%] max-w-[420px] overflow-hidden bg-[#e9e4da] lg:w-[68%]"
          >
            {items.map((item, i) => (
              <Image
                key={item.id}
                src={cloudinaryImageDelivery(item.image, 640)}
                alt={i === active ? item.alt : ""}
                aria-hidden={i === active ? undefined : true}
                fill
                unoptimized={isCloudinaryImage(item.image)}
                sizes="(min-width: 1024px) 420px, 100vw"
                className={`object-cover ${imageOrientation(item.image)} ${fade} ${i === active ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"}`}
              />
            ))}
          </div>

          <div
            className="flex w-[12%] max-w-11 shrink-0 flex-col gap-1 self-end"
            role="group"
            aria-label="Collection photos"
          >
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => choose(i)}
                aria-pressed={i === active}
                aria-controls="corporate-photo corporate-detail"
                aria-label={item.name}
                className={`relative aspect-[5/7] w-full shrink-0 overflow-hidden transition-opacity duration-500 ease-smooth motion-reduce:transition-none ${
                  i === active
                    ? "opacity-100"
                    : "opacity-35 hover:opacity-80"
                }`}
              >
                <Image
                  src={cloudinaryImageDelivery(item.image, 160)}
                  alt=""
                  fill
                  unoptimized={isCloudinaryImage(item.image)}
                  sizes="46px"
                  className={`object-cover ${imageOrientation(item.image)}`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* List and detail */}
        <div className="flex flex-col">
          <ul className="flex flex-col font-montreal text-[clamp(28px,3.2vw,40px)] leading-[1.1] font-normal">
            {items.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => choose(i)}
                  aria-pressed={i === active}
                  aria-controls="corporate-photo corporate-detail"
                  className={`inline-flex items-baseline text-left transition-colors duration-500 ease-smooth motion-reduce:transition-none ${
                    i === active ? "text-black" : "text-[#85837f] hover:text-[#46443f]"
                  }`}
                >
                  <SelectionLabel active={i === active} replayKey={selectionTick}>{item.name}</SelectionLabel>
                </button>
              </li>
            ))}
          </ul>

          <div
            id="corporate-detail"
            aria-live="polite"
            className="mt-8 lg:mt-10"
          >
            {items.map((item, i) => (
            <div key={item.id} hidden={i !== active}>
            <div className="flex flex-col items-start gap-6">
            <p
              className="max-w-[27rem] animate-[corp-in_0.55s_var(--ease-smooth)] font-glacial text-[14px] leading-[1.3] font-normal tracking-[-0.015em] text-black md:text-[16px] motion-reduce:animate-none"
            >
              {item.text}
            </p>
            <Link
              href={item.href}
              className="inline-flex h-7 animate-[corp-in_0.55s_var(--ease-smooth)] items-center justify-center rounded-full border border-ink bg-transparent px-6 font-montreal text-[12px] leading-none font-normal tracking-normal text-ink uppercase transition-colors hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:animate-none"
            >
              {item.cta}
            </Link>
            </div>
            </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
