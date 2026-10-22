import { ProductInputError } from "@/lib/product-input";
import Category from "@/models/Category";
import CoverDesign from "@/models/CoverDesign";
import AddOn from "@/models/AddOn";

async function allExist(Model, ids) {
  return ids.length === 0 || await Model.countDocuments({ _id: { $in: ids } }) === ids.length;
}

export async function validateProductReferences(product) {
  const [category, covers, addOns] = await Promise.all([
    Category.exists({ _id: product.category }),
    allExist(CoverDesign, product.customisation.coverDesigns),
    allExist(AddOn, product.addOns),
  ]);
  if (!category) throw new ProductInputError("Select an existing category.");
  if (!covers) throw new ProductInputError("One or more selected cover designs no longer exist.");
  if (!addOns) throw new ProductInputError("One or more selected add-ons no longer exist.");
}
