import Image from "next/image";

const PROFILE = "https://www.instagram.com/colourpress_stationery/";

const posts = [
  { src: "/images/categories/notebooks.webp", alt: "An open notebook on a desk", href: PROFILE },
  { src: "/images/categories/gift-sets.webp", alt: "A wrapped gift set", href: PROFILE },
  { src: "/images/home/hero.webp", alt: "A notebook on linen in morning light", href: PROFILE },
  { src: "/images/categories/personalised.webp", alt: "A personalised cover", href: PROFILE },
  { src: "/images/corporate/gift-packaging.webp", alt: "Gift packaging arranged together", href: PROFILE },
  { src: "/images/covers/aurea-thumb.webp", alt: "The Aurea cover", href: PROFILE },
];

export default function InstaRow() {
  return (
    <section aria-label="Instagram" className="bg-stage py-12 lg:py-16">
      <div className="flex flex-col lg:flex-row lg:items-center">
        <div className="mb-6 w-[220px] shrink-0 px-4 lg:mb-0 lg:px-8">
          <p className="font-serif text-[clamp(30px,3vw,42px)] leading-[1] font-normal tracking-[-0.02em] text-[#111]">
            <span className="block font-normal">Stay inspired</span>
            <a href={PROFILE} target="_blank" rel="noopener noreferrer" className="block italic text-brand-teal-dark">
              @colourpress
            </a>
          </p>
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
