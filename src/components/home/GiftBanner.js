import Image from "next/image";
import Link from "next/link";
import { PRODUCT_CATEGORIES } from "@/lib/products";

export default function GiftBanner() {
  return (
    <section
      aria-labelledby="gift-banner-title"
      className="bg-white px-pad py-20 text-center text-ink sm:py-28"
    >
      <div className="mx-auto max-w-[490px]">
        <h2
          id="gift-banner-title"
          className="mb-7 font-montreal text-[20px] font-medium leading-tight tracking-[-0.02em]"
        >
          Something for someone lovely.
        </h2>
        <div className="relative mx-auto aspect-square w-full max-w-[440px] overflow-hidden bg-neutral-100">
          <Image
            src="/images/gift/gift-set-editorial.png"
            alt="A stationery gift set with a notebook, pen and note cards arranged in a box"
            fill
            sizes="(min-width: 480px) 440px, 100vw"
            className="object-cover"
          />
        </div>
        <div className="mx-auto max-w-[420px] pt-7">
          <p className="mx-auto mt-4 max-w-[420px] font-glacial text-[15px] leading-relaxed sm:text-[16px]">
            Thoughtful planners, notebooks and stationery, finished with
            considered details and beautifully wrapped. Made to feel personal,
            ready to give and lovely enough to keep.
          </p>
          <Link
            href={PRODUCT_CATEGORIES["gift-sets"].href}
            className="mt-7 inline-flex min-h-11 items-center font-montreal text-[16px] font-medium underline decoration-1 underline-offset-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-ink"
          >
            Shop gift sets
          </Link>
        </div>
      </div>
    </section>
  );
}
