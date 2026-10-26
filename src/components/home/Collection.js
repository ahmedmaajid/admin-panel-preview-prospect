import Image from "next/image";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import CollectionCard from "@/components/home/CollectionCard";
import { site } from "@/lib/site";
import { Suspense } from "react";
import { connection } from "next/server";
import { getHomeProducts } from "@/lib/home-products";
import HomeProductSkeleton from "./HomeProductSkeleton";

async function CollectionProducts() {
  await connection();
  let data;
  try { data = await getHomeProducts("collection"); }
  catch { return <p className="mt-8 text-sm text-mid">Our planners are temporarily unavailable. Please try again shortly.</p>; }
  if (!data.products.length) return <p className="mt-8 text-sm text-mid">New planners are on their way. Check back soon.</p>;
  return <ul className="mt-[clamp(32px,4vw,56px)] -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex snap-x snap-mandatory gap-[2px] overflow-x-auto scroll-px-[calc(var(--spacing-inset)+var(--spacing-fp))] px-[calc(var(--spacing-inset)+var(--spacing-fp))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    {data.products.map((product) => <li key={product.slug} className="w-[72%] shrink-0 snap-start sm:w-[40%] lg:w-[calc((100%-6px)/4)]"><CollectionCard product={product} home imageSizes="(max-width: 639px) 72vw, (max-width: 1023px) 40vw, 25vw" /></li>)}
  </ul>;
}

export default function Collection() {
  const year = site.collectionYear;
  return (
    <Container
      as="section"
      id="collection"
      aria-labelledby="collection-title"
      className="relative pt-[clamp(48px,6vw,96px)] pb-[clamp(48px,6vw,96px)]"
    >
      <div className="reveal flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2
          id="collection-title"
          className="min-w-0 font-serif italic text-[clamp(34px,3.8vw,48px)] leading-[1] font-normal tracking-[-0.018em] text-head"
        >
          <span className="block font-normal md:whitespace-nowrap">
            The {year} planners
            <span className="ml-[0.22em] inline-flex items-end align-baseline">
              <Image
                src="/images/covers/root-thumb.webp"
                alt=""
                width={64}
                height={80}
                className="size-[0.74em] rounded-full object-cover ring-2 ring-bg"
              />
              <Image
                src="/images/covers/hold-thumb.webp"
                alt=""
                width={64}
                height={80}
                className="-ml-[0.28em] size-[0.74em] rounded-full object-cover ring-2 ring-bg"
              />
            </span>
          </span>
          <span className="block font-normal text-subtle lowercase italic md:whitespace-nowrap">
            made to live in.
          </span>
        </h2>
        <p className="max-w-[32rem] shrink-0 font-glacial text-[14px] leading-[22px] font-normal text-ink md:text-[16px] md:leading-[24px]">
          Planners, diaries and journals for the year ahead. Choose your layout,
          cover and binding, then add your name in foil. Made to order for you.
        </p>
      </div>

      <div className="reveal mt-8">
        <Button compact variant="outline" href="/shop/planners">Shop all planners</Button>
      </div>

      <Suspense fallback={<HomeProductSkeleton />}><CollectionProducts /></Suspense>
    </Container>
  );
}
