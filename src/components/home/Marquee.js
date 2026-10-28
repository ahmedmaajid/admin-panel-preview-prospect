// import Image from "next/image";
// 
// // Endless scrolling strip of categories with a small cover between each.
// // Pure CSS: the list is rendered twice and the track slides by half its width.
// const items = [
//   { label: "Planners", cover: "hold", alt: "Hold planner cover" },
//   { label: "Gratitude journals", cover: "verdure", alt: "Verdure gratitude journal cover" },
//   { label: "Notebooks & diaries", cover: "aurea", alt: "Aurea notebook cover" },
//   { label: "Wedding planners", cover: "root", alt: "Root wedding planner cover" },
// ];
// 
// function Group({ copy }) {
//   return (
//     <div
//       aria-hidden={copy ? true : undefined}
//       className={`flex shrink-0 items-center gap-6 pr-6 sm:gap-10 sm:pr-10 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-5 motion-reduce:px-5 ${copy ? "motion-reduce:hidden" : ""}`}
//     >
//       {items.map((item, i) => (
//         <div key={item.label} className="flex shrink-0 items-center gap-6 py-2 sm:gap-10">
//           <span className="text-[clamp(32px,5.8vw,78px)] leading-[1] font-normal tracking-[-0.025em] whitespace-nowrap text-ink motion-reduce:text-[24px]">
//             {item.label}
//           </span>
//           <Image
//             src={`/images/covers/${item.cover}-thumb.webp`}
//             width={161}
//             height={240}
//             sizes="(min-width: 1000px) 72px, (min-width: 640px) 56px, 42px"
//             alt=""
//             aria-hidden="true"
//             className={`h-[62px] w-auto shrink-0 object-contain sm:h-[84px] lg:h-[108px] motion-reduce:h-10 ${i % 2 ? "rotate-3" : "-rotate-3"}`}
//           />
//         </div>
//       ))}
//     </div>
//   );
// }
// 
// export default function Marquee() {
//   return (
//     <section
//       aria-label="What we make"
//       className="relative w-full min-w-0 overflow-hidden bg-bg py-5 font-montreal sm:py-9 lg:py-11"
//     >
//       <div className="[mask-image:linear-gradient(90deg,transparent,#000_24px,#000_calc(100%-24px),transparent)] sm:[mask-image:linear-gradient(90deg,transparent,#000_48px,#000_calc(100%-48px),transparent)] motion-reduce:[mask-image:none]">
//         <div className="flex w-max animate-marquee [animation-duration:56s] hover:[animation-play-state:paused] sm:[animation-duration:72s] motion-reduce:w-full motion-reduce:animate-none">
//           <Group />
//           <Group copy />
//         </div>
//       </div>
//     </section>
//   );
// }

import Image from "next/image";

const items = [
  { label: "MADE FOR YOUR KIND OF YEAR", cover: "hold" },
  { label: "PLANNERS, NOTEBOOKS & MORE", cover: "verdure" },
];

function Group({ copy = false }) {
  return (
    <div aria-hidden={copy || undefined} className="flex shrink-0 items-center gap-7 pr-7 sm:gap-10 sm:pr-10">
      {items.map((item, index) => (
        <span key={item.label} className="flex shrink-0 items-center gap-7 py-2 sm:gap-10">
          <span className="whitespace-nowrap font-montreal text-[clamp(26px,4.2vw,54px)] leading-none font-medium tracking-[-0.055em] text-black uppercase sm:font-semibold">{item.label}</span>
          <Image
            src={`/images/covers/${item.cover}-thumb.webp`}
            width={161}
            height={240}
            sizes="(min-width: 1024px) 60px, (min-width: 640px) 48px, 36px"
            alt=""
            aria-hidden="true"
            className={`h-[54px] w-auto shrink-0 object-contain sm:h-[72px] lg:h-[90px] ${index % 2 ? "rotate-3" : "-rotate-3"}`}
          />
        </span>
      ))}
    </div>
  );
}

export default function Marquee() {
  return (
    <section aria-label="Colour Press collections" className="overflow-hidden  py-3 sm:py-4">
      <div className="flex w-max animate-marquee items-center [animation-duration:28s] hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none motion-reduce:justify-center">
        <Group />
        <div className="motion-reduce:hidden"><Group copy /></div>
      </div>
    </section>
  );
}
