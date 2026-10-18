import Image from "next/image";
import Link from "next/link";
import { PRODUCT_CATEGORIES } from "@/lib/products";

export default function GiftBanner() {
  return (
    <section
      aria-labelledby="gift-banner-title"
      className="gift-banner relative h-[72svh] min-h-[560px] w-full overflow-clip lg:h-[clamp(500px,40vw,650px)] lg:min-h-0"
    >
      <div className="gift-banner-photo absolute inset-x-0 will-change-transform">
        <Image
          src="/images/home/gift-banner.jpg"
          alt="A gift set arranged on a table"
          fill
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-black/15" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[68%] bg-gradient-to-b from-transparent via-black/35 to-black/75 lg:hidden" />
      <div className="pointer-events-none absolute inset-0 hidden bg-linear-to-l from-black/55 via-black/20 via-40% to-transparent to-72% lg:block" />

      <div className="absolute inset-0 flex items-end justify-start px-5 pb-14 sm:px-8 sm:pb-16 lg:items-center lg:justify-end lg:px-[clamp(48px,8vw,120px)] lg:pb-0">
        <div className="w-full max-w-[390px] font-glacial font-normal text-[#F3F0EA]">
          <p className="font-montreal text-[12px] leading-none font-normal uppercase tracking-normal">Gift sets</p>
          <h2 id="gift-banner-title" className="mt-4 max-w-[12em] font-serif italic text-[clamp(34px,3.8vw,48px)] leading-[1] font-normal tracking-[-0.018em]">
            <span className="block">Something for</span>
            <span className="block text-[#ded8ce] lowercase italic">someone lovely.</span>
          </h2>
          <p className="mt-4 max-w-[360px] font-glacial text-[14px] leading-[21px] font-normal tracking-[-0.255px]">
            Thoughtful planners, notebooks and stationery, finished with considered details and beautifully wrapped. Made to feel personal, ready to give and lovely enough to keep.
          </p>
          <Link
            href={PRODUCT_CATEGORIES["gift-sets"].href}
            className="mt-7 inline-flex h-7 items-center justify-center rounded-full border border-white px-6 font-montreal text-[12px] leading-none font-normal tracking-normal text-white uppercase transition-colors hover:bg-white hover:text-ink"
          >
            Shop gift sets
          </Link>
        </div>
      </div>
    </section>
  );
}
