import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import CoverDesign from "@/models/CoverDesign";
import "@/models/CoverCollection";
import { PLANNER_LAYOUTS } from "@/config/planner-layouts";

export async function getPlannerShop() {
  await connectDB();
  const [products, covers] = await Promise.all([
    Product.find({ isActive: true, tags: "client-2027" }).select("name slug basePrice layouts images description specs included acceptingOrders tags").lean(),
    CoverDesign.find({ isActive: true }).populate("collection", "name").sort({ order: 1, name: 1 }).lean(),
  ]);
  if (!products.length) return null;
  return {
    layouts: PLANNER_LAYOUTS.flatMap(layout => {
      const product = products.find(p => p.layouts?.[0]?.value === layout.id);
      return product ? [{ ...layout, slug: product.slug, price: product.basePrice, pricingReview: (product.tags || []).includes("pricing-review"), images: (product.images || []).map(image => ({ url: image.url, alt: image.alt || product.name })), description: product.description || "", specs: (product.specs || []).map(s => ({ label: s.label, value: s.value })), included: product.included || [] }] : [];
    }),
    covers: covers.map(cover => ({
      id: String(cover._id), name: cover.name, description: cover.description || "",
      image: cover.mockup?.url || cover.image?.url || cover.thumbnail || "",
      collectionId: cover.collection ? String(cover.collection._id) : "",
      collection: cover.collection?.name || "",
      price: Number(cover.priceAdd) || 0,
    })),
  };
}
