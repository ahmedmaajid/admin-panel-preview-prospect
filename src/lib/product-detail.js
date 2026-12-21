import { cache } from "react";
import { connection } from "next/server";
import connectDB from "@/lib/mongodb";
// Register every referenced model in each serverless runtime before populate().
import AddOn from "@/models/AddOn";
import { withGiftWrap } from "./checkout-addons.js";
import "@/models/Category";
import "@/models/CoverCollection";
import CoverDesign from "@/models/CoverDesign";
import { getProductBySlug as getStaticProductBySlug } from "@/lib/products";
import Product from "@/models/Product";
import BindingPricingSettings from "@/models/BindingPricingSettings";
import { BINDING_PRICING_KEY, bindingPricingFor } from "./binding-pricing.js";
import { centreLetterPreview, hasCentreLetter } from "@/lib/triumph-card";
import { isPremiumCategory } from "@/lib/product-category";

const CATEGORY_IDS = { "2027-year-planners": "planners" };
// Keep legacy product URLs pointed at their current Mongo catalogue records.
// The old static slugs remain in generated links/bookmarks, but their copied
// browser-cart data cannot be priced by the live checkout.
const LEGACY_PRODUCT_SLUGS = {
  "notebook": "2027-notebook",
  "weekly-planner": "2027-weekly-planner",
  "daily-planner": "2027-daily-planner",
  "notebook-planner": "planner-and-notebook",
  "dated-diary-full-day": "2027-dated-diary-one-day-per-page",
  "dated-diary-half-day": "2027-dated-diary-two-days-per-page",
  notebook: "ruled-everyday-notebook",
  "planner-gift-set": "2027-planner-and-pen-gift-set",
};
const categoryId = (slug) => CATEGORY_IDS[slug] || slug;

function serializeProduct(product, pricing = bindingPricingFor(null)) {
  const category = product.category;
  const coverTypes = product.coverTypes?.length ? product.coverTypes : (category?.slug === "premium-collection" ? ["hardcover"] : []);
  const covers = (product.customisation?.coverDesigns || []).map((cover) => ({
    id: String(cover._id),
    name: cover.name,
    collectionId: cover.collection ? String(cover.collection._id || cover.collection) : "",
    collectionName: cover.collection?.name || "",
    note: cover.description || "Printed cover design",
    image: cover.image?.url || cover.thumbnail || "",
    mockup: cover.mockup?.url || "",
    monogram: hasCentreLetter(cover),
    letterPreview: centreLetterPreview(cover),
    allowsColour: Boolean(cover.allowsColour),
    colours: (cover.colours || []).map((colour) => ({ name: colour.name, hex: colour.hex })),
    price: Number(cover.priceAdd) || 0,
  }));
  const activeBindings = pricing.bindings.filter((option) => option.active);
  const activeBindingValues = new Set(activeBindings.map((option) => option.value));
  const bindings = coverTypes.flatMap((cover) =>
    (product.bindings || []).filter((binding) => activeBindingValues.has(binding)).map((binding) => {
      const option = activeBindings.find((item) => item.value === binding);
      return {
      id: `${cover}-${binding}`,
      cover,
      binding,
      name: `${cover === "hardcover" ? "Hardcover" : "Softcover"} ${option.label}`,
      bindingLabel: option.label,
      bindingSurcharge: option.surcharge,
      note: binding === "spiral" ? "Opens flat for easy writing" : "A clean, traditional book finish",
    };
    }),
  );
  const pages = (product.innerPages || []).map((page) => ({
    id: page.value,
    name: page.label,
    label: page.label,
    value: page.value,
    price: Number(page.priceAdd) || 0,
    priceAdd: Number(page.priceAdd) || 0,
    description: page.description || "",
    image: product.slug === "2027-notebook" && page.image === `/images/layouts/notebooks/${page.value}.png`
      ? `/images/inner-pages/${page.value}.png`
      : page.image || "",
  }));
  const addons = (product.addOns || []).map((addon) => ({
    id: String(addon._id),
    slug: addon.slug,
    name: addon.name,
    price: Number(addon.price) || 0,
    image: addon.image || "",
    description: addon.description || "",
  }));
  const image = product.images?.[0]?.url || "";

  return {
    id: String(product._id),
    sku: product.sku || product.slug,
    slug: product.slug,
    name: product.name,
    type: product.type,
    category: categoryId(category.slug),
    shopPath: isPremiumCategory(category.slug) ? `/shop/${category.slug}` : category.slug === "notebooks" ? "/shop/notebooks" : "/shop",
    categoryLabel: category.name,
    categoryIds: [categoryId(category.slug)],
    shortDescription: product.shortDescription || "",
    description: product.description || "",
    images: (product.images || []).map((item) => ({ url: item.url || "", alt: item.alt || product.name })),
    basePrice: Number(product.basePrice) || 0,
    acceptingOrders: product.acceptingOrders !== false,
    clientCatalogue: Boolean((product.type === "planner" || product.type === "notebook") && !product.customisation?.initialsOnly && !product.customisation?.letteringMethods?.length),
    pricingReview: (product.tags || []).includes("pricing-review"),
    quoteOnly: Boolean(product.quoteOnly),
    layouts: (product.layouts || []).map((layout) => ({
      label: layout.label,
      value: layout.value,
      hardcoverPrice: Number(layout.hardcoverPrice) || 0,
      softcoverPrice: Number(layout.softcoverPrice) || 0,
    })),
    coverTypes,
    bindings,
    bindingOptions: activeBindings,
    spiralColourOptions: pricing.spiralColours.filter((option) => option.active && (product.spiralColours || []).includes(option.value)),
    bandColourOptions: pricing.bandColours.filter((option) => option.active),
    ribbonColourOptions: pricing.ribbonColours.filter((option) => option.active),
    solidCoverColours: pricing.solidCoverColours.filter((option) => option.active),
    printedLetteringColours: pricing.printedLetteringColours.filter((option) => option.active),
    spiralColours: pricing.spiralColours.filter((option) => option.active && (product.spiralColours || []).includes(option.value)).map((option) => option.value),
    innerPages: (product.innerPages || []).map((page) => ({
      label: page.label,
      value: page.value,
      priceAdd: Number(page.priceAdd) || 0,
      description: page.description || "",
      image: product.slug === "2027-notebook" && page.image === `/images/layouts/notebooks/${page.value}.png`
        ? `/images/inner-pages/${page.value}.png`
        : page.image || "",
    })),
    pages,
    paperOptions: product.paperOptions || [],
    finishOptions: product.finishOptions || [],
    optionGroups: (product.optionGroups || []).map((group) => ({
      key: group.key, name: group.name, required: Boolean(group.required),
      selectionMode: group.selectionMode || "single", displayType: group.displayType || "buttons",
      order: Number(group.order) || 0,
      options: (group.options || []).filter((option) => option.isActive !== false).map((option) => ({
        key: option.key, name: option.name, image: option.image || "", description: option.description || "", hex: option.hex || "",
        priceAdd: Number(option.priceAdd) || 0, order: Number(option.order) || 0,
        tracksStock: Boolean(option.tracksStock), stockQuantity: Number(option.stockQuantity) || 0,
      })).sort((a, b) => a.order - b.order),
    })).sort((a, b) => a.order - b.order),
    covers,
    colours: [],
    addons,
    specs: (product.specs || []).map((spec) => ({ label: spec.label || "", value: spec.value || "" })),
    included: product.included || [],
    processingDays: product.processingDays,
    tags: product.tags || [],
    isFeatured: Boolean(product.isFeatured),
    isNew: Boolean(product.isNewArrival),
    personal: Boolean(product.customisation?.allowPersonalisation),
    allowOwnDesign: Boolean(product.customisation?.allowOwnDesign),
    ownDesignPrice: Number(product.customisation?.ownDesignPrice) || 0,
    personalisationPrice: Number(product.customisation?.personalisationPrice) || 0,
    personalisationFontIds: product.customisation?.fontIds || [],
    initialsOnly: Boolean(product.customisation?.initialsOnly),
    letteringMethods: product.customisation?.letteringMethods || [],
    placements: product.customisation?.placements || [],
    maxNameLength: Number(product.customisation?.maxNameLength) || 20,
    preview: {
      coverImage: covers[0]?.image || image,
      nameArea: { x: 50, y: 78, w: 62, align: "middle" },
      pageStyle: product.type === "notebook" ? "ruled" : "planner",
      clothColour: "#243832",
      ribbonColour: "#B8954A",
      insideImage: product.images?.[1]?.url || product.innerPages?.[0]?.image || "",
    },
  };
}

async function loadProductDetailBySlug(slug) {
  const legacySlug = LEGACY_PRODUCT_SLUGS[slug];
  if (!legacySlug) {
    const staticProduct = await getStaticProductBySlug(slug);
    if (staticProduct) return staticProduct;
  }
  // Mongo-backed products are created after the build, so render them at request time.
  await connection();
  await connectDB();
  const canonicalSlug = legacySlug || slug;
  const [product, pricingSettings] = await Promise.all([
    Product.findOne({ $or: [{ slug: canonicalSlug }, { previousSlugs: canonicalSlug }], isActive: true })
    .populate("category", "name slug")
    .populate("customisation.coverDesigns", "name description image thumbnail allowsColour colours priceAdd")
    .populate({ path: "addOns", match: { isActive: true }, select: "name slug price image description" })
    .lean(),
    BindingPricingSettings.findOne({ key: BINDING_PRICING_KEY }).lean(),
  ]);
  if (product?.category) {
    const giftWrap = await AddOn.findOne({ slug: "gift-wrap", isActive: true }).lean();
    product.addOns = withGiftWrap(product.addOns || [], giftWrap, product.type);
    // Older catalogue products intentionally use the shared cover catalogue.
    // Products with explicit cover selections must keep those selections; do
    // not replace them with every active cover in the database.
    if (!isPremiumCategory(product.category.slug) && !(product.customisation.coverDesigns || []).length) {
      product.customisation.coverDesigns = await CoverDesign.find({ isActive: true }).sort({ order: 1, name: 1 }).populate("collection", "name").lean();
    }
    const bindingPricing = bindingPricingFor(pricingSettings);
    return { ...serializeProduct(product, bindingPricing), bindingPricing };
  }

  // Keep unrelated legacy informational pages working, but never serve a stale
  // static product for a legacy commerce URL whose Mongo product is unavailable.
  if (LEGACY_PRODUCT_SLUGS[slug]) return null;
  return getStaticProductBySlug(slug);
}

// Share the product result between generateMetadata() and page rendering for
// this request only. React clears this cache between requests.
export const getProductDetailBySlug = cache(loadProductDetailBySlug);
