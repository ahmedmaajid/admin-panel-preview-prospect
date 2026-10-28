import Image from "next/image";

const PROFILE = "https://www.instagram.com/colourpress_stationery/";

const posts = [
  { src: "/images/products/hd/spiral-planners-trio-navy-ivory-maroon.webp", alt: "Navy, ivory and maroon spiral planners", href: PROFILE },
  { src: "/images/products/hd/hardcover-planner-mustard-pattern-styled.webp", alt: "A patterned mustard planner styled for everyday use", href: PROFILE },
  { src: "/images/products/hd/spiral-planner-navy-cream-linen.webp", alt: "A navy spiral planner on cream linen", href: PROFILE },
  { src: "/images/products/hd/hardbound-planner-green-gold-foil.webp", alt: "A green hardbound planner with gold foil lettering", href: PROFILE },
  { src: "/images/products/hd/spiral-planners-ivory-maroon-foil-name.webp", alt: "Ivory and maroon planners with personalised foil names", href: PROFILE },
  { src: "/images/products/hd/hardbound-planner-green-flatlay.webp", alt: "A green hardbound planner arranged flat", href: PROFILE },
];

export default function InstaRow() {
  return (
    <section aria-labelledby="instagram-title" className="bg-stage py-12 lg:py-16">
      <div className="flex flex-col lg:flex-row lg:items-center">
        <div className="mb-6 w-[220px] shrink-0 px-4 lg:mb-0 lg:px-8">
          <h2 id="instagram-title" className="font-montreal text-[16px] leading-[1.15] font-normal tracking-normal text-[#111]">
            <span className="block font-normal">Stay inspired</span>
            <a href={PROFILE} target="_blank" rel="noopener noreferrer" className="block text-brand-teal-dark">
              @colourpress
            </a>
          </h2>
        </div>

        <ul className="flex snap-x snap-mandatory gap-0.5 overflow-x-auto pl-4 [scrollbar-width:none] lg:grid lg:min-w-0 lg:flex-1 lg:grid-cols-6 lg:overflow-visible lg:pl-0 [&::-webkit-scrollbar]:hidden">
          {posts.map((post) => (
            <li key={post.src} className="w-[48%] shrink-0 snap-start lg:w-auto">
              <a
                href={post.href}
                target="_blank"
                rel="noopener noreferrer"
                className="relative block aspect-square overflow-hidden"
              >
                <Image
                  src={post.src}
                  alt={post.alt}
                  fill
                  sizes="(min-width: 1024px) 16vw, 48vw"
                  className="object-cover transition-opacity duration-300 hover:opacity-80"
                />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
