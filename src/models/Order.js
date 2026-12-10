import mongoose from "mongoose";

const { Schema } = mongoose;

// One product in the order, with a COPY of everything the customer chose.
// We copy names and prices so old orders never change if a product is edited later.
const OrderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product" },
    productCode: String,
    name: { type: String, required: true },          // "2027 Year Planner"
    image: String,

    layout: { label: String, priceAdd: Number },     // "Weekly planner"
    coverType: { type: String, enum: ["hardcover", "softcover"] },
    binding: String,
    bindingLabel: String,
    spiralColour: String,
    spiralColourLabel: String,
    paper: String,
    finish: String,
    optionSelections: [{ groupKey: String, groupName: String, choices: [{ key: String, name: String, priceAdd: Number, tracksStock: { type: Boolean, default: false } }] }],
    innerPages: { label: String, priceAdd: Number }, // "Dotted"

    cover: { name: String, thumbnail: String, priceAdd: Number },
    colour: { name: String, hex: String },
    ownDesignUrl: String,                            // customer's PDF on Cloudinary
    designFileName: String,
    note: String,
    // Resolved preview inputs for new orders; no migration of customer records.
    mockup: { type: new Schema({
      version: Number, designImage: String, colourHex: String, centre: Boolean,
      addons: [String], bandColour: String, ribbonColour: String,
    }, { _id: false }), default: undefined },

    personalisation: {
      text: String,        // "SHASHI"
      font: String,
      fontId: String,
      fontUrl: String,
      placement: String,
      foil: String,
      foilHex: String,
      letteringMethod: String,
      price: Number,
    },

    addOns: [{ name: String, price: Number }],

    quantity: { type: Number, required: true, min: 1, max: 20 },
    unitPrice: { type: Number, required: true },     // price of ONE, calculated on the server
    lineTotal: { type: Number, required: true },     // unitPrice x quantity
    unitMinor: Number,
    lineMinor: Number,
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    orderId: { type: String, required: true, unique: true }, // "CP1001", shown to the customer
    orderReference: String,
    trackingId: String,
    trackingActivatedAt: Date,
    activeCheckoutKey: { type: String, select: false },
    paymentOwnerKey: { type: String, select: false },
    checkoutInput: { type: Schema.Types.Mixed, select: false },
    quoteVersion: { type: Number, default: 1 },
    checkoutVersion: Number,
    ownerHash: { type: String, select: false },
    idempotencyHash: { type: String, select: false },
    requestHash: { type: String, select: false },
    subtotalMinor: Number,
    feeMinor: Number,
    discountMinor: { type: Number, default: 0, min: 0 },
    bulkDiscountMinor: { type: Number, default: 0, min: 0 },
    coupon: { type: new Schema({ couponId: String, code: String, discountType: { type: String, enum: ["fixed", "percentage"] }, discountValue: Number, discountAmount: Number, discountAmountMinor: Number, minimumOrderAmount: Number, expiresAt: Date }, { _id: false }), default: undefined },
    totalMinor: Number,
    currency: { type: String, enum: ["LKR"] },
    paymentMode: { type: String, enum: ["sandbox", "live"] },
    paymentMerchant: { type: String, select: false },
    paymentId: String,
    paymentMethod: String,
    paymentStartedAt: Date,
    recoveryStartedAt: Date,
    paymentExpiresAt: Date,
    paidAt: Date,
    paymentReview: { type: Boolean, default: false },
    captureVerified: { type: Boolean, default: false },
    inventoryDeductedAt: Date,
    inventoryReview: { type: Boolean, default: false },
    inventoryReviewReason: { type: String, default: "" },
    paymentRevision: { type: Number, default: 0 },
    manualPaymentEvents: [{ key: String, from: String, to: String, admin: String, adminName: String, at: Date, note: String, amountMinor: Number }],
    // WhatsApp: total verified offline receipts; PayHere: additional offline receipts only.
    adminReceivedMinor: { type: Number, min: 0 },
    manualRefundEvents: [{ key: String, kind: { type: String, enum: ["refund", "reverse"] }, amountMinor: Number, valueReductionMinor: Number, reverses: String, note: String, admin: String, adminName: String, at: Date }],
    orderAdjustments: [{ key: String, kind: { type: String, enum: ["charge", "discount", "reverse"] }, deltaMinor: Number, note: String, admin: String, adminName: String, at: Date, reverses: String }],
    paymentReviewReasons: [String],
    paymentAttempts: [{ reference: String, sequence: Number, state: String, amountMinor: Number, currency: String, startedAt: Date, quoteSnapshot: Schema.Types.Mixed }],
    paymentTransactions: [{ paymentId: String, attemptReference: String, state: String, amountMinor: Number, currency: String, source: String, verifiedAt: Date }],
    paymentEvents: [{ key: String, code: String, paymentId: String, attemptReference: String, amountMinor: Number, currency: String, source: String, receivedAt: Date }],
    reconciliations: [{ key: String, outcome: String, adminId: String, adminName: String, at: Date, attemptReference: String, paymentId: String, amountMinor: Number, currency: String, transactionAt: Date, evidence: String, checks: { merchant: Boolean, amount: Boolean, allAttempts: Boolean, captured: Boolean }, from: String, to: String }],
    statusEvents: [{ from: String, to: String, admin: String, at: Date, reason: String }],
    emailEvents: [{ key: String, kind: String, recipient: String, reason: String, state: { type: String, default: "pending" }, createdAt: Date, leaseUntil: Date, leaseToken: String, firstAttemptAt: Date, payload: Schema.Types.Mixed, sentAt: Date, providerId: String, lastError: String }],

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

    deliveryEstimate: {
      minWorkingDays: Number,
      maxWorkingDays: Number,
      placedOn: String,
      earliestDate: String,
      latestDate: String,
      source: { type: String, enum: ["normal", "temporary"] },
      calculatedAt: Date,
      preorder: Boolean,
      deliveriesFrom: String,
      preorderMessage: String,
    },

    channel: { type: String, enum: ["whatsapp", "payhere"], default: "whatsapp" },
    status: {
      type: String,
      enum: ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    paymentStatus: { type: String, enum: ["unpaid", "pending", "authorized", "paid", "failed", "cancelled", "refunded", "chargeback"], default: "unpaid" },
  },
  { timestamps: true, autoIndex: false, autoCreate: false }
);

OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ "customer.phone": 1 });
OrderSchema.index({ idempotencyHash: 1 }, { unique: true, partialFilterExpression: { idempotencyHash: { $type: "string" } } });
OrderSchema.index({ paymentMode: 1, paymentId: 1 }, { unique: true, partialFilterExpression: { paymentId: { $type: "string" } } });
OrderSchema.index({ ownerHash: 1, createdAt: -1 });
OrderSchema.index({ orderReference: 1 }, { unique: true, partialFilterExpression: { orderReference: { $type: "string" } } });
OrderSchema.index({ trackingId: 1 }, { unique: true, partialFilterExpression: { trackingId: { $type: "string" } } });
OrderSchema.index({ activeCheckoutKey: 1 }, { unique: true, partialFilterExpression: { activeCheckoutKey: { $type: "string" } } });
OrderSchema.index({ paymentOwnerKey: 1 }, { unique: true, partialFilterExpression: { paymentOwnerKey: { $type: "string" } } });
OrderSchema.index({ paymentMode: 1, "paymentAttempts.reference": 1 }, { unique: true, partialFilterExpression: { "paymentAttempts.reference": { $type: "string" } } });
OrderSchema.index({ paymentMode: 1, "paymentTransactions.paymentId": 1 }, { unique: true, partialFilterExpression: { "paymentTransactions.paymentId": { $type: "string" } } });
OrderSchema.index({ paymentStatus: 1, paymentReview: 1, createdAt: 1 });

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
