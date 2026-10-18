import { Suspense } from "react";
import { connection } from "next/server";
import ShopBrowser from "@/components/shop/ShopBrowser";
import { getStorefrontProducts } from "@/lib/storefront-products";

export const metadata = {
  title: "Shop",
  description:
    "Planners, notebooks and gifts, made to order and personalised for you.",
};

async function ShopCatalogue({ initialCategory }) {
  await connection();
  const { products, categories } = await getStorefrontProducts({ limit: 100 });

  return (
    <ShopBrowser products={products} categories={categories} initialCategory={initialCategory} />
  );
}

export default function ShopPage({ initialCategory = null } = {}) {
  return <Suspense fallback={<div className="min-h-screen" />}><ShopCatalogue initialCategory={initialCategory} /></Suspense>;
}
