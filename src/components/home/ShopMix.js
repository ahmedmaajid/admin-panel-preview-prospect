import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { getHomeProducts } from "@/lib/home-products";
import ShopMixProducts from "./ShopMixProducts";
import HomeProductSkeleton from "./HomeProductSkeleton";

async function ShopMixContent() {
  await connection();
  let data;
  try { data = await getHomeProducts("bestsellers"); }
  catch { return <p className="mt-8 text-sm text-mid">Products are temporarily unavailable. Please try again shortly.</p>; }
  return <ShopMixProducts initialProducts={data.products} />;
}

export default function ShopMix() {
  return (
    <section
      aria-labelledby="shop-mix-title"
      className="w-full bg-bg px-[calc(var(--spacing-inset)+var(--spacing-fp))] py-[clamp(72px,9vw,120px)] text-[#111]"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2
          id="shop-mix-title"
          className="min-w-0 font-serif italic text-[clamp(34px,3.8vw,48px)] leading-[1] font-normal tracking-[-0.018em] text-head"
        >
          <span className="block font-normal md:whitespace-nowrap">
            All sorts of
          </span>
          <span className="block font-normal text-subtle lowercase italic md:whitespace-nowrap">
            lovely things.
          </span>
        </h2>
        <p className="max-w-[32rem] shrink-0 font-glacial text-[14px] leading-[22px] font-normal text-ink md:text-[16px] md:leading-[24px]">
          Best sellers, new arrivals and a few quiet favourites, all made to
          order.
        </p>
      </div>

      <Suspense fallback={<HomeProductSkeleton grid />}><ShopMixContent /></Suspense>

      <Link
        href="/shop"
        className="mt-8 inline-flex h-7 items-center justify-center rounded-full border border-ink px-6 font-montreal text-[12px] leading-none font-normal tracking-normal text-ink uppercase transition-colors hover:bg-ink hover:text-white"
      >
        View all
      </Link>
    </section>
  );
}
