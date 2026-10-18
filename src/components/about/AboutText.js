import Reveal from "./Reveal";

export default function AboutText({ lines, id }) {
  return (
    <section aria-labelledby={id} className="grid gap-4 px-pad py-20 md:grid-cols-2 lg:py-[200px]">
      <Reveal className="max-w-[453px] space-y-6 font-glacial text-[18px] leading-[22px] font-normal tracking-[-0.015em] lg:text-[24px] lg:leading-[29px]">
        {lines.map((l, i) => (
          <p key={l} id={i ? undefined : id}>{l}</p>
        ))}
      </Reveal>
    </section>
  );
}
