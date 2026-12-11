import Link from "next/link";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import ProductDetail from "@/components/product/ProductDetail";
import ProductAccordions from "@/components/product/ProductAccordions";
import { getProductSlugs, productHref, PRODUCT_CATEGORIES } from "@/lib/products";
import { getProductDetailBySlug } from "@/lib/product-detail";
import { getStorefrontProducts } from "@/lib/storefront-products";
import CollectionCard from "@/components/home/CollectionCard";
import { productJsonLd, productMetadata } from "@/lib/product-seo";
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
  return productMetadata(product);
}

async function ProductContent({ params }) {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);
  if (!product) notFound();
  if (product.slug !== slug) permanentRedirect(productHref(product.slug));

  const category = product.categoryLabel
    ? { label: product.categoryLabel, href: `/shop/${encodeURIComponent(product.category)}` }
    : PRODUCT_CATEGORIES[product.category];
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
            hardcoverPrice: Number(layout.hardcoverPrice) > 0 ? layout.hardcoverPrice : product.basePrice,
            softcoverPrice: Number(layout.softcoverPrice) > 0 ? layout.softcoverPrice : product.basePrice,
          })),
          optionGroups: product.optionGroups ?? [],
          layoutLabel: product.layouts[0]?.label ?? product.name,
          coverTypes: product.coverTypes,
          covers: product.covers ?? [],
          bindings: product.bindings ?? [],
          bindingOptions: product.bindingOptions ?? [],
          spiralColours: product.spiralColours ?? ["black", "white"],
          spiralColourOptions: product.spiralColourOptions ?? [],
          bandColourOptions: product.bandColourOptions ?? [],
          ribbonColourOptions: product.ribbonColourOptions ?? [],
          solidCoverColours: product.solidCoverColours ?? [],
          printedLetteringColours: product.printedLetteringColours ?? [],
          innerPages: product.innerPages ?? [],
          colours: product.colours ?? [],
          pages: product.pages ?? [],
          paperOptions: product.paperOptions || [],
          finishOptions: product.finishOptions || [],
          addons: product.addons ?? [],
          preview: product.preview ?? null,
          sku: product.sku ?? product.slug,
          type: product.type,
          category: product.category,
          shopPath: product.shopPath,
          acceptingOrders: product.acceptingOrders !== false,
          clientCatalogue: product.clientCatalogue,
          pricingReview: product.pricingReview,
          quoteOnly: product.quoteOnly ?? false,
          allowOwnDesign: product.allowOwnDesign ?? true,
          ownDesignPrice: product.ownDesignPrice || 0,
          personalisationPrice: product.personalisationPrice || 0,
          personal: Boolean(product.personal),
          initialsOnly: Boolean(product.initialsOnly),
          letteringMethods: product.letteringMethods || [],
          personalisationFontIds: product.personalisationFontIds || [],
          maxNameLength: product.maxNameLength || 20,
          prices: {
            hardcover: Number(product.layouts[0]?.hardcoverPrice) > 0 ? product.layouts[0].hardcoverPrice : product.basePrice,
            softcover: Number(product.layouts[0]?.softcoverPrice) > 0 ? product.layouts[0].softcoverPrice : product.basePrice,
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
