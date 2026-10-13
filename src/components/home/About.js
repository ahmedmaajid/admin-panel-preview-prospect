import Image from "next/image";
import Flourish from "@/components/ui/Flourish";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";

// Small round cover thumbnails next to the "More about us" button (decorative)
const faces = ["hold", "verdure", "aurea"];

export default function About() {
  return (
    <Container
      as="section"
      id="about"
      aria-label="About Colour Press"
      className="relative isolate flex flex-col items-center overflow-hidden p-[clamp(48px,6vw,96px)] text-center sm:p-section"
    >
      {/* <Flourish className="top-1/2 left-[24%] w-[min(520px,70%)] -translate-x-1/2 -translate-y-1/2 text-tint" /> */}
      <p className="reveal max-w-[880px] font-montreal text-[clamp(25px,3vw,42px)] leading-[1.2] tracking-[-0.03em] text-balance text-ink">
        Quiet, considered paper for the days you plan and the moments you want
        to{" "}
        <em className="font-serif text-[1.08em] tracking-[-0.005em] font-medium text-accent italic">
          remember
        </em>
        . Made to be written in, kept and given.
      </p>
      <div
        className="reveal mt-[clamp(26px,3vw,44px)] flex items-center justify-center gap-4"
        style={{ "--d": ".1s" }}
      >
        <Button href="/about">More about us</Button>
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
