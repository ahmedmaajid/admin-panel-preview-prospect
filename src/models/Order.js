import mongoose from "mongoose";

const { Schema } = mongoose;

// One product in the order, with a COPY of everything the customer chose.
// We copy names and prices so old orders never change if a product is edited later.
const OrderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product" },
    name: { type: String, required: true },          // "2027 Year Planner"
    image: String,

    layout: { label: String, priceAdd: Number },     // "Weekly planner"
    coverType: { type: String, enum: ["hardcover", "softcover"] },
    binding: { type: String, enum: ["spiral", "hardbound"] },
    spiralColour: { type: String, enum: ["black", "white"] },
    innerPages: { label: String, priceAdd: Number }, // "Dotted"

    cover: { name: String, thumbnail: String, priceAdd: Number },
    colour: { name: String, hex: String },
    ownDesignUrl: String,                            // customer's PDF on Cloudinary
    designFileName: String,
    note: String,

    personalisation: {
      text: String,        // "SHASHI"
      font: String,
      placement: String,
      foil: String,
      price: Number,
    },

    addOns: [{ name: String, price: Number }],

    quantity: { type: Number, required: true, min: 1, max: 20 },
    unitPrice: { type: Number, required: true },     // price of ONE, calculated on the server
    lineTotal: { type: Number, required: true },     // unitPrice x quantity
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    orderId: { type: String, required: true, unique: true }, // "CP1001", shown to the customer

    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: String,
      company: String,
      address: String,                               // required only for delivery (checked in API)
      city: String,
      district: String,
      postalCode: String,
      country: String,
      note: String,
    },

    billingAddress: { line1: String, city: String, district: String, postalCode: String, country: String },
    isGift: { type: Boolean, default: false },
    giftMessage: String,
    orderAddOns: [{ name: String, price: Number }],

    items: { type: [OrderItemSchema], required: true },

    subtotal: { type: Number, required: true },
    fulfilment: {
      type: { type: String, enum: ["delivery", "pickup"], required: true },
      fee: { type: Number, required: true },        // 500 delivery, 0 pickup
    },
    total: { type: Number, required: true },

    channel: { type: String, enum: ["whatsapp", "payhere"], default: "whatsapp" },
    status: {
      type: String,
      enum: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
  },
  { timestamps: true }
);

OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ "customer.phone": 1 });

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
