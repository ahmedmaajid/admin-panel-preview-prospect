"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import { plannerProductHref, catalogueSlug } from "@/config/planner-layouts";
import CollectionCard from "@/components/home/CollectionCard";
import ImageMagnifier from "@/components/product/ImageMagnifier";
import CoverChoiceScroller from "@/components/shop/CoverChoiceScroller";
import { site } from "@/lib/site";
import { cloudinaryImageDelivery, isCloudinaryImage } from "@/lib/cloudinary-image";

const price = value => `LKR ${new Intl.NumberFormat("en-LK").format(value)}`;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black";

function LayoutIntroduction({ layout, premium = false }) {
  const [shown, setShown] = useState(0);
  const images = layout.images?.length ? layout.images : [{ url: layout.image, alt: layout.label }];
  return <section aria-label={`${layout.label} details`} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
    <div className="min-w-0">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-neutral-50">
        <ImageMagnifier key={shown} label={images[shown]?.alt || layout.label}><Image src={cloudinaryImageDelivery(images[shown]?.url || images[0].url, 1200)} alt={images[shown]?.alt || layout.label} fill unoptimized={isCloudinaryImage(images[shown]?.url || images[0].url)} sizes="(min-width: 1440px) 1440px, (min-width: 1024px) 110vw, 200vw" className="object-contain" /></ImageMagnifier>
        {images.length > 1 && <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center gap-2 sm:bottom-6" role="group" aria-label="Layout images">{images.map((image, index) => <button key={image.url} type="button" aria-label={index === 0 ? "Layout overview" : "Inside pages"} aria-pressed={shown === index} onClick={() => setShown(index)} className={`relative aspect-[4/5] w-11 overflow-hidden border border-white/70 bg-white/90 transition-opacity focus-visible:outline-none focus-visible:opacity-50 sm:w-14 ${shown === index ? "opacity-60" : "opacity-100 hover:opacity-80"}`}><Image src={cloudinaryImageDelivery(image.url, 160)} alt="" fill unoptimized={isCloudinaryImage(image.url)} sizes="56px" className="object-contain p-1" /></button>)}</div>}
      </div>
    </div>
    <div className="min-w-0 lg:sticky lg:top-24 lg:py-8">
      <h1 className="font-montreal text-[26px] leading-tight font-normal md:text-[32px]">{layout.label}</h1><p className="mt-4 font-montreal text-[16px]">From {price(layout.price)}</p>{layout.pricingReview && <p className="mt-2 text-[12px] text-mid">Current prices are provisional. Our team will confirm payment details via WhatsApp.</p>}
      <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-mid">{layout.description}</p>
      <details className="mt-5 border-t border-neutral-200 py-3"><summary className="cursor-pointer font-montreal text-[14px] font-medium">Product details</summary><dl className="mt-3 space-y-2 text-[14px] leading-relaxed">{layout.specs?.map(spec => <div key={spec.label}><dt className="inline font-medium">{spec.label}: </dt><dd className="inline text-mid">{spec.value}</dd></div>)}</dl></details>
      <details className="border-y border-neutral-200 py-3"><summary className="cursor-pointer font-montreal text-[14px] font-medium">Inside your {layout.id.startsWith("dated") ? "diary" : layout.pageStyle ? "notebook" : "planner"}</summary><ul className="mt-3 list-disc space-y-2 pl-4 text-[14px] leading-relaxed text-mid">{layout.included?.map(item => <li key={item}>{item}</li>)}</ul></details>
      {premium
        ? <><Link href={plannerProductHref(layout)} className={`mt-8 flex min-h-11 w-full items-center justify-center rounded-full bg-black px-6 font-montreal text-[14px] text-white transition-colors hover:bg-neutral-800 ${focus}`}>Choose material and colour</Link>{layout.variants?.length > 0 && <section className="mt-12 border-t border-neutral-200 pt-8" aria-labelledby="choose-premium-variant"><h2 id="choose-premium-variant" className="font-montreal text-[20px] font-medium">2. Choose your colour</h2><p className="mt-2 text-[14px] text-mid">These are the available stock variants for this planner.</p><div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{layout.variants.map(variant => <Link key={variant.key} aria-disabled={variant.soldOut} href={variant.soldOut ? "#choose-premium-variant" : plannerProductHref({ ...layout, variant: variant.key })} className={`group rounded-sm bg-[#f3f2ef] p-3 ${variant.soldOut ? "pointer-events-none opacity-45" : `${focus} hover:bg-[#eeece7]`}`}><div className="relative aspect-[4/5] overflow-hidden bg-white">{variant.image ? <Image src={cloudinaryImageDelivery(variant.image, 480)} alt="" fill unoptimized={isCloudinaryImage(variant.image)} sizes="(min-width: 1024px) 20vw, 45vw" className="object-contain" /> : variant.hex ? <div className="size-full" style={{ backgroundColor: variant.hex }} /> : null}</div><p className="mt-3 font-montreal text-[14px] font-medium">{variant.name}</p>{variant.soldOut ? <p className="mt-1 text-[12px] text-red-700">Sold out</p> : variant.stockQuantity !== null && variant.stockQuantity <= 5 ? <p className="mt-1 text-[12px] text-amber-800">Only {variant.stockQuantity} left</p> : variant.stockQuantity !== null && variant.stockQuantity <= 11 ? <p className="mt-1 text-[12px] text-amber-800">Low stock</p> : null}</Link>)}</div></section>}</>
        : <a href="#choose-cover-route" className={`mt-8 flex min-h-11 w-full items-center justify-center rounded-full bg-black px-6 font-montreal text-[14px] text-white transition-colors hover:bg-neutral-800 ${focus}`}>Choose your cover</a>}
    </div>
  </section>;
}

export default function PlannerShop({ catalogue }) {
  const params = useSearchParams();
  const notebooks = catalogue.kind === "notebooks";
  const premium = catalogue.kind === "premium";
  const pathname = usePathname();
  const requestedLayout = (params.get("layout") || "").toLowerCase();
  const layout = catalogue.layouts.find(l => l.id.toLowerCase() === requestedLayout);
  const collection = params.get("collection") || "";
  const [visible, setVisible] = useState(12);
  const collections = [...new Map(catalogue.covers.filter(c => c.collectionId).map(c => [c.collectionId, c.collection])).entries()];
  const selectedCollection = collections.find(([id, name]) => id === collection || catalogueSlug(name) === collection);
  const href = (id, group = "") => {
    const query = new URLSearchParams();
    if (id) query.set("layout", id);
    if (group) query.set("collection", catalogueSlug(collections.find(([id]) => id === group)?.[1] || group));
    return `${pathname}${query.size ? `?${query}` : ""}`;
  };
  const designs = catalogue.covers.filter(c => c.collectionId === selectedCollection?.[0]);
  return <div className="mx-auto min-h-[70vh] max-w-[1440px] px-5 pt-24 pb-20 font-glacial text-[#111] md:px-10 md:pt-32">
    <nav aria-label="Shop steps" className="mb-8 flex flex-wrap items-center gap-2 font-montreal text-[12px] text-neutral-500">
      <Link href={href()} className={`underline-offset-4 hover:underline ${focus}`}>Choose your layout</Link>
      {layout && <><span aria-hidden="true">/</span><Link href={href(layout.id)} className={`underline-offset-4 hover:underline ${focus}`}>{layout.shortLabel || layout.label}</Link></>}
      {selectedCollection && <><span aria-hidden="true">/</span><span className="text-black">{selectedCollection[1]}</span></>}
    </nav>
    {(!layout || selectedCollection) && <><h1 className="font-serif text-[42px] leading-none font-normal italic md:text-[56px]">{!layout ? premium ? "Premium Collection" : notebooks ? "Made for everything you write" : `${site.collectionYear} Year Planners` : selectedCollection[1]}</h1>
    <p className="mt-4 max-w-xl font-montreal text-[16px] leading-relaxed text-mid">{!layout ? premium ? "Choose a planner layout, then select its premium cover material and colour." : notebooks ? "Choose your page style. Then find a cover you love or create your own." : `Explore our ${site.collectionYear} year planners. Choose the pages inside, then find a cover you love or create your own.` : `Choose a cover for your ${layout.label.toLowerCase()}. Then add your personal touches.`}</p></>}

    {!layout ? <section aria-labelledby="choose-layout" className="mt-10">
      <h2 id="choose-layout" className="mb-4 font-montreal text-[20px] font-medium tracking-[-0.015em] md:text-[22px]">1. Choose your {notebooks ? "page style" : "inner layout"}</h2>
      <div className={`grid grid-cols-2 gap-[2px] sm:grid-cols-3 ${notebooks ? "lg:grid-cols-4" : "lg:grid-cols-4"}`}>
        {catalogue.layouts.map(l => <CollectionCard key={`${l.slug}-${l.id}`} home compact product={{ slug: l.slug, name: l.shortLabel || l.label, shortDescription: l.detail, basePrice: l.price, image: l.image, imageAlt: `${l.label} inner page layout`, href: premium ? plannerProductHref(l) : href(l.id) }} imageSizes="(min-width: 1440px) 260px, (min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw" />)}
      </div>
    </section> : premium ? <LayoutIntroduction key={layout.id} layout={layout} premium /> : !selectedCollection ? <><LayoutIntroduction key={layout.id} layout={layout} /><h2 id="choose-cover-route" className="mt-10 scroll-mt-24 font-montreal text-[20px] font-medium">2. Choose your cover</h2><CoverChoiceScroller>
      {collections.map(([id, name]) => {
        const sample = catalogue.covers.find(c => c.collectionId === id);
        return <Link key={id} href={href(layout.id, id)} className={`group flex shrink-0 basis-[78%] snap-start flex-col overflow-hidden rounded-[3px] bg-[#f3f2ef] transition-colors hover:bg-[#eeece7] sm:basis-auto ${focus}`}>
          <div className="relative aspect-[4/3] overflow-hidden">{sample && <Image src={cloudinaryImageDelivery(sample.image, 480)} alt={name} fill unoptimized={isCloudinaryImage(sample.image)} sizes="(min-width: 1024px) 420px, (min-width: 640px) 43vw, 100vw" className="scale-[1.3] object-contain transition-transform duration-500 group-hover:scale-[1.35] motion-reduce:transition-none" />}</div>
          <div className="px-4 pt-2 pb-5"><h2 className="text-[16px] leading-snug font-medium sm:text-[17px]">{name}</h2><p className="mt-1.5 text-[14px] leading-relaxed text-mid">Choose a cover from this collection</p></div>
        </Link>;
      })}
      <Link href={plannerProductHref(layout, "", "solid")} className={`group flex shrink-0 basis-[78%] snap-start flex-col overflow-hidden rounded-[3px] bg-[#f3f2ef] transition-colors hover:bg-[#eeece7] sm:basis-auto ${focus}`}>
        <div className="flex aspect-[4/3] items-center justify-center gap-2" aria-hidden="true">{["#000080", "#17b7ab", "#bbd53c", "#a150d1", "#e71880"].map(hex => <span key={hex} style={{ background: hex }} className="h-24 w-6 rounded-[2px] sm:h-28 sm:w-7" />)}</div>
        <div className="px-4 pt-2 pb-5"><h2 className="text-[16px] leading-snug font-medium sm:text-[17px]">Create your own</h2><p className="mt-1.5 text-[14px] leading-relaxed text-mid">Choose a solid colour and add your text, or upload your own artwork.</p></div>
      </Link>
    </CoverChoiceScroller></> : <section aria-label={`${selectedCollection[1]} covers`} className="mt-10 font-montreal">
      <div className="mb-5 flex flex-wrap justify-between gap-3 font-montreal text-[15px] text-mid"><p>2. Choose from {designs.length} covers · {layout.label}</p><Link href={href(layout.id)} className={`underline underline-offset-4 ${focus}`}>Change collection</Link></div>
      <ul className="grid grid-cols-2 gap-[5px] sm:grid-cols-3 lg:grid-cols-4">
        {designs.slice(0, visible).map(c => <li key={c.id} className="min-w-0 bg-[#f6f5f2]"><Link href={plannerProductHref(layout, catalogueSlug(c.name))} className={`group flex h-full flex-col ${focus}`}>
          <div className="relative aspect-[6/5] overflow-hidden bg-[#f6f5f2]"><Image src={cloudinaryImageDelivery(c.image, 320)} alt={`${c.name} cover`} fill unoptimized={isCloudinaryImage(c.image)} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 48vw" className="scale-[1.4] object-contain transition-transform duration-300 group-hover:scale-[1.45] motion-reduce:transition-none motion-reduce:group-hover:scale-[1.4]" /></div>
          <div className="mt-auto px-3 pt-2 pb-4 sm:px-4"><h2 className="text-[16px] leading-snug font-medium text-black sm:text-[17px]">{c.name}</h2><p className="mt-1 text-[14px] text-mid">{layout.label}</p><p className="mt-3 font-montreal text-[16px] text-black sm:text-[17px]">From {price(layout.price + c.price)}</p></div>
        </Link></li>)}
      </ul>
      {designs.length > visible && <button type="button" onClick={() => setVisible(n => n + 12)} className={`mx-auto mt-9 block rounded-full border border-neutral-300 px-6 py-2 font-montreal text-[13px] hover:bg-neutral-50 ${focus}`}>Load more</button>}
    </section>}
  </div>;
}
