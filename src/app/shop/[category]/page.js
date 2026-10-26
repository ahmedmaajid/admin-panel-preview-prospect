import ShopPage from "../page";
import { CATEGORY_ALIASES, PRODUCT_CATEGORIES } from "@/lib/products";
import { getShopPage } from "@/lib/shop-page";
import { normaliseShopParams } from "@/lib/shop-seo";

// Validate the slug before streaming so invalid category requests keep their 404 status.
export const instant = false;

// Cache Components disables dynamicParams; validate against the same category data below.
export function generateStaticParams() {
  return [...Object.keys(PRODUCT_CATEGORIES), ...Object.keys(CATEGORY_ALIASES)].map((category) => ({ category }));
}

export async function generateMetadata({ params, searchParams }) {
  const { category } = await params;
  const query = JSON.stringify(normaliseShopParams(await searchParams));
  return (await getShopPage(category, query)).metadata;
}

export default async function ShopCategoryPage({ params, searchParams }) {
  const { category } = await params;
  const query = JSON.stringify(normaliseShopParams(await searchParams));
  await getShopPage(category, query);
  return <ShopPage initialCategory={category} searchParams={searchParams} />;
}
