import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/product/ProductDetail";
import ProductAccordions from "@/components/product/ProductAccordions";
import { getProductSlugs, productHref, PRODUCT_CATEGORIES } from "@/lib/products";
import { getProductDetailBySlug } from "@/lib/product-detail";
import { getStorefrontProducts } from "@/lib/storefront-products";
import CollectionCard from "@/components/home/CollectionCard";
import { productJsonLd } from "@/lib/jsonLd";
import { site } from "@/lib/site";
import { ProductSkeleton } from "@/components/ui/ShopSkeleton";

// Every catalogue product is prerendered at build time. Unknown slugs hit notFound().
// (dynamicParams can't be set: next.config uses cacheComponents.)

export function generateStaticParams() {
  return getProductSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);
  if (!product) return {};

  const url = productHref(product.slug);
  const title = product.type === "planner" ? `${product.name} 2027` : product.name;
  const description = `${product.description} From LKR ${new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(product.basePrice)}.`;
  const image = product.images?.[0];

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: site.name,
      locale: site.locale,
      title: `${title} | ${site.name}`,
      description,
      images: image ? [{ url: image.url, alt: image.alt }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${site.name}`,
      description,
      images: image ? [image.url] : undefined,
    },
  };
}

async function ProductContent({ params }) {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);
  if (!product) notFound();

  const category = PRODUCT_CATEGORIES[product.category];
  const catalogue = (await getStorefrontProducts({ page: 1, limit: 20, sort: "bestsellers" })).products.filter((item) => !item.quoteOnly);
  const same = catalogue.filter((item) => item.slug !== product.slug && item.category === product.category);
  const rest = catalogue.filter((item) => item.slug !== product.slug && item.category !== product.category);
  const related = [...same, ...rest].slice(0, 4);

  return (
    <>
      <Suspense fallback={<ProductSkeleton />}>
      <ProductDetail
        breadcrumb={
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-2 text-[13px] font-normal text-subtle">
              <li>
                <Link href="/" className="transition-colors hover:text-head">Home</Link>
              </li>
              {category && (
                <li className="flex items-center gap-x-2">
                  <span aria-hidden="true">/</span>
                  <Link href={category.href} className="transition-colors hover:text-head">{category.label}</Link>
                </li>
              )}
              <li className="flex items-center gap-x-2" aria-current="page">
                <span aria-hidden="true">/</span>
                <span className="text-mid">{product.name}</span>
              </li>
            </ol>
          </nav>
        }
        product={{
          slug: product.slug,
          name: product.name,
          shortDescription: product.shortDescription,
          description: product.description,
          design: product.design,
          layouts: (product.layouts ?? []).map((layout) => ({
            label: layout.label,
            value: layout.value,
            hardcoverPrice: layout.hardcoverPrice ?? product.basePrice,
            softcoverPrice: layout.softcoverPrice ?? product.basePrice,
          })),
          layoutLabel: product.layouts[0]?.label ?? product.name,
          coverTypes: product.coverTypes,
          covers: product.covers ?? [],
          bindings: product.bindings ?? [],
          spiralColours: product.spiralColours ?? ["black", "white"],
          innerPages: product.innerPages ?? [],
          colours: product.colours ?? [],
          pages: product.pages ?? [],
          addons: product.addons ?? [],
          preview: product.preview ?? null,
          sku: product.sku ?? product.slug,
          type: product.type,
          allowOwnDesign: product.allowOwnDesign ?? true,
          ownDesignPrice: product.ownDesignPrice || 0,
          prices: {
            hardcover: product.layouts[0]?.hardcoverPrice ?? product.basePrice,
            softcover: product.layouts[0]?.softcoverPrice ?? product.basePrice,
          },
          images: product.images ?? [],
          image: product.images?.[0] ?? null,
        }}
      >
        <ProductAccordions product={product} />
      </ProductDetail>
      </Suspense>
      {related.length > 0 && (
        <section aria-label="You may also like" className="mt-16">
          <h2 className="mb-4 text-[15px] font-normal text-[#111]">You may also like</h2>
          <div className="flex gap-3 overflow-x-auto md:grid md:grid-cols-4">
            {related.map((item) => (
              <div key={item.slug} className="w-[72%] shrink-0 md:w-auto">
                <CollectionCard product={item} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Structured data: Product + Offer, and the breadcrumb trail */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd(product, category)).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}

// The slug is read inside Suspense, so navigations get an instant shell.
// Every catalogue slug is still prerendered by generateStaticParams.
export default function ProductPage({ params }) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}
