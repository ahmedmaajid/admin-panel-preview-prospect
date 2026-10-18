import Image from "next/image";
import Link from "next/link";
import { closing } from "@/data/about";

export default function AboutClosing() {
  return (
    <section className="relative isolate flex min-h-[520px] w-full items-end overflow-hidden bg-ink text-white md:min-h-[560px] md:items-center md:justify-end lg:h-[clamp(560px,44vw,680px)]" aria-labelledby="about-closing-title">
      <Image src={closing.image.src} alt={closing.image.alt} fill sizes="100vw" className="-z-20 object-cover object-[50%_55%]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/25 to-transparent md:bg-linear-to-l md:from-black/75 md:via-black/30 md:to-transparent" />
      <div className="relative px-6 py-10 sm:px-10 md:w-[46%] md:py-16 lg:px-16">
        <div className="max-w-[368px]">
          <p className="font-glacial text-[14px] font-normal">{closing.tagline}</p>
          <h2 id="about-closing-title" className="mt-4 max-w-[312px] font-serif text-[36px] leading-[0.98] font-normal tracking-[-0.018em] italic lg:text-[48px]">{closing.title}</h2>
          <p className="mt-4 font-glacial text-[14px] leading-[21px] tracking-[-0.015em]">{closing.text}</p>
          <Link href={closing.cta.href} className="mt-7 inline-flex h-7 items-center rounded-full border border-white px-6 font-montreal text-[14px] leading-none font-normal tracking-normal uppercase transition-colors duration-300 ease-smooth hover:bg-white hover:text-ink">
            {closing.cta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
