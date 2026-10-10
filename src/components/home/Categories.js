import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import { FROM_PRICE } from "@/config/pricing";

const rupees = new Intl.NumberFormat("en-LK");

// Category tiles. Slugs match the Category model; move to MongoDB once the shop pages exist.
const categories = [
  {
    slug: "notebooks",
    name: "Notebooks",
    line: "Ruled, blank or dotted",
    tag: `From Rs ${rupees.format(FROM_PRICE)}`,
    image: "/images/categories/notebooks.webp",
  },
  {
    slug: "personalised-stationery",
    name: "Personalised Stationery",
    line: "Monograms, made yours",
    tag: "Your name in foil",
    image: "/images/categories/personalised.webp",
  },
  {
    slug: "gift-sets",
    name: "Gift Sets",
    line: "Wrapped, ready to give",
    tag: "Gift box available",
    image: "/images/categories/gift-sets.webp",
  },
];

export default function Categories() {
  return (
    <Container
      as="section"
      id="categories"
      aria-labelledby="categories-title"
      className="pt-[clamp(112px,13vw,180px)] pb-[clamp(32px,4vw,64px)]"
    >
      <div>
        <div className="reveal flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <h2
            id="categories-title"
            className="min-w-0 text-[clamp(22px,6.6vw,44px)] leading-[1.08] font-medium tracking-tight text-head"
          >
            <span className="block font-tight font-normal whitespace-nowrap">
              {/* Pick your paper, */}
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
              {/* make it yours. */}
              or for someone you love.
            </span>
          </h2>
          <p className="max-w-[20rem] font-tight text-[16px] leading-[1.55] font-medium text-black">
            A notebook for quiet mornings, paper with your name on it, or a gift
            already ready to give. Made for you, in Colombo.
          </p>
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-5">
          {categories.map((c, i) => (
            <li
              key={c.slug}
              className={`reveal ${i === 2 ? "col-span-2 sm:col-span-1" : ""}`}
              style={{ "--d": `${0.04 + i * 0.06}s` }}
            >
              <Link
                href={`/shop/${c.slug}`}
                className="group block h-full rounded-t-[18px] rounded-b-[12px] bg-white p-1 transition-colors duration-500 ease-smooth hover:bg-white/80 sm:p-2.5"
              >
                <div
                  className={`relative overflow-hidden rounded-[13px] bg-tint/60 ${i === 2 ? "aspect-[16/9] sm:aspect-square" : "aspect-square"}`}
                >
                  <Image
                    src={c.image}
                    alt={c.name}
                    width={900}
                    height={900}
                    sizes="(max-width: 639px) 90vw, 30vw"
                    className="absolute inset-[12%] h-[76%] w-[76%] object-contain transition-transform duration-700 ease-smooth group-hover:scale-[1.04]"
                  />
                  <span className="hidden min-w-[424px]:inline-block absolute right-3 bottom-3 rounded-full bg-cream px-3 py-1.5  text-[13px] font-medium text-black">
                    {c.tag}
                  </span>
                </div>
                <h3 className="mt-3 px-1 text-[14px] min-w-[424px]:text-[16px] sm:text-[18px] leading-tight font-medium text-black">
                  {c.name}
                </h3>
                <p className={`mt-1 px-1 pb-1 text-ellipsis overflow-hidden font-medium font-tight text-[13px] min-w-[424px]:text-sm sm:text-[15px] text-mid ${i < 2 ? "max-[499px]:truncate" : ""}`}>
                  {c.line}
                </p>
                <span
                  className="shimmer relative mt-2.5 mb-1 ml-1 inline-flex overflow-hidden rounded-full bg-tint/50 px-3 py-1.5 text-[13px] font-medium whitespace-nowrap text-black transition-colors duration-500 ease-smooth group-hover:bg-tint"
                  style={{ "--shimmer-delay": `${i * 0.6}s` }}
                >
                  <span className="min-[500px]:hidden">Shop now</span>
                  <span className="hidden min-[500px]:inline">
                    Shop {c.name.toLowerCase()}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="reveal mt-8 inline-flex rounded-full bg-tint/60 p-1">
          <Button href="/shop" variant="light">
            Shop all categories
          </Button>
        </div>
      </div>
    </Container>
  );
}
