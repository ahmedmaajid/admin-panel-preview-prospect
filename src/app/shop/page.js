import { Suspense } from "react";
import { BINDINGS, COVER_TYPES, LAYOUTS } from "@/config/pricing";
import ShopBrowser from "@/components/shop/ShopBrowser";
import { getAllProducts } from "@/lib/products";

export const metadata = {
  title: "Shop",
  description:
    "Planners, notebooks and gifts, made to order and personalised for you.",
};

const CATEGORY_LABELS = {
  planners: "2027 Year Planners",
  notebooks: "Notebooks",
  "gift-sets": "Gift Sets",
  "personalised-stationery": "Personalised Stationery",
};

export default async function ShopPage() {
  const products = await getAllProducts();
  const cards = products.map((product) => ({
    slug: product.slug,
    name: product.name,
    category: product.category,
    layout: product.layout,
    layoutLabel:
      LAYOUTS.find((layout) => layout.value === product.layout)?.label ||
      product.name,
    meta: product.shortDescription || CATEGORY_LABELS[product.category] || "",
    basePrice: product.basePrice,
    image: product.images?.[0]?.url || product.covers?.[0]?.image || "",
    isNew: Boolean(product.isNew),
    bestseller: Boolean(product.bestseller),
    shortDescription: product.shortDescription || "",
    covers: COVER_TYPES.filter((cover) =>
      product.coverTypes?.includes(cover.value),
    ).map((cover) => ({ id: cover.value, label: cover.label })),
    bindings: BINDINGS.filter((binding) =>
      (product.bindings || []).some(
        (item) => item.binding === binding.value || item === binding.value,
      ),
    ).map((binding) => ({
      id: binding.value,
      label: binding.label,
    })),
    pages: (product.pages || []).map((page) => ({
      id: page.id || page.value,
      label: page.name || page.label,
    })),
    colours: (product.colours || []).map((colour) => ({
      id: colour.id,
      label: colour.name,
      hex: colour.hex,
    })),
    personal: (product.addons || []).some(
      (addon) => addon.slug === "custom-foiling" || addon.id === "foiling",
    ),
  }));
  const categories = [
    ...new Set(cards.map((product) => product.category).filter(Boolean)),
  ].map((id) => ({
    id,
    label: CATEGORY_LABELS[id] || id,
  }));

  return (
    <Suspense fallback={<div className="min-h-screen " />}>
      <ShopBrowser products={cards} categories={categories} />
    </Suspense>
  );
}
