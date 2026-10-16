import { Suspense } from "react";
import { BINDINGS, COVER_TYPES, LAYOUTS } from "@/config/pricing";
import ShopBrowser from "@/components/shop/ShopBrowser";
import { getAllProducts, PRODUCT_CATEGORIES } from "@/lib/products";

export const metadata = {
  title: "Shop",
  description:
    "Planners, notebooks and gifts, made to order and personalised for you.",
};

export default async function ShopPage({ initialCategory = null } = {}) {
  const products = await getAllProducts();
  const cards = products.map((product) => {
    const layoutLabel = LAYOUTS.find((layout) => layout.value === product.layout)?.label ||
      product.layoutLabel || PRODUCT_CATEGORIES[product.category]?.label || product.name;
    return {
    slug: product.slug,
    name: product.name,
    cardName: product.name.split(",")[0],
    cardMeta: product.name.includes(",")
      ? layoutLabel.slice(layoutLabel.indexOf(",") + 1).trim()
      : PRODUCT_CATEGORIES[product.category]?.label || layoutLabel,
    category: product.category,
    categoryIds: product.categoryIds,
    categoryLabel: PRODUCT_CATEGORIES[product.category]?.label || "",
    layout: product.layout,
    layoutLabel,
    basePrice: product.basePrice,
    image: product.images?.[0]?.url || product.covers?.[0]?.image || "",
    isNew: Boolean(product.isNewArrival ?? product.isNew),
    createdAt: product.createdAt,
    bestseller: Boolean(product.bestseller),
    shortDescription: product.shortDescription || "",
    description: product.description || "",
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
    personal: product.personal,
  };
  });
  const categories = Object.entries(PRODUCT_CATEGORIES).map(([id, category]) => ({
    id, ...category,
  }));

  return (
    <Suspense fallback={<div className="min-h-screen " />}>
      <ShopBrowser
        products={cards}
        categories={categories}
        initialCategory={initialCategory}
      />
    </Suspense>
  );
}
