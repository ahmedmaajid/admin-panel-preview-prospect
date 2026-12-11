import mongoose from "mongoose";

const { Schema } = mongoose;

// Layout with its own price per cover type (binding does not change price)
const LayoutSchema = new Schema(
  {
    label: { type: String, required: true },          // "Weekly planner"
    value: { type: String, required: true },          // "weekly"
    hardcoverPrice: { type: Number, min: 0 },
    softcoverPrice: { type: Number, min: 0 },
  },
  { _id: false }
);

// One choice inside an option group, e.g. "Weekly planner" (+ Rs 500)
const ChoiceSchema = new Schema(
  {
    label: { type: String, required: true },     // "Hardcover - Spiral bound"
    value: { type: String, required: true },     // "hardcover-spiral"
    priceAdd: { type: Number, default: 0 },      // extra cost in rupees
    image: String,                               // optional preview image
    description: { type: String, default: "" },  // optional copy for notebook shop cards
  },
  { _id: false }
);

const FlexibleOptionChoiceSchema = new Schema({
  key: { type: String, required: true }, name: { type: String, required: true },
  image: { type: String, default: "" }, description: { type: String, default: "" }, hex: { type: String, default: "" },
  priceAdd: { type: Number, default: 0, min: 0 }, order: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
  tracksStock: { type: Boolean, default: false },
  stockQuantity: { type: Number, default: 0, min: 0 },
  appliedStockMovements: { type: [String], default: [] },
}, { _id: false });

const FlexibleOptionGroupSchema = new Schema({
  key: { type: String, required: true }, name: { type: String, required: true },
  required: { type: Boolean, default: false },
  tracksStock: { type: Boolean, default: false },
  selectionMode: { type: String, enum: ["single", "multiple"], default: "single" },
  displayType: { type: String, enum: ["buttons", "swatches", "cards", "dropdown"], default: "buttons" },
  order: { type: Number, default: 0, min: 0 },
  options: { type: [FlexibleOptionChoiceSchema], default: [] },
}, { _id: false });

const ProductSchema = new Schema(
  {
    // ----- Basic info -----
    name: { type: String, required: true, trim: true },            // "2027 Colour Press Year Planner"
    slug: { type: String, required: true, unique: true },          // used in the URL
    acceptingOrders: { type: Boolean, default: true },
    previousSlugs: { type: [String], default: [] },
    sku: { type: String, trim: true, default: "" },
    type: {
      type: String,
      enum: ["planner", "notebook", "stationery", "gift-set", "corporate"],
      required: true,
    },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    shortDescription: String,
    description: String,
    images: [{ url: String, alt: String }],
    plannerCard: {
      enabled: { type: Boolean, default: false },
      order: { type: Number, default: 100, min: 0 },
      title: { type: String, default: "" },
      shortTitle: { type: String, default: "" },
      caption: { type: String, default: "" },
      image: { type: String, default: "" },
    },

    // ----- Price -----
    basePrice: { type: Number, required: true, min: 0 },          // lowest price, for "From Rs X" (whole rupees)
    quoteOnly: { type: Boolean, default: false },                  // corporate: "Request a Quote" instead of cart

    // ----- Options (only filled ones are shown) -----
    layouts: [LayoutSchema],      // each layout has hardcover + softcover price
    coverTypes: { type: [String], enum: ["hardcover", "softcover"], default: ["hardcover", "softcover"] },
    bindings: { type: [String], default: ["spiral", "hardbound"] },
    spiralColours: { type: [String], default: ["black", "white"] },
    innerPages: [ChoiceSchema],   // ruled, blank, dotted (notebooks)
    paperOptions: { type: [String], default: [] },
    finishOptions: { type: [String], default: [] },
    // Optional flexible choices. Existing product customisation fields remain independent.
    optionGroups: { type: [FlexibleOptionGroupSchema], default: [] },

    // ----- Customisation (turn each step on/off per product) -----
    customisation: {
      coverDesigns: [{ type: Schema.Types.ObjectId, ref: "CoverDesign" }], // empty = no cover step
      allowOwnDesign: { type: Boolean, default: false },  // customer uploads HD PDF
      ownDesignPrice: { type: Number, default: 0 },
      allowPersonalisation: { type: Boolean, default: false },
      personalisationPrice: { type: Number, default: 0 },
      maxNameLength: { type: Number, default: 20 },
      initialsOnly: { type: Boolean, default: false },
      letteringMethods: { type: [String], enum: ["gold-foil", "debossing"], default: [] },
      placements: [String],                               // ["top-right", "bottom-centre"]
      fontIds: { type: [String], default: [] },            // empty = all active personalisation fonts
    },
    addOns: [{ type: Schema.Types.ObjectId, ref: "AddOn" }],      // gift wrap, card, pen, gift box

    // ----- Product page content -----
    specs: [{ label: String, value: String }],   // "Paper GSM": "100gsm" (flexible per product type)
    included: [String],                          // "What's included" ticks
    processingDays: { type: Number, default: 3 },

    // ----- Shop display -----
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    tags: [String],
  },
  { timestamps: true }
);

// Speed up shop pages and filters
ProductSchema.index({ category: 1, isActive: 1 });
ProductSchema.index({ type: 1, isActive: 1 });
ProductSchema.index({ isFeatured: 1 });
ProductSchema.index({ basePrice: 1 });
ProductSchema.index({ "layouts.value": 1 });
ProductSchema.index({ bindings: 1 });
ProductSchema.index({ name: "text", shortDescription: "text", description: "text", tags: "text" });

export default mongoose.models.Product || mongoose.model("Product", ProductSchema);
