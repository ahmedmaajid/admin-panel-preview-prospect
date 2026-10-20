"use client";

import Image from "next/image";
import Link from "next/link";
import { addToBag } from "@/components/cart/bag";
import { productHref } from "@/lib/products";

const rupees = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function PlannerCard({ product, year }) {
  const img = `/images/covers/${product.cover}-thumb.webp`;
  const href = productHref(product.slug);

  const add = () =>
    addToBag({ key: product.slug, title: product.name, opts: `${year}, made to order`, price: product.price, img });

  return (
    <article className="group min-w-0">
      <div className="relative">
        <Link href={href} className="block">
          <div className="grid aspect-square place-items-center overflow-hidden rounded-[12px] bg-[#efe8df]">
            <Image
              src={img}
              alt={`${product.name} ${year} cover`}
              width={164}
              height={244}
              sizes="(max-width: 639px) 42vw, (max-width: 999px) 28vw, 14vw"
              className="h-[70%] w-auto rounded-[2px] object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.04]"
            />
          </div>
        </Link>
        <button
          type="button"
          onClick={add}
          aria-label={`Add ${product.name} to bag`}
          className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-bg text-ink shadow-[0_1px_2px_rgba(40,30,20,0.12)] transition-colors hover:bg-tint"
        >
          <svg viewBox="0 0 24 24" className="size-[15px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="9" cy="20" r="1.2" />
            <circle cx="18" cy="20" r="1.2" />
            <path d="M2.5 3.5h2.6l2.3 11.2a1.6 1.6 0 0 0 1.6 1.3h8.3a1.6 1.6 0 0 0 1.6-1.2l1.6-7H6" />
          </svg>
        </button>
      </div>

      <Link href={href} className="mt-2.5 block min-w-0">
        <h3 className="truncate text-[13.5px] leading-snug font-normal whitespace-nowrap text-head">{product.name}</h3>
        <p className="mt-1 text-[13px] text-mid leading-snug">{product.shortDescription}</p>
        <p className="mt-1 truncate font-montreal text-[13.5px] leading-none font-medium whitespace-nowrap tabular-nums text-black">LKR {rupees.format(product.price)}</p>
      </Link>
    </article>
  );
}
