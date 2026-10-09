// import Image from "next/image";
// import Link from "next/link";
// import Container from "@/components/ui/Container";
// import { site } from "@/lib/site";

// // Placeholder until products load from MongoDB. Names follow Colour Press's real ranges.
// const products = [
//   { slug: "hold-gratitude-journal", cover: "hold", name: "Hold Gratitude Journal", details: ["Gratitude journal", "A5"], price: 4500 },
//   { slug: "verdure-weekly-planner", cover: "verdure", name: "Verdure Weekly Planner", details: ["Weekly planner", "Spiral bound"], price: 4800 },
//   { slug: "aurea-dated-diary", cover: "aurea", name: "Aurea Dated Diary, Full Page", details: ["Dated diary", "Hardcover"], price: 5200 },
//   { slug: "root-daily-planner", cover: "root", name: "Root Daily Planner", details: ["Daily planner", "Hardcover"], price: 4900 },
//   { slug: "hold-wedding-planner", cover: "hold", name: "Hold Wedding Planner", details: ["Wedding planner", "Hardcover"], price: 6500 },
//   { slug: "verdure-personalised-notebook", cover: "verdure", name: "Verdure Personalised Notebook", details: ["Notebook", "Dotted"], price: 3200 },
//   { slug: "aurea-notebook-planner", cover: "aurea", name: "Aurea Notebook Planner", details: ["Notebook planner", "Softcover"], price: 4200 },
//   { slug: "root-dated-diary-half", cover: "root", name: "Root Dated Diary, Half Page", details: ["Dated diary", "Spiral bound"], price: 4600 },
// ];

// const rupees = new Intl.NumberFormat("en-LK");
// const DOT = " \u00b7 ";

// export default function Collection() {
//   const year = site.collectionYear;

//   return (
//     <Container
//       as="section"
//       id="collection"
//       aria-label={`${year} year planners`}
//       className="py-[clamp(72px,9vw,144px)]"
//     >
//       {/* Header: small italic note bottom-left, two-tone statement on the right */}
//       <div className="reveal flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
//         <p className="order-2 max-w-[15rem]  text-[16px] leading-[1.3] text-mid italic md:order-1">
//           Made to order in Colombo, with your name in foil.
//         </p>
//         <h2 className="order-1 max-w-[22ch] text-[clamp(28px,3.2vw,48px)] leading-[1.08] font-medium tracking-[-0.045em] md:order-2">
//           <span className="text-taupe">The {year} Collection, </span>
//           <span className="text-head">planners made to be lived in.</span>
//         </h2>
//       </div>

//       {/* Scrollable row: about 6 small square cards visible on desktop, 2 on mobile */}
//       <ul className="mt-[clamp(32px,4vw,56px)] -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex snap-x snap-mandatory gap-[clamp(10px,1.2vw,18px)] overflow-x-auto scroll-px-[calc(var(--spacing-inset)+var(--spacing-fp))] px-[calc(var(--spacing-inset)+var(--spacing-fp))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
//         {products.map((p, i) => (
//           <li
//             key={p.slug}
//             className="reveal w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-[calc((100%-5*18px)/6.3)]"
//             style={{ "--d": `${0.04 + i * 0.05}s` }}
//           >
//             <Link href={`/shop/planners/${p.slug}`} className="group block">
//               <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[clamp(12px,1.2vw,18px)] bg-[#fbf8f4]">
//                 <Image
//                   src={`/images/covers/${p.cover}-thumb.webp`}
//                   alt={`${p.name} ${year} cover`}
//                   width={164}
//                   height={244}
//                   sizes="(max-width: 639px) 50vw, 20vw"
//                   className="h-[70%] w-auto rounded-[2px] object-cover transition-transform duration-700 ease-smooth group-hover:scale-[1.04]"
//                 />
//               </div>
//               <div className="mt-3.5 flex flex-col gap-1">
//                 <h3 className="text-[13.5px] leading-snug font-medium tracking-[-0.01em] text-head">
//                   {p.name}
//                 </h3>
//                 <p className="truncate text-[12px] whitespace-nowrap text-mid">
//                   {p.details.join(DOT)}
//                 </p>
//                 <p className="text-[13.5px] leading-none font-medium whitespace-nowrap tabular-nums text-black">
//                   Rs {rupees.format(p.price)}
//                 </p>
//               </div>
//             </Link>
//           </li>
//         ))}
//       </ul>

//       <Link
//         href="/shop/planners"
//         className="reveal mt-8 inline-block text-[14px] font-medium text-ink transition-opacity hover:opacity-60"
//       >
//         Shop all planners
//       </Link>
//     </Container>
//   );
// }

import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/components/cart/AddToCartButton";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import { site } from "@/lib/site";

// Placeholder until products load from MongoDB. Names follow Colour Press's real ranges.
const products = [
  {
    slug: "hold-gratitude-journal",
    cover: "hold",
    name: "Hold Gratitude Journal",
    details: ["Gratitude journal", "A5"],
    price: 4500,
  },
  {
    slug: "verdure-weekly-planner",
    cover: "verdure",
    name: "Verdure Weekly Planner",
    details: ["Weekly planner", "Spiral bound"],
    price: 4800,
  },
  {
    slug: "aurea-dated-diary",
    cover: "aurea",
    name: "Aurea Dated Diary, Full Page",
    details: ["Dated diary", "Hardcover"],
    price: 5200,
  },
  {
    slug: "root-daily-planner",
    cover: "root",
    name: "Root Daily Planner",
    details: ["Daily planner", "Hardcover"],
    price: 4900,
  },
  {
    slug: "hold-wedding-planner",
    cover: "hold",
    name: "Hold Wedding Planner",
    details: ["Wedding planner", "Hardcover"],
    price: 6500,
  },
  {
    slug: "verdure-personalised-notebook",
    cover: "verdure",
    name: "Verdure Personalised Notebook",
    details: ["Notebook", "Dotted"],
    price: 3200,
  },
  {
    slug: "aurea-notebook-planner",
    cover: "aurea",
    name: "Aurea Notebook Planner",
    details: ["Notebook planner", "Softcover"],
    price: 4200,
  },
  {
    slug: "root-dated-diary-half",
    cover: "root",
    name: "Root Dated Diary, Half Page",
    details: ["Dated diary", "Spiral bound"],
    price: 4600,
  },
];

const rupees = new Intl.NumberFormat("en-LK");
const DOT = " \u00b7 ";

export default function Collection() {
  const year = site.collectionYear;

  return (
    <Container
      as="section"
      id="collection"
      aria-label={`${year} year planners`}
      className="relative isolate overflow-hidden py-[clamp(48px,6vw,96px)] sm:py-section"
    >
      {/* Header: small note bottom-left, two-tone statement on the right */}
      <div className="reveal flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <p className="order-2 max-w-[16rem] text-[14px] leading-[1.45] text-mid md:order-1">
          Made to order in Colombo, with your name in foil.
        </p>
        <h2 className="order-1 max-w-[22ch] text-[clamp(28px,3.2vw,48px)] leading-[1.08] font-medium tracking-[-0.045em] md:order-2">
          <span className="text-taupe">The {year} Collection, </span>
          <span className="text-head">planners made to be lived in.</span>
        </h2>
      </div>

      {/* Scrollable row: 4 cards visible on laptop, 1.3 on mobile */}
      <ul className="mt-[clamp(32px,4vw,56px)] -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex snap-x snap-mandatory gap-(--gap) overflow-x-auto scroll-px-[calc(var(--spacing-inset)+var(--spacing-fp))] px-[calc(var(--spacing-inset)+var(--spacing-fp))] [--gap:clamp(10px,1.2vw,16px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {products.map((p, i) => (
          <li
            key={p.slug}
            className="reveal w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-[calc((100%-3*var(--gap))/4)]"
            style={{ "--d": `${0.04 + i * 0.05}s` }}
          >
            {/* Whole card shares one background; image floats on it (needs transparent PNG/WebP) */}
            <div className="group flex h-full flex-col rounded-[clamp(10px,1vw,14px)] bg-[#f6f3ee] p-[clamp(14px,1.4vw,20px)]">
              <Link href={`/shop/planners/${p.slug}`} className="block">
                <div className="grid aspect-[5/4] place-items-center">
                  <Image
                    src={`/images/covers/${p.cover}-thumb.webp`}
                    alt={`${p.name} ${year} cover`}
                    width={164}
                    height={244}
                    sizes="(max-width: 639px) 40vw, 14vw"
                    className="h-[88%] w-auto object-contain transition-transform duration-700 ease-smooth group-hover:scale-[1.04]"
                  />
                </div>
                <div className="mt-5 flex items-start justify-between gap-3">
                  <h3 className="text-[clamp(17px,1.4vw,20px)] leading-tight font-medium tracking-[-0.03em] text-head">{p.name}</h3>
                  <p className="pt-1 text-[13px] leading-none font-medium whitespace-nowrap tabular-nums text-black">
                    Rs {rupees.format(p.price)}
                  </p>
                </div>
                <p className="mt-2 text-[13px] leading-[1.5] text-mid">{p.details.join(DOT)}</p>
              </Link>
              <AddToCartButton
                className="mt-auto self-start pt-4"
                item={{
                  key: p.slug,
                  title: p.name,
                  opts: p.details.join(DOT),
                  price: p.price,
                  img: `/images/covers/${p.cover}-thumb.webp`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>

      <div className="reveal mt-8">
        <Button href="/shop/planners">Shop all planners</Button>
      </div>
    </Container>
  );
}
