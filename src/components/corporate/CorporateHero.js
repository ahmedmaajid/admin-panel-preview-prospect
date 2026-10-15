import Image from "next/image";
import { hero } from "@/data/corporate";

export default function CorporateHero() {
  return (
    <header data-hero className="relative h-[100svh] font-montreal text-white">
      <Image src={hero.image.src} alt={hero.image.alt} fill priority className="object-cover" sizes="100vw" />
      <div className="absolute inset-0 bg-gradient-to-tr from-black/45 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 px-pad pb-10 lg:pb-14">
        <p className="flex gap-8 text-[12px] font-normal lg:gap-[170px]">
          <span>{hero.label}</span>
          <span>{hero.aside}</span>
        </p>
        <h1 className="mt-4 max-w-[520px] text-[30px] leading-[1.05] font-normal lg:text-[44px]">{hero.title}</h1>
        <a href="#quote" className="mt-4 inline-block text-[13px] font-normal text-white">
          {hero.lead}
        </a>
      </div>
    </header>
  );
}
