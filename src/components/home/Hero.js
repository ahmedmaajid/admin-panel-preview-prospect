import Link from "next/link";
import ScrollCue from "@/components/home/ScrollCue";
import { getImageProps } from "next/image";
import { preload } from "react-dom";
import OpenMenuButton from "@/components/layout/OpenMenuButton";
import OpenBagButton from "@/components/cart/OpenBagButton";
import OpenSearchButton from "@/components/layout/OpenSearchButton";
import { heroLinks } from "@/lib/site";

// Hero photo: "Black notebook on white textile" by Valeria Palesska (Pexels licence).
// Phones get a portrait crop, larger screens the landscape one (art direction).
function HeroImage() {
  const common = {
    alt: "A notebook resting on a soft linen throw in morning light",
    sizes: "100vw",
    fetchPriority: "high", // this is the LCP image
    loading: "eager",
  };
  const { props: mobile } = getImageProps({
    ...common,
    src: "/images/home/hero-mobile.webp",
    width: 1200,
    height: 2309,
  });
  const { props } = getImageProps({
    ...common,
    src: "/images/home/hero.webp",
    width: 2600,
    height: 1733,
  });

  // Start downloading the right photo early, from <head> (one per screen size)
  const preloadOptions = {
    as: "image",
    imageSizes: "100vw",
    fetchPriority: "high",
  };
  preload(mobile.src, {
    ...preloadOptions,
    imageSrcSet: mobile.srcSet,
    media: "(max-width: 700px)",
  });
  preload(props.src, {
    ...preloadOptions,
    imageSrcSet: props.srcSet,
    media: "(min-width: 701px)",
  });

  return (
    <picture>
      <source media="(max-width: 700px)" srcSet={mobile.srcSet} sizes="100vw" />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps */}
      <img
        {...props}
        className="size-full origin-[55%_45%] animate-hero-zoom object-cover object-[50%_45%]"
      />
    </picture>
  );
}

const quickLink = "py-2 text-[#fff]";

export default function Hero() {
  return (
    <section
      data-hero=""
      aria-label="Introduction"
      className="relative flex flex-col bg-bg p-inset font-glacial text-cream md:block md:min-h-0"
    >
      <div className="relative isolate flex h-[calc(90vh_-_2*var(--spacing-inset))] max-h-[760px] min-h-[520px] flex-col justify-between overflow-hidden rounded-[clamp(16px,1.6vw,26px)] bg-[#3b342e] p-fp pt-[calc(var(--spacing-fp)*0.8)] supports-[height:100svh]:h-[calc(90svh_-_2*var(--spacing-inset))] md:h-[calc(100vh_-_2*var(--spacing-inset))] md:max-h-[1100px] md:min-h-[560px] md:supports-[height:100svh]:h-[calc(100svh_-_2*var(--spacing-inset))]">
        {/* Photo + soft dark gradient so the text stays readable */}
        <div className="absolute inset-0 -z-10 overflow-hidden after:absolute after:inset-0 after:bg-[linear-gradient(180deg,rgba(16,13,10,0.62)_0%,rgba(16,13,10,0.46)_38%,rgba(16,13,10,0.4)_68%,rgba(16,13,10,0.62)_100%)]">
          <HeroImage />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(16,13,10,0.5)_0%,rgba(16,13,10,0.2)_50%,transparent_85%)] md:bg-[linear-gradient(90deg,rgba(16,13,10,0.5)_0%,rgba(16,13,10,0.25)_42%,transparent_75%)]" />

        {/* Small nav row inside the photo */}
        <div className="grid animate-rise grid-cols-[1fr_auto] items-center gap-5 font-glacial text-[15px] leading-none font-normal [animation-delay:0.3s] md:grid-cols-[1fr_auto_1fr]">
          <Link href="/" className="justify-self-start text-[15px] text-white">
            Colour Press
          </Link>
          <nav
            aria-label="Quick links"
            className="hidden items-center justify-center gap-[26px] md:flex lg:gap-[34px]"
          >
            {heroLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={quickLink}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center justify-self-end gap-[22px] lg:gap-[28px]">
            <OpenMenuButton className={`md:hidden ${quickLink}`}>
              Menu
            </OpenMenuButton>
            <OpenSearchButton className={quickLink} />
            <OpenBagButton
              className={`text-[15px] font-normal underline decoration-[0.5px] underline-offset-[6px] tabular-nums transition-colors hover:text-brand-pink ${quickLink}`}
            />
          </div>
        </div>

        <div className="flex flex-1 flex-col items-start justify-end gap-4 text-left md:justify-center">
          <h1 className="max-w-[12em] animate-rise font-serif italic text-[clamp(36px,4.2vw,54px)] leading-[0.98] font-normal tracking-[-0.02em] text-white [animation-delay:0.5s]">
            <span className="block font-normal">2027 Year Planners,</span>
            <span className="block text-[#ded8ce] lowercase italic">made for your kind of year.</span>
          </h1>
          <p className="max-w-[390px] animate-rise font-glacial text-[14px] leading-[21px] font-normal tracking-[-0.255px] text-balance text-white [animation-delay:0.56s]">
            Pick a design you love, choose how you plan, and make it personal
            with your name or your own artwork.
          </p>
          <div className="flex animate-rise flex-wrap justify-start gap-2 [animation-delay:0.62s]">
            <Link
              href="/shop/planners"
              className="inline-flex h-7 items-center justify-center rounded-full  bg-cream px-6 font-montreal text-[12px] leading-none font-normal tracking-normal text-ink uppercase transition-colors hover:bg-white"
            >
              Choose your planner
            </Link>
            <Link
              href="/shop/customised"
              className="inline-flex h-7 items-center justify-center rounded-full border border-white px-6 font-montreal text-[12px] leading-none font-normal tracking-normal text-white uppercase transition-colors "
            >
              Upload your own design
            </Link>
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
          <div className="mt-[clamp(10px,1.2vw,16px)] hidden animate-rise justify-between gap-4 text-[11px] leading-[1.3] text-cream/82 [animation-delay:1.05s] md:flex">
            <span>© 2026 Colour Press Stationery</span>
            <a href="#about">Scroll down</a>
          </div>
        </div>
      </div>

      <ScrollCue />
    </section>
  );
}
