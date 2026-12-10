import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import CoverDesign from "@/models/CoverDesign";
import Category from "@/models/Category";
import "@/models/CoverCollection";
import { notebookLayoutsFromProduct, plannerLayoutsFromProducts } from "@/config/planner-layouts";
import { isPremiumCategory } from "@/lib/product-category";

export async function getPlannerShop(categorySlug = "2027-year-planners") {
  await connectDB();
  const includeUnchecked = isPremiumCategory(categorySlug);
  const category = await Category.findOne({ slug: categorySlug, isActive: true }).select("_id").lean();
  if (!category) return null;
  const [products, covers] = await Promise.all([
    Product.find({ isActive: true, type: "planner", category: category._id, ...(includeUnchecked ? {} : { "plannerCard.enabled": true }) }).select("name slug basePrice layouts images shortDescription description specs included tags plannerCard optionGroups").lean(),
    CoverDesign.find({ isActive: true }).populate("collection", "name").sort({ order: 1, name: 1 }).lean(),
  ]);
  if (!products.length && !includeUnchecked) return null;
  return {
    ...(includeUnchecked ? { kind: "premium" } : {}),
    layouts: plannerLayoutsFromProducts(products, { allLayouts: true, includeUnchecked }),
    covers: (includeUnchecked ? [] : covers).map(cover => ({
      id: String(cover._id), name: cover.name, description: cover.description || "",
      image: cover.mockup?.url || cover.image?.url || cover.thumbnail || "",
      collectionId: cover.collection ? String(cover.collection._id) : "",
      collection: cover.collection?.name || "",
      price: Number(cover.priceAdd) || 0,
    })),
  };
}

export async function getNotebookShop() {
  await connectDB();
  const [product, covers] = await Promise.all([
    Product.findOne({ slug: "2027-notebook", type: "notebook", isActive: true }).select("name slug basePrice layouts innerPages images description specs included tags").lean(),
    CoverDesign.find({ isActive: true }).populate("collection", "name").sort({ order: 1, name: 1 }).lean(),
  ]);
  if (!product) return null;
  return {
    kind: "notebooks",
    layouts: notebookLayoutsFromProduct(product),
    covers: covers.map(cover => ({
      id: String(cover._id), name: cover.name, description: cover.description || "",
      image: cover.mockup?.url || cover.image?.url || cover.thumbnail || "",
      collectionId: cover.collection ? String(cover.collection._id) : "",
      collection: cover.collection?.name || "",
      price: Number(cover.priceAdd) || 0,
    })),
  };
}
