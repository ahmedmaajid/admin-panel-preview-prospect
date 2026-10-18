import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";

// Small round cover thumbnails next to the "More about us" button (decorative)
const faces = ["hold", "verdure", "aurea"];

export default function About() {
  return (
    <Container
      as="section"
      id="about"
      aria-label="About Colour Press"
      className="relative isolate flex flex-col items-center overflow-hidden bg-bg px-5 py-[clamp(64px,8vw,112px)] text-center"
    >
      <p className="reveal max-w-[920px] font-montreal text-[clamp(28px,3.4vw,44px)] leading-[1.03] font-normal tracking-[-0.025em] text-balance text-ink">
        <span className="block font-normal">Quiet, considered paper</span>
        <span className="block">for the days you want to remember.</span>
      </p>
      <div
        className="reveal mt-[clamp(24px,2.8vw,38px)] flex items-center justify-center gap-4"
        style={{ "--d": ".1s" }}
      >
        <Link
          href="/about"
          className="group inline-flex h-9 items-center gap-3 rounded-full bg-[#111] py-1 pr-1 pl-4 font-montreal text-[12px] leading-none font-normal tracking-normal text-white transition-opacity duration-300 hover:opacity-80"
        >
          <span>More about us</span>
          <span className="grid size-7 place-items-center rounded-full bg-white text-[16px] text-[#111] transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true">→</span>
        </Link>
        <span className="flex" aria-hidden="true">
          {faces.map((name, i) => (
            <Image
              key={name}
              src={`/images/covers/${name}-thumb.webp`}
              width={161}
              height={240}
              sizes="38px"
              alt=""
              className={`size-[34px] rounded-full bg-tint object-cover object-[50%_40%] shadow-[0_0_0_2px_var(--color-bg)] md:size-[38px] ${
                i > 0 ? "-ml-[9px]" : ""
              }`}
            />
          ))}
        </span>
      </div>
    </Container>
  );
}
