import ShopPage from "../page";
import { notFound, permanentRedirect } from "next/navigation";
import { CATEGORY_ALIASES, PRODUCT_CATEGORIES } from "@/lib/products";

// Validate the slug before streaming so invalid category requests keep their 404 status.
export const instant = false;

// Cache Components disables dynamicParams; validate against the same category data below.
export function generateStaticParams() {
  return [...Object.keys(PRODUCT_CATEGORIES), ...Object.keys(CATEGORY_ALIASES)].map((category) => ({ category }));
}

export async function generateMetadata({ params }) {
  const { category } = await params;
  if (Object.hasOwn(CATEGORY_ALIASES, category)) permanentRedirect(PRODUCT_CATEGORIES[CATEGORY_ALIASES[category]].href);
  if (!Object.hasOwn(PRODUCT_CATEGORIES, category)) notFound();
  const name = PRODUCT_CATEGORIES[category].label;
  return {
    title: name,
    description: `Shop ${name.toLowerCase()} at Colour Press. Browse available products and refine your selection.`,
  };
}

export default async function ShopCategoryPage({ params, searchParams }) {
  const { category } = await params;
  if (Object.hasOwn(CATEGORY_ALIASES, category)) permanentRedirect(PRODUCT_CATEGORIES[CATEGORY_ALIASES[category]].href);
  if (!Object.hasOwn(PRODUCT_CATEGORIES, category)) notFound();
  return <ShopPage initialCategory={category} searchParams={searchParams} />;
}
