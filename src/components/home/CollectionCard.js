import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/components/cart/AddToCartButton";
import { productHref, productHrefForLayout } from "@/lib/products";

const rupees = new Intl.NumberFormat("en-LK", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export default function CollectionCard({ product, listing = false }) {
  const { slug, name, shortDescription, basePrice, image, layout } = product;
  const href = productHrefForLayout(layout) ?? productHref(slug);
  const from = new Intl.NumberFormat("en-LK", {
    maximumFractionDigits: 0,
  }).format(basePrice || 0);

  return (
    <article className="flex h-full flex-col bg-[#f6f5f2] text-[#111]">
      <Link href={href} className="flex flex-1 flex-col">
        <div className="relative aspect-[6/7] overflow-hidden">
          {listing && product.isNew ? (
            <span className="absolute top-3 left-3 z-[1] text-[12px] font-normal text-[#111]">
              New
            </span>
          ) : null}
          <Image
            src={image}
            alt={`${name} cover`}
            fill
            sizes="(max-width: 639px) 72vw, (max-width: 1023px) 40vw, 25vw"
            className="object-contain p-[18%]"
          />
        </div>

        <div className="mt-auto px-4 pt-4 md:px-5">
          <h3 className="w-fit max-w-[16rem] text-sm leading-[1.25] font-normal whitespace-normal text-[#111] ">
            {name}
          </h3>
          {listing ? (
            <p className="mt-1.5 flex flex-col gap-1 text-[12px] leading-[1.35]  text-[#111] md:text-[13px] font-medium">
              <span className="line-clamp-2 hidden md:block">{product.meta}</span>
              <span className="shrink-0 tabular-nums">From Rs {from}</span>
            </p>
          ) : (
            <p className="mt-1.5 line-clamp-2 max-w-[18rem] text-[10px] leading-[1.45] font-medium font-montreal uppercase text-mid md:text-[11px] text-ellipsis hidden">
              {shortDescription}
            </p>
          )}
        </div>
      </Link>

      {listing ? (
        <div className="pb-4" />
      ) : (
        <div className="mt-3 flex items-center justify-between gap-3 px-4 pb-4 md:px-5 md:pb-5">
          <AddToCartButton
            className="text-[12px] text-black"
            item={{
              key: slug,
              title: name,
              opts: shortDescription,
              price: basePrice,
              img: image,
            }}
          />
          <p className="shrink-0 text-[13px] leading-none font-medium whitespace-nowrap tabular-nums text-[#111] md:text-[14px]">
            LKR {rupees.format(basePrice)}
          </p>
        </div>
      )}
    </article>
  );
}
