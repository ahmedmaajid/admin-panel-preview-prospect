import Image from "next/image";
import Link from "next/link";
import { PRODUCT_CATEGORIES } from "@/lib/products";

export default function GiftBanner() {
  return (
    <section
      aria-labelledby="gift-banner-title"
      className="gift-banner relative h-[85svh] min-h-[520px] w-full overflow-clip lg:h-[80vh]"
    >
      <div className="gift-banner-photo absolute inset-x-0 will-change-transform">
        <Image
          src="/images/home/gift-banner.jpg"
          alt="A gift set arranged on a table"
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-black/20" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-b from-transparent via-black/35 to-black/70 lg:hidden" />
      <div className="pointer-events-none absolute inset-0 hidden bg-linear-to-tl from-black/75 via-black/45 via-35% to-transparent to-70% lg:block" />

      <div className="absolute inset-0 flex items-end justify-start px-4 pb-24 lg:justify-end lg:px-16 lg:pb-28">
        <div className="w-full max-w-[460px] font-glacial font-normal text-[#F3F0EA]">
          <p className="text-[14px] leading-none font-normal">Gift sets</p>
          <h2 id="gift-banner-title" className="mt-4 max-w-[9em] font-serif text-[clamp(42px,5vw,66px)] leading-[0.98] font-normal tracking-[-0.025em]">
            <span className="block">Something for</span>
            <span className="block">someone lovely.</span>
          </h2>
          <p className="mt-5 max-w-[380px] font-glacial text-[14px] leading-[21px] font-normal tracking-[-0.255px]">
            Planners, notebooks and pens, wrapped and ready to hand over.
          </p>
          <Link
            href={PRODUCT_CATEGORIES["gift-sets"].href}
            className="mt-8 inline-flex h-[34px] items-center justify-center rounded-full border border-[#F3F0EA] bg-transparent px-6 pt-[1px] text-[14px] leading-none font-normal text-[#F3F0EA] transition-colors hover:bg-white/10"
          >
            Shop gift sets
          </Link>
        </div>
      </div>
    </section>
  );
}
