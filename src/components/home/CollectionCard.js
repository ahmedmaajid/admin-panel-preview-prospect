import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/components/cart/AddToCartButton";
import { productHref, productHrefForLayout } from "@/lib/products";

const rupees = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function CollectionCard({ product }) {
  const { slug, name, shortDescription, basePrice, image, layout } = product;
  // Placeholder cards map to the catalogue product with the same layout
  const href = productHrefForLayout(layout) ?? productHref(slug);

  return (
    <article className="group flex flex-col rounded-[10px] bg-tint/30 p-2 transition-colors duration-500 ease-smooth hover:bg-tint/50 sm:p-2.5">
      <Link href={href} className="flex flex-col">
        <div className="px-2 pt-2 pb-3">
          <h3 className="truncate font-tight text-[16px] leading-tight font-medium text-ink sm:text-[17px]">
            {name}
          </h3>
          <p className="mt-1 line-clamp-2 font-tight font-medium text-[14px] leading-snug text-mid">
            {shortDescription}
          </p>

          <div className=" pt-3 pb-1.5">
            <p className="font-tight text-[15px] leading-none font-semibold whitespace-nowrap tabular-nums text-ink">
              From LKR {rupees.format(basePrice)}
            </p>
          </div>
        </div>

        <div className="relative aspect-[5/3] overflow-hidden rounded-[13px] bg-tint/40 sm:aspect-[4/4.4]">
          <Image
            src={image}
            alt={`${name} cover`}
            fill
            sizes="(max-width: 639px) 58vw, 20vw"
            className="object-contain p-3"
          />
        </div>
      </Link>
      <div className="mt-2 px-1 pb-0.5">
        <div className="rounded-full bg-tint/60 p-1">
          <AddToCartButton
            className="w-full justify-center rounded-full bg-bg px-4 py-2 font-tight text-[13px] text-ink"
            item={{
              key: slug,
              title: name,
              opts: shortDescription,
              price: basePrice,
              img: image,
            }}
          />
        </div>
      </div>
    </article>
  );
}
