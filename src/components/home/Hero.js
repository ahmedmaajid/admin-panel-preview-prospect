import Link from "next/link";
import Image from "next/image";
import { editorialMedia, videoPoster } from "@/config/editorial-media";

import HeroVideo from "./HeroVideo";

// The first frame remains visible when autoplay is disabled or unavailable.
function HeroImage() {
  return <Image src={videoPoster(editorialMedia.flatlay)} alt="Colour Press planners arranged flat with floral and illustrated covers" fill sizes="100vw" preload className="object-cover object-center" />;
}

export default function Hero() {
  return (
    <section
      data-hero=""
      aria-label="Introduction"
      className="relative flex flex-col bg-bg p-inset font-glacial text-cream md:block md:min-h-0 md:p-0"
    >
      <div className="relative isolate flex h-[calc(90vh_-_2*var(--spacing-inset))] max-h-[760px] min-h-[520px] flex-col justify-between overflow-hidden rounded-[clamp(16px,1.6vw,26px)] bg-[#3b342e] p-fp pt-[calc(var(--spacing-fp)*0.8)] supports-[height:100svh]:h-[calc(90svh_-_2*var(--spacing-inset))] md:h-screen md:max-h-[1100px] md:min-h-[560px] md:rounded-none md:supports-[height:100svh]:h-svh">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <HeroImage />
          <HeroVideo />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[48%] bg-gradient-to-t from-black/75 via-black/35 to-transparent" />

        <div className="flex flex-1 flex-col items-start justify-end text-left">
          <div className="w-fit max-w-full space-y-4 text-white">
          <h1 className="max-w-none animate-rise font-serif italic text-[clamp(21px,6.4vw,30px)] leading-[0.98] font-normal tracking-[-0.025em] text-white [animation-delay:0.5s] md:max-w-[12em] md:text-[clamp(32px,3.6vw,46px)] md:tracking-[-0.02em]">
            <span className="block whitespace-nowrap font-normal">2027 Year Planners,</span>
            <span className="block whitespace-nowrap text-white lowercase italic">made for your kind of year.</span>
          </h1>
          <p className="max-w-[430px] animate-rise font-montreal text-[15px] leading-[1.45] font-medium tracking-normal text-balance text-white md:text-[17px] md:leading-[1.5] [animation-delay:0.56s]">
            Pick a design you love, choose how you plan, and make it personal
            with your name or your own artwork.
          </p>
          <div className="flex animate-rise flex-nowrap justify-start gap-2 [animation-delay:0.62s]">
            <Link
              href="/shop"
              className="inline-flex h-7 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-white px-4 font-montreal text-[12px] leading-none font-normal tracking-normal text-black uppercase transition-colors hover:bg-neutral-100 sm:px-6"
            >
              <span className="sm:hidden">Shop now</span>
              <span className="hidden sm:inline">Shop now</span>
            </Link>
            <Link
              href="/corporate"
              className="inline-flex h-7 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-white px-4 font-montreal text-[12px] leading-none font-normal tracking-normal text-white uppercase transition-colors hover:bg-white/10 sm:px-6"
            >
              <span className="sm:hidden">For Businesses</span>
              <span className="hidden sm:inline">Corporate orders</span>
            </Link>
          </div>
          </div>
        </div>

        <div className="@container min-w-0">
          {/* The only h1 on the page. Sized from this box, not 100vw, so the
              last letter cannot run into the reveal mask. */}
          {/* <h1 className="-ml-[0.045em] block pb-[0.02em] text-[length:min(calc(100cqw/5.5),34svh)] leading-[0.86] font-semibold tracking-[-0.055em] whitespace-nowrap text-cream">
            <span className="-mt-[0.06em] -mb-[0.1em] block overflow-hidden pt-[0.06em] pr-[0.08em] pb-[0.1em]">
              <span className="inline-block animate-line-up pr-[0.07em] [animation-delay:0.35s]">
                Colour Press
              </span>
            </span>
          </h1> */}
        </div>
      </div>

    </section>
  );
}
