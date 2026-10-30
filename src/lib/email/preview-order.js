// Fictional customer data only. This preview never creates an order or sends mail.
export function previewOrder(covers = []) {
  const sample = (index, fallback) => ({ name: covers[index]?.name || fallback.name, thumbnail: covers[index]?.mockup?.url || covers[index]?.image?.url || fallback.image, priceAdd: 0 });
  return {
    orderId: "EMAIL-PREVIEW", orderReference: "CP-2026-000128", channel: "whatsapp", paymentStatus: "unpaid", paymentMode: "live", status: "confirmed", createdAt: new Date("2026-10-30T06:00:00Z"),
    trackingId: `CPTRK-${"A".repeat(32)}`,
    customer: { name: "Sarah Perera", email: "sarah@example.com", phone: "+94 77 123 4567", address: "12, Sample Road", city: "Colombo", district: "Colombo", postalCode: "00500", country: "LK", note: "Please call before delivery." },
    fulfilment: { type: "delivery", fee: 500 },
    items: [
      { name: "Weekly Planner", image: "/images/covers/hd/abs01-sky-canvas.webp", cover: sample(0, { name: "Sky Canvas", image: "/images/covers/hd/abs01-sky-canvas.webp" }), coverType: "hardcover", layout: { label: "Weekly Planner" }, binding: "spiral", spiralColour: "white", paper: "Premium Off-White", finish: "Matte", personalisation: { text: "SARAH", font: "Montreal", placement: "Bottom", foil: "Gold" }, addOns: [{ name: "Custom foiling", price: 500 }, { name: "Book ribbon", price: 200 }], quantity: 1, unitPrice: 3600, unitMinor: 360000, lineTotal: 3600, lineMinor: 360000 },
      { name: "Notebook Planner", image: "/images/covers/hd/dre03-pink-marble.webp", cover: sample(1, { name: "Pink Marble", image: "/images/covers/hd/dre03-pink-marble.webp" }), coverType: "softcover", layout: { label: "Notebook Planner" }, binding: "perfectbound", paper: "80 gsm Brilliant White", finish: "Gloss", innerPages: { label: "Mixed — ruled and dotted" }, personalisation: { text: "A LITTLE SPACE TO GROW", font: "Glacial Indifference", placement: "Top", foil: "Silver" }, addOns: [{ name: "Custom foiling", price: 500 }], quantity: 1, unitPrice: 3200, unitMinor: 320000, lineTotal: 3200, lineMinor: 320000 },
    ],
    subtotal: 6800, subtotalMinor: 680000, feeMinor: 50000, total: 7800, totalMinor: 780000,
    orderAddOns: [{ name: "Gift wrap", price: 500 }], isGift: true, giftMessage: "For a year full of good things.",
    deliveryEstimate: { preorder: true, deliveriesFrom: "2026-11-12", earliestDate: "2026-11-12", latestDate: "2026-11-12", preorderMessage: "Thank you for being part of our 2027 collection." },
  };
}
