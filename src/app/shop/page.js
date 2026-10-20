import { Suspense } from "react";
import { connection } from "next/server";
import ShopBrowser from "@/components/shop/ShopBrowser";
import { getStorefrontProducts } from "@/lib/storefront-products";
import { ShopSkeleton } from "@/components/ui/ShopSkeleton";

export const metadata = {
  title: "Shop",
  description:
    "Planners, notebooks and gifts, made to order and personalised for you.",
};

async function ShopCatalogue({ initialCategory, searchParams }) {
  await connection();
  const params = await searchParams;
  const filters = Object.fromEntries(Object.entries(params || {}).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]));
  const data = await getStorefrontProducts({ ...filters, category: initialCategory || filters.category, page: 1, limit: 20 });

  return (
    <ShopBrowser key={JSON.stringify([initialCategory, filters])} initialData={data} initialCategory={initialCategory} />
  );
}

export default function ShopPage({ initialCategory = null, searchParams } = {}) {
  return <Suspense fallback={<ShopSkeleton />}><ShopCatalogue initialCategory={initialCategory} searchParams={searchParams} /></Suspense>;
}
