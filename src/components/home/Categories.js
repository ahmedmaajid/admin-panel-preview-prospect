import Image from "next/image";
import { cloudinaryImageDelivery, isCloudinaryImage } from "@/lib/cloudinary-image";
import Link from "next/link";
import CategoriesTrack from "@/components/home/CategoriesTrack";

const categories = [
  {
    number: "01",
    slug: "planners",
    name: "2027 Planners",
    title: "2027 Planners. Daily, weekly or dated.",
    image: "/images/covers/verdure-thumb.webp",
    alt: "2027 Colour Press year planner",
    details: [
      {
        label: "Layouts",
        text: "Daily, weekly or dated.",
      },
      {
        label: "Cover",
        text: "Choose a cover, or send your own.",
      },
    ],
  },
  {
    number: "02",
    slug: "notebooks",
    name: "Notebooks",
    title: "Notebooks for the desk. Ruled, dotted, blank or mixed pages.",
    image: "/images/categories/notebooks.webp",
    alt: "Colour Press notebook",
    details: [
      {
        label: "Pages",
        text: "Ruled, dotted, blank or mixed, ready for everyday writing.",
      },
      {
        label: "Binding",
        text: "Softcover or hardcover, made when you order.",
      },
    ],
  },
  {
    number: "03",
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
    number: "04",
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
      className="w-full px-4 pt-[clamp(112px,13vw,180px)] pb-6 text-black md:px-8 md:pb-10"
    >
      <CategoriesTrack
        header={
      <header className="mb-8 flex flex-col gap-4 md:mb-12 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
        <h2
          id="categories-title"
          className="min-w-0 font-serif italic text-[clamp(34px,3.8vw,48px)] leading-[1] font-normal tracking-[-0.018em] text-black"
        >
          <span className="block font-normal whitespace-nowrap">
            Made for you,
            <span className="ml-[0.22em] inline-flex items-end align-baseline">
              <Image
                src="/images/categories/dot-love.webp"
                alt=""
                width={64}
                height={64}
                className="size-[0.74em] rounded-full object-cover ring-2 ring-bg"
              />
              <Image
                src="/images/categories/dot-gift.webp"
                alt=""
                width={64}
                height={64}
                className="-ml-[0.28em] size-[0.74em] rounded-full object-cover ring-2 ring-bg"
              />
            </span>
          </span>
          <span className="block font-normal text-black lowercase italic">
            or for someone you love.
          </span>
        </h2>
        <p className="max-w-[24rem] glacial-medium text-[13px] font-normal uppercase tracking-[0.04em] leading-[1.45]">
          A notebook for quiet mornings, paper with your name on it, or a gift
          already ready to give. Three ways to shop Colour Press, each made to
          order.
        </p>
      </header>
        }
      >
        {categories.map((item) => (
          <Link
            key={item.number}
            href={`/shop/${item.slug}`}
            className="flex w-[75vw] shrink-0 snap-start flex-col gap-3 rounded-sm bg-white p-3 font-sans text-black md:w-[clamp(320px,32vw,460px)] md:gap-4 md:p-4"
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
                className="text-5xl font-light leading-none md:text-6xl"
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

            <div className="relative aspect-[16/9] w-full overflow-hidden bg-tint/40 mt-auto">
              <Image
                src={cloudinaryImageDelivery(item.image, 640)}
                alt={item.alt}
                fill
                unoptimized={isCloudinaryImage(item.image)}
                sizes="(min-width: 768px) 32vw, 75vw"
                className="object-contain p-3"
              />
            </div>
          </Link>
        ))}
      </CategoriesTrack>
    </section>
  );
}
