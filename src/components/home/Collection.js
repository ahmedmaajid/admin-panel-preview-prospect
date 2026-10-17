import Image from "next/image";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import CollectionCard from "@/components/home/CollectionCard";
import { site } from "@/lib/site";
import { getAllProducts } from "@/lib/products";

export default async function Collection() {
  const year = site.collectionYear;
  const catalogue = await getAllProducts();
  const products = catalogue
    .filter((product) => product.category === "planners")
    .map((product) => ({
      slug: product.slug,
      name: product.name,
      shortDescription: product.shortDescription,
      basePrice: product.basePrice,
      image: product.images?.[0]?.url,
    }));

  return (
    <Container
      as="section"
      id="collection"
      aria-labelledby="collection-title"
      className="relative pt-[clamp(48px,6vw,96px)] pb-[clamp(48px,6vw,96px)]"
    >
      <div className="reveal flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2
          id="collection-title"
          className="min-w-0 font-serif text-[clamp(42px,5.2vw,68px)] leading-[0.98] font-normal tracking-[-0.025em] text-head"
        >
          <span className="block font-normal md:whitespace-nowrap">
            The {year} planners
            <span className="ml-[0.22em] inline-flex items-end align-baseline">
              <Image
                src="/images/covers/root-thumb.webp"
                alt=""
                width={64}
                height={80}
                className="size-[0.74em] rounded-full object-cover ring-2 ring-bg"
              />
              <Image
                src="/images/covers/hold-thumb.webp"
                alt=""
                width={64}
                height={80}
                className="-ml-[0.28em] size-[0.74em] rounded-full object-cover ring-2 ring-bg"
              />
            </span>
          </span>
          <span className="block font-normal italic text-subtle md:whitespace-nowrap">
            made to live in.
          </span>
        </h2>
        <p className="max-w-[32rem] shrink-0 font-glacial text-[14px] leading-[21px] font-normal tracking-[-0.255px] text-ink">
          Planners, diaries and journals for the year ahead. Choose your layout,
          cover and binding, then add your name in foil. Made to order for you.
        </p>
      </div>

      <div className="reveal mt-8">
        <Button compact variant="outline" href="/shop/planners" className="font-glacial font-normal! tracking-[-0.015em]!">Shop all planners</Button>
      </div>

      <ul className="mt-[clamp(32px,4vw,56px)] -mx-[calc(var(--spacing-inset)+var(--spacing-fp))] flex snap-x snap-mandatory gap-(--gap) overflow-x-auto scroll-px-[calc(var(--spacing-inset)+var(--spacing-fp))] px-[calc(var(--spacing-inset)+var(--spacing-fp))] [--gap:2px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {products.map((p, i) => {
          return (
            <li
              key={p.slug}
              className="reveal w-[72%] shrink-0 snap-start sm:w-[40%] lg:w-[calc((100%-3*var(--gap))/4)]"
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
