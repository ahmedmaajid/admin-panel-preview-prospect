import Link from "next/link";
import ScrollCue from "@/components/home/ScrollCue";
import Image, { getImageProps } from "next/image";
import { preload } from "react-dom";
import OpenMenuButton from "@/components/layout/OpenMenuButton";
import OpenBagButton from "@/components/cart/OpenBagButton";
import OpenSearchButton from "@/components/layout/OpenSearchButton";
import { mainNav, site } from "@/lib/site";
import HeroVideo from "./HeroVideo";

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

function DesktopHeroNav() {
  return (
    <div data-hero-nav className="absolute inset-x-0 top-0 z-20 hidden h-[76px] grid-cols-[1fr_auto_1fr] items-center px-pad text-[16px] font-normal md:grid">
      <nav aria-label="Primary" className="flex h-full items-center gap-7 lg:gap-9">
        <Link href="/shop">Shop all</Link>
        <div data-category-menu className="group flex h-full items-center">
          <button type="button" aria-haspopup="true" className="flex items-center gap-1.5">
            Categories
            <svg
              viewBox="0 0 16 16"
              className="size-3.5 transition-transform duration-300 group-hover:rotate-180 group-focus-within:rotate-180"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>
          <div className="pointer-events-none invisible absolute inset-x-0 top-full -translate-y-1 bg-bg px-pad py-6 text-ink opacity-0 shadow-[0_18px_35px_rgb(0_0_0/0.08)] transition-[opacity,transform,visibility] duration-300 ease-out group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
            <div className="grid grid-cols-[minmax(180px,0.55fr)_1fr_1fr] gap-3">
              <nav aria-label="Product categories" className="flex flex-col items-start gap-2 pr-8 text-[16px] leading-[22px]">
                {mainNav.map((link) => (
                  <Link key={link.href} href={link.href}>
                    {link.label}
                  </Link>
                ))}
                <Link href="/shop" className="mt-3 underline underline-offset-4">
                  Shop all
                </Link>
              </nav>
              <Link href="/shop/planners" className="group/card block">
                <span className="relative block aspect-[4/3] overflow-hidden bg-[#f3f1ec]">
                  <Image
                    src="/images/home/hero.webp"
                    alt="Colour Press 2027 year planners"
                    fill
                    className="object-cover transition-transform duration-500 group-hover/card:scale-[1.015]"
                    sizes="40vw"
                  />
                </span>
                <span className="mt-2 block text-[15px]">2027 Year Planners</span>
              </Link>
              <Link href="/about" className="group/card block">
                <span className="relative block aspect-[4/3] overflow-hidden bg-[#f3f1ec]">
                  <Image
                    src="/images/home/gift-banner.jpg"
                    alt="The Colour Press story"
                    fill
                    className="object-cover transition-transform duration-500 group-hover/card:scale-[1.015]"
                    sizes="40vw"
                  />
                </span>
                <span className="mt-2 block text-[15px]">About Colour Press</span>
              </Link>
            </div>
          </div>
        </div>
        <Link href="/about">About</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/track-order">Track order</Link>
      </nav>

      <Link href="/" aria-label="Colour Press home" className="relative h-12 w-16 justify-self-center">
        <Image
          src="/images/logo/logo-white.png"
          alt="Colour Press"
          width={500}
          height={500}
          loading="eager"
          unoptimized
          data-hero-logo-light
          className="absolute top-1/2 left-1/2 h-[94px] w-[94px] max-w-none -translate-x-1/2 -translate-y-1/2"
        />
        <Image
          src={site.logo}
          alt=""
          width={335}
          height={258}
          aria-hidden="true"
          unoptimized
          data-hero-logo-dark
          className="absolute top-1/2 left-1/2 h-12 w-auto max-w-none -translate-x-1/2 -translate-y-1/2 opacity-0"
        />
      </Link>

      <div className="flex items-center justify-self-end gap-7 lg:gap-9">
        <OpenSearchButton className="py-3 text-[16px] font-normal" />
        <OpenBagButton className="py-3 text-[16px] font-normal underline decoration-[0.5px] underline-offset-[6px] tabular-nums" />
      </div>
    </div>
  );
}

export default function Hero() {
  return (
    <section
      data-hero=""
      aria-label="Introduction"
      className="relative flex flex-col bg-bg p-inset font-glacial text-cream md:block md:min-h-0 md:p-0"
    >
      <div className="relative isolate flex h-[calc(90vh_-_2*var(--spacing-inset))] max-h-[760px] min-h-[520px] flex-col justify-between overflow-hidden rounded-[clamp(16px,1.6vw,26px)] bg-[#3b342e] p-fp pt-[calc(var(--spacing-fp)*0.8)] supports-[height:100svh]:h-[calc(90svh_-_2*var(--spacing-inset))] md:h-screen md:max-h-[1100px] md:min-h-[560px] md:rounded-none md:supports-[height:100svh]:h-svh">
        {/* Photo + soft dark gradient so the text stays readable */}
        <div className="absolute inset-0 -z-10 overflow-hidden after:absolute after:inset-0 after:bg-[linear-gradient(180deg,rgba(16,13,10,0.62)_0%,rgba(16,13,10,0.46)_38%,rgba(16,13,10,0.4)_68%,rgba(16,13,10,0.62)_100%)]">
          <HeroImage />
          <HeroVideo />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(16,13,10,0.5)_0%,rgba(16,13,10,0.2)_50%,transparent_85%)] md:bg-[linear-gradient(90deg,rgba(16,13,10,0.5)_0%,rgba(16,13,10,0.25)_42%,transparent_75%)]" />

        <DesktopHeroNav />

        {/* Small nav row inside the photo */}
        <div className="grid animate-rise grid-cols-[1fr_auto] items-center gap-5 font-glacial text-[15px] leading-none font-normal [animation-delay:0.3s] md:hidden">
          <Link href="/" className="justify-self-start text-[15px] text-white">
            Colour Press
          </Link>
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

        <div className="flex flex-1 flex-col items-start justify-end gap-4 text-left">
          <h1 className="max-w-none animate-rise font-serif italic text-[clamp(23px,7.2vw,34px)] leading-[0.98] font-normal tracking-[-0.025em] text-white [animation-delay:0.5s] md:max-w-[12em] md:text-[clamp(36px,4.2vw,54px)] md:tracking-[-0.02em]">
            <span className="block whitespace-nowrap font-normal">2027 Year Planners,</span>
            <span className="block whitespace-nowrap text-[#ded8ce] lowercase italic">made for your kind of year.</span>
          </h1>
          <p className="max-w-[430px] animate-rise font-montreal text-[15px] leading-[1.45] font-medium tracking-normal text-balance text-white md:text-[17px] md:leading-[1.5] [animation-delay:0.56s]">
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
              href="/shop/personalised-stationery"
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
        </div>
      </div>

      <ScrollCue />
    </section>
  );
}
