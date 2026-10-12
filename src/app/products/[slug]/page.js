import Link from "next/link";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/product/ProductDetail";
import ProductAccordions from "@/components/product/ProductAccordions";
import { getProductBySlug, getProductSlugs, productHref, PRODUCT_CATEGORIES } from "@/lib/products";
import { productJsonLd } from "@/lib/jsonLd";
import { site } from "@/lib/site";

// Every catalogue product is prerendered at build time. Unknown slugs hit notFound().
// (dynamicParams can't be set: next.config uses cacheComponents.)

export function generateStaticParams() {
  return getProductSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  const url = productHref(product.slug);
  const title = `Personalised ${product.name.toLowerCase()}`;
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

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const category = PRODUCT_CATEGORIES[product.category];

  return (
    <>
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
          innerPages: product.innerPages ?? [],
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
