export function plannerLayoutsFromProducts(products, { allLayouts = false, includeUnchecked = false } = {}) {
  return products.filter(product => (includeUnchecked || product.plannerCard?.enabled) && product.isActive !== false).flatMap(product => {
    const card = product.plannerCard;
    const configuredLayouts = product.layouts || [];
    const fallbackLayout = includeUnchecked && !configuredLayouts.length ? [{
      label: product.name?.split(/[|–—]/)[1]?.trim() || product.name,
      value: product.slug,
      hardcoverPrice: Number(product.basePrice) || 0,
      softcoverPrice: 0,
    }] : [];
    const layouts = allLayouts ? (configuredLayouts.length ? configuredLayouts : fallbackLayout) : (configuredLayouts.length ? configuredLayouts : fallbackLayout).slice(0, 1);
    const image = card.image || product.images?.[0]?.url || "";
    return layouts.map(layout => ({
      id: layout.value || product.slug,
      // Premium collection cards should use the exact product name entered in
      // the admin product record (for example, "Velour A6 Daily Planner").
      // The standard catalogue can still use its configured layout labels.
      label: includeUnchecked ? product.name : layouts.length === 1 && card.title ? card.title : layout.label || product.name,
      shortLabel: includeUnchecked ? product.name : layouts.length === 1 && card.shortTitle ? card.shortTitle : layout.label || product.name,
      image, detail: card.caption || product.shortDescription || "",
      order: Number(card.order) || 0, slug: product.slug, layoutValue: layout.value, layoutCount: layouts.length,
      price: Number(layout.hardcoverPrice) > 0 ? Number(layout.hardcoverPrice) : Number(product.basePrice) || 0,
      pricingReview: (product.tags || []).includes("pricing-review"),
      images: (product.images || []).map(row => ({ url: row.url, alt: row.alt || product.name })),
      description: product.description || "",
      specs: (product.specs || []).map(spec => ({ label: spec.label, value: spec.value })),
      included: product.included || [],
      variants: (product.optionGroups || []).flatMap(group => (group.options || []).filter(option => option.isActive !== false).map(option => ({ key: option.key, name: option.name, image: option.image || "", hex: option.hex || "", stockQuantity: option.tracksStock ? Number(option.stockQuantity) : null, soldOut: Boolean(option.tracksStock && Number(option.stockQuantity) < 1) }))),
    }));
  }).sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
}

export function notebookLayoutsFromProduct(product) {
  return (product.innerPages || []).filter(page => page.value && page.label).map(page => {
    const label = `Notebook — ${page.label}`;
    const image = page.image || product.images?.[0]?.url || "/images/inner-pages/blank.png";
    return {
      id: `notebook-${page.value}`,
      pageStyle: page.value,
      label,
      shortLabel: page.label,
      detail: page.description || "",
      image,
      images: [{ url: image, alt: `${page.label} notebook pages` }],
      slug: product.slug,
      price: Number(product.basePrice) + Number(page.priceAdd || 0),
      pricingReview: (product.tags || []).includes("pricing-review"),
      description: page.description || product.description || "",
      specs: (product.specs || []).map(spec => ({ label: spec.label, value: spec.value })),
      included: product.included || [],
    };
  });
}

export const catalogueSlug = name => String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const matchesCatalogueChoice = (choice, value) => choice.id === value || catalogueSlug(choice.name) === value;

export function plannerProductHref(product, coverId, mode) {
  const query = new URLSearchParams();
  if (coverId) query.set("coverDesign", coverId);
  if (mode) query.set("mode", mode);
  if (product.variant) query.set("variant", product.variant);
  if (product.pageStyle) query.set("pageStyle", product.pageStyle);
  if (product.layoutValue && product.layoutCount > 1) query.set("layout", product.layoutValue);
  return `/products/${encodeURIComponent(product.slug)}${query.size ? `?${query}` : ""}`;
}
