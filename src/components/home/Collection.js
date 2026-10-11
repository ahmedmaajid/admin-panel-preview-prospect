import Image from "next/image";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import CollectionCard from "@/components/home/CollectionCard";
import { site } from "@/lib/site";

// Placeholder until products load from MongoDB. Fields match Product: name, slug, shortDescription, basePrice, layout, images.
const products = [
  {
    slug: "hold-gratitude-journal",
    layout: "notebook",
    name: "Hold Gratitude Journal",
    shortDescription: "A gratitude journal for the year ahead.",
    basePrice: 2600,
    image: "/images/covers/hold-thumb.webp",
  },
  {
    slug: "verdure-weekly-planner",
    layout: "weekly",
    name: "Verdure Weekly Planner",
    shortDescription: "A weekly planner, made to order.",
    basePrice: 2600,
    image: "/images/covers/verdure-thumb.webp",
  },
  {
    slug: "aurea-dated-diary",
    layout: "dated-full",
    name: "Aurea Dated Diary",
    shortDescription: "A dated diary with one day per page.",
    basePrice: 2800,
    image: "/images/covers/aurea-thumb.webp",
  },
  {
    slug: "root-daily-planner",
    layout: "daily",
    name: "Root Daily Planner",
    shortDescription: "A daily planner for the year ahead.",
    basePrice: 2700,
    image: "/images/covers/root-thumb.webp",
  },
  {
    slug: "hold-notebook-planner",
    layout: "notebook-planner",
    name: "Hold Notebook Planner",
    shortDescription: "An undated notebook planner.",
    basePrice: 2700,
    image: "/images/covers/hold-thumb.webp",
  },
  {
    slug: "verdure-notebook",
    layout: "notebook",
    name: "Verdure Notebook",
    shortDescription: "A notebook with a choice of inner pages.",
    basePrice: 2600,
    image: "/images/covers/verdure-thumb.webp",
  },
];

export default function Collection() {
  const year = site.collectionYear;

  return (
    <Container
      as="section"
      id="collection"
      aria-labelledby="collection-title"
      className="relative pt-[clamp(112px,13vw,180px)] pb-[clamp(48px,6vw,96px)]"
    >
      <div className="reveal flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2
          id="collection-title"
          className="min-w-0 text-[clamp(26px,8vw,44px)] leading-[1.08] font-medium tracking-tight text-head"
        >
          <span className="block font-tight font-normal whitespace-nowrap">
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
          </span>
          <span className="block font-normal whitespace-nowrap text-subtle">
            made to live in.
          </span>
        </h2>
        <p className="max-w-[24rem] shrink-0 text-[11px] font-medium uppercase leading-[1.45] md:text-[13px] lg:max-w-[20rem]">
          Planners, diaries and journals for the year ahead. Choose your layout,
          cover and binding, then add your name in foil. Made to order for you.
        </p>
      </div>

      <div className="reveal mt-8">
        <Button href="/shop/planners">Shop all planners</Button>
      </div>

      <ul className="mt-[clamp(32px,4vw,56px)] -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex snap-x snap-mandatory gap-(--gap) overflow-x-auto scroll-px-[calc(var(--spacing-inset)+var(--spacing-fp))] px-[calc(var(--spacing-inset)+var(--spacing-fp))] [--gap:clamp(12px,1.4vw,20px)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {products.map((p, i) => {
          return (
            <li
              key={p.slug}
              className="reveal w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-[calc((100%-3*var(--gap))/4)]"
              style={{ "--d": `${0.04 + i * 0.05}s` }}
            >
              <CollectionCard product={p} />
            </li>
          );
        })}
      </ul>
    </Container>
  );
}
