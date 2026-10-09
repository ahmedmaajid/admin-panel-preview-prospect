import mongoose from "mongoose";

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },                 // "Personalised Notebooks"
    slug: { type: String, required: true, unique: true },   // "personalised-notebooks"
    parent: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null }, // null = main category
    image: String,                                          // for the Shop mega menu
    order: { type: Number, default: 0 },                    // position in the menu
  },
  { timestamps: true }
);

export default mongoose.models.Category || mongoose.model("Category", CategorySchema);
