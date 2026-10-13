import Image from "next/image";
import Link from "next/link";

export default function GiftBanner() {
  return (
    <section
      aria-labelledby="gift-banner-title"
      className="gift-banner relative h-[85svh] min-h-[520px] w-full overflow-clip lg:h-[80vh]"
    >
      <div className="gift-banner-photo absolute inset-x-0 will-change-transform">
        <Image
          src="https://images.pexels.com/photos/5717848/pexels-photo-5717848.jpeg"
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
        <div className="w-full max-w-[418px] font-montreal font-normal tracking-normal text-[#F3F0EA]">
          <p className="text-[12px] leading-[12px] font-normal uppercase tracking-normal tracking-wide">Gift sets</p>
          <h2 id="gift-banner-title" className="mt-4 max-w-[263px] text-[32px] leading-[32px] font-normal tracking-normal lg:max-w-[312px] lg:text-[44px] lg:leading-[44px]">
            <span className="block">Something for</span>
            <span className="block">someone lovely.</span>
          </h2>
          <p className="mt-4 max-w-[334px] text-[12px] leading-[16px] font-normal tracking-normal lg:max-w-[368px] lg:text-[14px] lg:leading-[18px]">
            Planners, notebooks and pens, wrapped and ready to hand over.
          </p>
          <Link
            href="/shop?category=gift-sets"
            className="mt-8 inline-flex h-[28px] items-center justify-center rounded-full border border-[#F3F0EA] bg-transparent px-[27px] pt-[8px] pb-[6px] text-[12px] leading-[12px] font-normal uppercase tracking-wider text-[#F3F0EA]"
          >
            Shop gift sets
          </Link>
        </div>
      </div>
    </section>
  );
}
