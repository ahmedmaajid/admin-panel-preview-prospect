import Image from "next/image";

// Endless scrolling strip of categories with a small cover between each.
// Pure CSS: the list is rendered twice and the track slides by half its width.
const items = [
  { label: "Planners", cover: "hold", alt: "Hold planner cover" },
  { label: "Gratitude journals", cover: "verdure", alt: "Verdure gratitude journal cover" },
  { label: "Notebooks & diaries", cover: "aurea", alt: "Aurea notebook cover" },
  { label: "Wedding planners", cover: "root", alt: "Root wedding planner cover" },
];

function Group({ copy }) {
  return (
    <div
      aria-hidden={copy ? true : undefined}
      className="flex items-center gap-[clamp(22px,3vw,44px)] pr-[clamp(22px,3vw,44px)]"
    >
      {items.map((item, i) => (
        <div key={item.label} className="contents">
          <span className="text-[clamp(40px,7vw,96px)] leading-[1.1] font-normal tracking-[-0.04em] whitespace-nowrap text-[#2a2522]">
            {item.label}
          </span>
          <Image
            src={`/images/covers/${item.cover}-thumb.webp`}
            width={161}
            height={240}
            sizes="(min-width: 1387px) 70px, 5vw"
            alt={copy ? "" : item.alt}
            className={`h-[clamp(52px,7.5vw,104px)] w-auto ${i % 2 ? "rotate-5" : "-rotate-4"}`}
          />
        </div>
      ))}
    </div>
  );
}

export default function Marquee() {
  return (
    <section
      aria-label="What we make"
      className="mx-auto w-[95%] overflow-hidden pt-[clamp(12px,3vw,28px)] sm:pt-[clamp(40px,5vw,72px)] [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
    >
      <div className="flex w-max animate-marquee motion-reduce:animate-none">
        <Group />
        <Group copy />
      </div>
    </section>
  );
}
