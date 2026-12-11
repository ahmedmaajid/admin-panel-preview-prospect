import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/components/cart/AddToCartButton";
import { cloudinaryImageDelivery, isCloudinaryImage } from "@/lib/cloudinary-image";

const rupees = new Intl.NumberFormat("en-LK", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export default function CollectionCard({ product, listing = false, home = false, compact = false, priority = false, imageSizes }) {
  const { slug, name, shortDescription, basePrice, image } = product;
  const cardImage = cloudinaryImageDelivery(image, 640);
  const href = product.href || `/products/${encodeURIComponent(slug)}`;
  const Heading = listing ? "h2" : "h3";
  const from = new Intl.NumberFormat("en-LK", {
    maximumFractionDigits: 0,
  }).format(basePrice || 0);

  if (home) {
    return (
      <article className={`h-full min-w-0 text-[#111] ${compact ? "border border-[#e5e1da] bg-[#f3f2ef] shadow-none" : "bg-neutral-50"}`}>
        <Link href={href} className="block h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          <div className={`relative overflow-hidden ${compact ? "aspect-square bg-[#f3f2ef]" : "aspect-[3/4] bg-neutral-50"}`}>
            <Image src={cardImage} alt={product.imageAlt || `${name} cover`} fill unoptimized={isCloudinaryImage(image)} loading={priority ? "eager" : "lazy"} sizes={imageSizes || "(max-width: 639px) 72vw, (max-width: 767px) 40vw, 25vw"} className={`object-contain ${compact ? "p-2 sm:p-3" : "p-3 sm:p-4"}`} />
          </div>
          <div className={`${compact ? "px-2 pt-2.5 pb-2.5 sm:px-3 sm:pt-3 sm:pb-3" : "min-h-[92px] px-3 py-4 sm:min-h-[104px] sm:px-4 sm:py-5"} font-montreal`}>
            <h3 className={`${compact ? "text-[16px] sm:text-[19px]" : "line-clamp-1 text-[15px] sm:text-[19px]"} leading-[1.2] font-normal`}>{name}</h3>
            <div className={`${compact ? "mt-0.5 space-y-1.5" : "mt-1 flex items-end justify-between gap-3"}`}>
              <p className={`${compact ? "text-[12px] leading-[1.4] sm:text-[13px]" : "line-clamp-2 min-w-0 text-[11px] leading-[1.4] sm:text-[12px]"} text-[#68655f] uppercase`}>{shortDescription}</p>
              <span className={`${compact ? "block" : "shrink-0"} text-[13px] leading-none text-[#68655f] sm:text-[14px]`}>{product.quoteOnly ? "Quote" : `Rs ${from}`}</span>
            </div>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article
      className={`flex h-full w-full min-w-0 flex-col text-[#111] ${
        listing
          ? "bg-[#f2f0eb] p-1"
          : `${home ? "bg-[#faf7f1]" : "bg-[#f6f5f2]"} ${home ? "pb-4" : "px-0.5 pb-3 sm:px-1 sm:pb-4"}`
      }`}
    >
      <Link href={href} className="flex min-w-0 flex-1 flex-col">
        <div className={`relative overflow-hidden ${home ? "aspect-[4/5]" : "aspect-[6/7]"}`}>
          {listing && product.isNew ? (
            <span className="absolute top-3 left-3 z-[1] font-montreal text-[10px] font-normal tracking-[0.04em] text-[#fff] uppercase sm:text-[11px] bg-[#17b7ab] py-.5 px-2 rounded-full">
              New
            </span>
          ) : null}
          <Image
            src={cardImage}
            alt={product.imageAlt || `${name} cover`}
            fill
            unoptimized={isCloudinaryImage(image)}
            loading={priority ? "eager" : "lazy"}
            sizes={imageSizes || "(max-width: 639px) 50vw, (max-width: 1023px) 40vw, 20vw"}
            className="object-contain p-3 sm:p-4"
          />
        </div>

        <div className={`mt-auto min-w-0 ${listing ? "px-2 pt-3 pb-3 sm:px-4 sm:pt-3.5" : home ? "px-4 pt-4 sm:px-5" : "px-1 pt-3.5 sm:px-1.5"}`}>
          <Heading title={name} className={`max-w-full font-montreal text-[14px] leading-[1.25] font-normal tracking-normal text-[#111] sm:text-[16px] ${listing ? "line-clamp-2" : "max-w-[16rem] whitespace-normal"}`}>
            {listing ? product.cardName || name : name}
          </Heading>
          {listing ? (
            <p className="mt-1.5 flex min-w-0 flex-col gap-1 font-normal">
              <span title={shortDescription} className="line-clamp-2 font-montreal text-[11px] leading-[1.4] tracking-normal text-[#5f5c56] uppercase sm:text-[12px]">{shortDescription}</span>
              <span className="shrink-0 text-right font-montreal text-[13px] tracking-[-0.015em] text-[#111] normal-case sm:text-[14px]">{product.quoteOnly ? "Request a quote" : `From Rs ${from}`}</span>
            </p>
          ) : (
            <p className={`mt-1.5 line-clamp-2 max-w-[18rem] text-ellipsis font-montreal font-normal tracking-normal ${home ? "text-[11px] leading-[1.35] text-[#68655f]" : "text-[10px] leading-[1.45] text-[#111] uppercase md:text-[11px]"}`}>
              {shortDescription}
            </p>
          )}
        </div>
      </Link>

      {listing ? (
        <div />
      ) : (
        <div className={`mt-3 flex items-center justify-between gap-3 ${home ? "px-4 sm:px-5" : "px-1 sm:px-1.5"}`}>
          {home || product.href ? <Link href={href} className="inline-flex min-h-7 items-center font-montreal text-[12px] tracking-normal text-black underline underline-offset-4">Choose options</Link> : <AddToCartButton
            className="font-montreal text-[12px] tracking-normal text-black"
            item={{
              key: slug,
              title: name,
              opts: shortDescription,
              price: basePrice,
              img: image,
            }}
          />}
            <p className="shrink-0 font-montreal text-[13px] leading-none font-normal whitespace-nowrap tracking-normal text-[#111] md:text-[14px]">
            LKR {rupees.format(basePrice)}
          </p>
        </div>
      )}
    </article>
  );
}
