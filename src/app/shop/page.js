import ShopBrowser from "@/components/shop/ShopBrowser";
import { getShopPage } from "@/lib/shop-page";
import { normaliseShopParams, shopJsonLd } from "@/lib/shop-seo";

export const instant = false;

export async function generateMetadata({ searchParams }) {
  const query = JSON.stringify(normaliseShopParams(await searchParams));
  return (await getShopPage(null, query)).metadata;
}

// Resolve redirects and missing pages before sending the response headers.
export default async function ShopPage({ initialCategory = null, searchParams } = {}) {
  const query = JSON.stringify(normaliseShopParams(await searchParams));
  const { category, request, data, metadata } = await getShopPage(initialCategory, query);

  return (
    <>
      <ShopBrowser key={JSON.stringify([initialCategory, query])} initialData={data} initialCategory={category?.id || null} categoryLabel={category?.label} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(shopJsonLd(category, request, data, metadata)).replace(/</g, "\\u003c") }} />
    </>
  );
}
