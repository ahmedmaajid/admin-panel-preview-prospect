import Image from "next/image";
import Link from "next/link";
import { closing } from "@/data/about";

export default function AboutClosing() {
  return (
    <section className="relative h-screen min-h-[560px]" aria-labelledby="about-closing-title">
      <Image src={closing.image.src} alt={closing.image.alt} fill sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
      <div className="absolute bottom-0 left-0 max-w-[418px] p-6 text-white lg:px-16 lg:py-28">
        <p className="text-[12px] font-medium">{closing.tagline}</p>
        <h2 id="about-closing-title" className="mt-3 max-w-[312px] text-[32px] leading-[32px] font-normal lg:text-[44px] lg:leading-[44px]">{closing.title}</h2>
        <p className="mt-4 max-w-[368px] text-[14px] leading-[18px] opacity-85">{closing.text}</p>
        <Link href={closing.cta.href} className="mt-6 inline-flex h-[30px] items-center rounded-full border border-white px-[27px] text-[12px] font-medium text-white transition-opacity duration-300 ease-smooth hover:opacity-70">
          {closing.cta.label}
        </Link>
      </div>
    </section>
  );
}