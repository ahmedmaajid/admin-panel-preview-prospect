import Image from "next/image";
import Link from "next/link";

const categories = [
  {
    number: "01",
    slug: "notebooks",
    name: "Notebooks",
    title: "Notebooks for the desk. Ruled, blank or dotted pages.",
    image: "/images/categories/notebooks.webp",
    alt: "Colour Press notebook",
    details: [
      {
        label: "Pages",
        text: "Ruled, blank or dotted, ready for everyday writing.",
      },
      {
        label: "Binding",
        text: "Softcover or hardcover, made when you order.",
      },
    ],
  },
  {
    number: "02",
    slug: "personalised-stationery",
    name: "Personalised Stationery",
    title: "Your name, in foil. Monograms and sets made yours.",
    image: "/images/categories/personalised.webp",
    alt: "Personalised Colour Press stationery",
    details: [
      {
        label: "Foil",
        text: "Your name pressed in gold foil on the cover.",
      },
      {
        label: "Sets",
        text: "Notecards and paper, finished for you.",
      },
    ],
  },
  {
    number: "03",
    slug: "gift-sets",
    name: "Gift Sets",
    title: "A gift, already ready. Planner and pen, wrapped to give.",
    image: "/images/categories/gift-sets.webp",
    alt: "Colour Press gift set",
    details: [
      {
        label: "Wrapped",
        text: "Packed in a gift box, ready to hand over.",
      },
      {
        label: "Made",
        text: "Chosen and finished when you order.",
      },
    ],
  },
];

export default function Categories() {
  return (
    <section
      id="categories"
      aria-labelledby="categories-title"
      className="w-full bg-[linear-gradient(180deg,var(--color-bg),#f6f1eb_14%,#f6f1eb_86%,var(--color-bg))] px-4 pt-[clamp(112px,13vw,180px)] pb-6 text-black md:px-8 md:pb-10"
    >
      <header className="mb-8 flex flex-col gap-4 md:mb-12 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2
          id="categories-title"
          className="min-w-0 text-[clamp(26px,8vw,44px)] leading-[1.08] font-medium tracking-tight text-head"
        >
          <span className="block font-tight font-normal whitespace-nowrap">
            Made for you,
            <span className="mx-[0.16em] inline-flex items-center align-[-0.14em]">
              <Image
                src="/images/categories/dot-love.webp"
                alt=""
                width={64}
                height={64}
                className="size-[1.05em] rounded-full object-cover ring-2 ring-bg"
              />
              <Image
                src="/images/categories/dot-gift.webp"
                alt=""
                width={64}
                height={64}
                className="-ml-[0.52em] size-[1.05em] rounded-full object-cover ring-2 ring-bg"
              />
            </span>
          </span>
          <span className="block font-normal whitespace-nowrap text-subtle">
            or for someone you love.
          </span>
        </h2>
        <p className="max-w-[24rem] text-[11px] font-medium uppercase leading-[1.45] md:text-[13px]">
          A notebook for quiet mornings, paper with your name on it, or a gift
          already ready to give. Three ways to shop Colour Press, each made to
          order.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
        {categories.map((item) => (
          <Link
            key={item.number}
            href={`/shop/${item.slug}`}
            className="flex flex-col gap-4 rounded-sm bg-white p-3 text-black md:p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex max-w-[55%] flex-col gap-2">
                <span className="text-[13px] text-neutral-400">Category</span>
                <h3 className="text-base font-medium leading-[1.15] md:text-lg">
                  {item.title}
                </h3>
              </div>

              <span
                aria-hidden="true"
                className="text-6xl font-light leading-none md:text-7xl"
              >
                {item.number}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-3">
              {item.details.map((detail) => (
                <div key={detail.label} className="flex flex-col gap-1">
                  <dt className="text-[13px] text-neutral-400">
                    {detail.label}
                  </dt>
                  <dd className="text-[15px] leading-[1.35]">
                    {detail.text}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="relative aspect-[4/3] w-full overflow-hidden bg-tint/40">
              <Image
                src={item.image}
                alt={item.alt}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-contain p-4"
              />
            </div>
          </Link>
        ))}
      </div>

      <p className="mx-auto mt-10 max-w-2xl px-4 text-center text-[11px] font-medium uppercase leading-[1.45] md:mt-14 md:text-[13px]">
        Take your time. A notebook for the mornings you want to write in, paper
        with your name on it, or a gift you can hand over today. Whatever you
        choose, we make it for you.
      </p>
    </section>
  );
}
