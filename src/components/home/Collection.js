import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/components/cart/AddToCartButton";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import { site } from "@/lib/site";

// Placeholder until products load from MongoDB. Prices are the client's softcover "from" prices.
const products = [
  { slug: "hold-gratitude-journal", cover: "hold", name: "Hold Gratitude Journal", details: ["Gratitude journal", "Hardcover"], price: 2600 },
  { slug: "verdure-weekly-planner", cover: "verdure", name: "Verdure Weekly Planner", details: ["Weekly planner", "Spiral or hard bound"], price: 2600 },
  { slug: "aurea-dated-diary", cover: "aurea", name: "Aurea Dated Diary", details: ["One day per page", "Hardcover"], price: 2800 },
  { slug: "root-daily-planner", cover: "root", name: "Root Daily Planner", details: ["Daily planner", "Softcover"], price: 2700 },
  { slug: "hold-notebook-planner", cover: "hold", name: "Hold Notebook Planner", details: ["Notebook planner", "Undated"], price: 2700 },
  { slug: "verdure-notebook", cover: "verdure", name: "Verdure Notebook", details: ["Notebook", "Softcover"], price: 2600 },
];

// Foil colours offered on every cover
const foils = [
  { name: "Gold", hex: "#B08D57" },
  { name: "Rose gold", hex: "#C39183" },
  { name: "Silver", hex: "#C8C8C8" },
];

const rupees = new Intl.NumberFormat("en-LK");
const DOT = " \u00b7 ";

export default function Collection() {
  const year = site.collectionYear;

  return (
    <Container
      as="section"
      id="collection"
      aria-labelledby="collection-title"
      className="relative pt-[clamp(72px,9vw,120px)] pb-[clamp(48px,6vw,96px)]"
    >
      <div className="reveal flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2
          id="collection-title"
          className="text-[clamp(28px,2.6vw,40px)] leading-[1.12] font-medium tracking-tight text-head"
        >
          <span className="block whitespace-nowrap">
            The {year} planners
            <span className="mx-[0.16em] inline-flex items-center align-[-0.14em]">
              <Image
                src="/images/covers/root-thumb.webp"
                alt=""
                width={64}
                height={80}
                className="size-[1.05em] rounded-full object-cover ring-2 ring-bg"
              />
              <Image
                src="/images/covers/hold-thumb.webp"
                alt=""
                width={64}
                height={80}
                className="-ml-[0.52em] size-[1.05em] rounded-full object-cover ring-2 ring-bg"
              />
            </span>
            made
          </span>
          <span className="block">to live in.</span>
        </h2>
        <p className="max-w-[22rem] text-[15px] leading-[1.55] font-medium text-head">
          “Planners, diaries and journals for the year ahead. Choose your layout, cover and binding, then add
          your name in foil. Made to order in Colombo.”
        </p>
      </div>

      <ul className="mt-[clamp(32px,4vw,56px)] -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex snap-x snap-mandatory gap-(--gap) overflow-x-auto scroll-px-[calc(var(--spacing-inset)+var(--spacing-fp))] px-[calc(var(--spacing-inset)+var(--spacing-fp))] [--gap:clamp(12px,1.4vw,20px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {products.map((p, i) => {
          const img = `/images/covers/${p.cover}-thumb.webp`;
          const href = `/shop/planners/${p.slug}`;
          return (
            <li
              key={p.slug}
              className="reveal group w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-[calc((100%-3*var(--gap))/4)]"
              style={{ "--d": `${0.04 + i * 0.05}s` }}
            >
              <Link href={href} className="block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[clamp(10px,1vw,14px)] bg-[#F6F3EE]">
                  <Image
                    src={img}
                    alt={`${p.name} ${year} cover`}
                    width={164}
                    height={244}
                    sizes="(max-width: 639px) 50vw, 18vw"
                    className="absolute top-1/2 left-1/2 h-[60%] w-auto -translate-x-1/2 -translate-y-1/2 object-contain transition-transform duration-700 ease-smooth group-hover:scale-[1.04]"
                  />
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <h3 className="truncate text-[15px] leading-tight font-medium tracking-[-0.02em] text-head">{p.name}</h3>
                  <p className="text-[14px] font-medium whitespace-nowrap tabular-nums text-black">
                    From Rs {rupees.format(p.price)}
                  </p>
                </div>
                <p className="mt-1.5 text-[13px] text-mid">{p.details.join(DOT)}</p>
              </Link>
              <div className="mt-3 flex items-center justify-between">
                <ul className="flex gap-1.5" aria-label="Foil colours">
                  {foils.map((f) => (
                    <li key={f.name} title={f.name} className="size-3 rounded-full" style={{ background: f.hex }}>
                      <span className="sr-only">{f.name}</span>
                    </li>
                  ))}
                </ul>
                <AddToCartButton
                  item={{ key: p.slug, title: p.name, opts: p.details.join(DOT), price: p.price, img }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="reveal mt-8">
        <Button href="/shop/planners">Shop all planners</Button>
      </div>
    </Container>
  );
}
