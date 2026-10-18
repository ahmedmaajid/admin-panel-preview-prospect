import Image from "next/image";
import { media } from "@/data/about";

export default function AboutMedia() {
  return (
    <section className="relative h-[120vh] bg-ink lg:h-[140vh]" aria-label="Our approach">
      <Image src={media.image.src} alt={media.image.alt} fill sizes="100vw" className="object-contain" />
      <div className="absolute inset-0 bg-black/20" />
      <div className="relative h-full px-pad pt-20 pb-20">
        <div className="sticky top-20 max-w-[453px] space-y-6 font-glacial text-[18px] leading-[22px] font-normal tracking-[-0.015em] text-bg lg:text-[24px] lg:leading-[29px]">
          {media.text.map((t) => <p key={t}>{t}</p>)}
        </div>
      </div>
    </section>
  );
}
