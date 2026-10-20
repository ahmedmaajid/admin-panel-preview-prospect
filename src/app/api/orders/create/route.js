import { NextResponse } from "next/server";
import { isSameOrigin } from "@/lib/admin-request";
import { DELIVERY_AREAS, FULFILMENT } from "@/config/pricing";
import { products } from "@/data/products";
import connectDB from "@/lib/mongodb";
import AddOn from "@/models/AddOn";
import Order from "@/models/Order";
import Product from "@/models/Product";

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const seen = globalThis.colourpressOrderKeys ??= new Map();
const objectId = /^[a-f0-9]{24}$/i;
const customerDesignPath = (url, slug) => {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    const folder = `/colourpress/files/customer-designs/${slug}/`;
    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com" || !parsed.pathname.includes("/raw/upload/") || !parsed.pathname.includes(folder) || !parsed.pathname.toLowerCase().endsWith(".pdf")) return null;
    return parsed.toString();
  } catch {
    return null;
  }
};

function references(body) {
  const rows = [];
  for (const item of Array.isArray(body?.items) ? body.items : []) {
    const qty = item?.quantity;
    const values = [
      ...(Array.isArray(item?.addOnIds) ? item.addOnIds : []),
      ...(Array.isArray(item?.addOnSlugs) ? item.addOnSlugs : []),
    ];
    for (const value of values) rows.push({ value: String(value), qty });
  }
  for (const value of [...(Array.isArray(body?.orderAddOnIds) ? body.orderAddOnIds : []), ...(Array.isArray(body?.orderAddOnSlugs) ? body.orderAddOnSlugs : [])]) {
    rows.push({ value: String(value), qty: 1 });
  }
  return rows;
}

function catalogueUnit(item, product) {
  if (!product?.prices && !product?.layouts?.length) return null;
  const cover = String(item?.selection?.coverType || [item?.selection?.cover, item?.selection?.binding].filter(Boolean).join(" ")).toLowerCase();
  const coverType = cover.includes("soft") ? "softcover" : cover.includes("hard") ? "hardcover" : "";
  if (product.prices) {
    if (coverType) return product.prices[coverType] ?? null;
    return product.prices.softcover ?? product.prices.hardcover ?? null;
  }
  const layout = product.layouts.find((row) => row.value === item?.selection?.layout) || product.layouts[0];
  if (!layout) return null;
  if (coverType && product.coverTypes?.includes(coverType)) return layout[`${coverType}Price`] ?? product.basePrice;
  if (coverType) return null;
  return layout.softcoverPrice ?? layout.hardcoverPrice ?? product.basePrice ?? null;
}

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);
  const key = request.headers.get("idempotency-key") || "";
  if (key && seen.has(key)) return json(seen.get(key));

  let body;
  try { body = JSON.parse(await request.text()); } catch { return json({ message: "Invalid order details." }, 400); }

  try {
    await connectDB();
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length || items.length > 50) return json({ message: "Your bag must contain between 1 and 50 items." }, 400);
    const submittedSlugs = [...new Set(items.map((item) => item?.productSlug).filter((slug) => typeof slug === "string"))];
    const mongoProducts = submittedSlugs.length
      ? await Product.find({ slug: { $in: submittedSlugs }, isActive: true })
        .select("name slug basePrice layouts coverTypes bindings spiralColours innerPages images customisation.allowOwnDesign customisation.ownDesignPrice")
        .lean()
      : [];
    const mongoBySlug = new Map(mongoProducts.map((product) => [product.slug, product]));

    const refs = references(body);
    const foilLines = items.filter((item) => {
      const foil = String(item?.personalisation?.foil || "").toLowerCase();
      return foil && foil !== "none";
    });
    const ids = refs.filter((row) => objectId.test(row.value)).map((row) => row.value);
    const slugs = [...refs.filter((row) => !objectId.test(row.value)).map((row) => row.value), ...(foilLines.length ? ["custom-foiling"] : [])];
    const addOns = ids.length || slugs.length
      ? await AddOn.find({ isActive: true, $or: [...(ids.length ? [{ _id: { $in: ids } }] : []), ...(slugs.length ? [{ slug: { $in: slugs } }] : [])] }).select("name slug price").lean()
      : [];
    const byId = new Map(addOns.map((row) => [String(row._id), row]));
    const bySlug = new Map(addOns.map((row) => [row.slug, row]));

    let orderAddOnTotal = 0;
    const pricedLines = [];
    for (const item of items) {
      const qty = item.quantity;
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) return json({ message: "Check the quantity of each item." }, 400);
      const product = products.find((row) => row.slug === item?.productSlug && row.isActive !== false) || mongoBySlug.get(item?.productSlug);
      const unit = catalogueUnit(item, product);
      if (unit == null) return json({ message: "One of the products in your bag is no longer available." }, 400);
      const chosen = [...(Array.isArray(item.addOnIds) ? item.addOnIds : []), ...(Array.isArray(item.addOnSlugs) ? item.addOnSlugs : [])];
      const lineAddOns = [];
      let lineAddOnPerUnit = 0;
      for (const value of chosen) {
        const addOn = objectId.test(String(value)) ? byId.get(String(value)) : bySlug.get(String(value));
        if (!addOn) return json({ message: "An add-on in your bag is no longer available." }, 400);
        lineAddOns.push({ name: addOn.name, price: addOn.price });
        lineAddOnPerUnit += addOn.price;
      }
      const foil = String(item?.personalisation?.foil || "").toLowerCase();
      if (foil && foil !== "none") {
        const foiling = bySlug.get("custom-foiling");
        if (!foiling) return json({ message: "Custom foiling is not available." }, 400);
        if (!lineAddOns.some((row) => row.name === foiling.name)) {
          lineAddOns.push({ name: foiling.name, price: foiling.price });
          lineAddOnPerUnit += foiling.price;
        }
      }
      const selection = item.selection || {};
      const ownDesignUrl = customerDesignPath(item.designFileUrl, item.productSlug);
      if (ownDesignUrl === null) return json({ message: "A customer design upload could not be verified. Please upload the PDF again." }, 400);
      if (ownDesignUrl && product._id && !product.customisation?.allowOwnDesign) return json({ message: "This product no longer accepts customer cover uploads." }, 400);
      if (ownDesignUrl && product.customisation?.ownDesignPrice > 0) {
        lineAddOns.push({ name: "Own cover design", price: product.customisation.ownDesignPrice });
        lineAddOnPerUnit += product.customisation.ownDesignPrice;
      }
      const coverType = ["hardcover", "softcover"].includes(selection.coverType) ? selection.coverType : undefined;
      const bindingText = String(selection.binding || "").toLowerCase();
      const binding = bindingText.includes("spiral") ? "spiral" : bindingText.includes("hard") ? "hardbound" : undefined;
      const spiralColour = binding === "spiral" && ["black", "white"].includes(selection.spiralColour) ? selection.spiralColour : undefined;
      pricedLines.push({
        product: product._id,
        name: product.name,
        image: product.images?.[0]?.url || "",
        layout: selection.layout ? { label: product.layouts?.find((row) => row.value === selection.layout)?.label || selection.layout, priceAdd: 0 } : undefined,
        coverType,
        binding,
        spiralColour,
        innerPages: selection.pages ? { label: selection.pages, priceAdd: 0 } : undefined,
        cover: selection.cover ? { name: selection.cover, thumbnail: "", priceAdd: 0 } : undefined,
        colour: selection.colour ? { name: selection.colour, hex: "" } : undefined,
        ownDesignUrl: ownDesignUrl || undefined,
        designFileName: item.designFileName || undefined,
        note: item.note || undefined,
        personalisation: {
          text: item.personalisation?.name || item.personalisation?.initials || "",
          font: item.personalisation?.font || "",
          placement: item.personalisation?.placement || "",
          foil: item.personalisation?.foil || "",
          price: 0,
        },
        quantity: qty,
        unitPrice: unit,
        lineTotal: (unit + lineAddOnPerUnit) * qty,
        addOns: lineAddOns,
      });
    }

    for (const value of [...(Array.isArray(body.orderAddOnIds) ? body.orderAddOnIds : []), ...(Array.isArray(body.orderAddOnSlugs) ? body.orderAddOnSlugs : [])]) {
      const addOn = objectId.test(String(value)) ? byId.get(String(value)) : bySlug.get(String(value));
      if (!addOn) return json({ message: "An add-on in your order is no longer available." }, 400);
      orderAddOnTotal += addOn.price;
    }

    const orderAddOns = [...new Set([...(Array.isArray(body.orderAddOnIds) ? body.orderAddOnIds : []), ...(Array.isArray(body.orderAddOnSlugs) ? body.orderAddOnSlugs : [])])]
      .map((value) => objectId.test(String(value)) ? byId.get(String(value)) : bySlug.get(String(value)))
      .filter(Boolean)
      .map((addon) => ({ name: addon.name, price: addon.price }));

    const method = body.fulfilment?.method === "pickup" ? "pickup" : "delivery";
    const fee = method === "pickup" ? FULFILMENT.pickup.fee : DELIVERY_AREAS[0].fee;
    const subtotal = pricedLines.reduce((sum, line) => sum + line.lineTotal, 0);
    const total = subtotal + orderAddOnTotal + fee;
    const customer = body.customer || {};
    const name = `${customer.firstName || ""} ${customer.lastName || ""}`.trim();
    const phone = typeof customer.phone === "string" ? customer.phone : "";
    if (!name || !phone) return json({ message: "Add your name and mobile number." }, 400);

    const count = await Order.countDocuments();
    const orderId = `CP${String(1000 + ((count + 1) * 97) % 9000).slice(-4)}`;
    const savedOrder = await Order.create({
      orderId,
      customer: {
        name,
        phone,
        email: customer.email || "",
        company: customer.company || "",
        address: body.fulfilment?.address?.line1 || "",
        city: body.fulfilment?.address?.city || "",
        district: body.fulfilment?.address?.district || "",
        postalCode: body.fulfilment?.address?.postalCode || "",
        country: body.fulfilment?.address?.country || "",
        note: typeof body.note === "string" ? body.note : "",
      },
      billingAddress: body.billingAddress || undefined,
      isGift: Boolean(body.gift?.isGift),
      giftMessage: body.gift?.isGift && typeof body.gift?.message === "string" ? body.gift.message : "",
      items: pricedLines,
      orderAddOns,
      subtotal,
      fulfilment: { type: method, fee },
      total,
      channel: "payhere",
      paymentStatus: "unpaid",
    });

    const responseBody = {
      orderId,
      placedAt: savedOrder.createdAt.toISOString(),
      total,
      subtotal,
      fulfilmentFee: fee,
      orderAddOns,
      paymentStatus: "unpaid",
      items: pricedLines.map(({ name: itemName, image, layout, coverType: itemCoverType, binding: itemBinding, spiralColour: itemSpiralColour, innerPages, cover, colour, ownDesignUrl, designFileName, personalisation, addOns: itemAddOns, quantity, unitPrice, lineTotal }) => ({
        name: itemName, image, layout, coverType: itemCoverType, binding: itemBinding, spiralColour: itemSpiralColour,
        innerPages, cover, colour, ownDesignUrl, designFileName, personalisation, addOns: itemAddOns, quantity, unitPrice, lineTotal,
      })),
    };
    if (key) seen.set(key, responseBody);
    return json(responseBody);
  } catch {
    return json({ message: "We could not save your order. Please try again." }, 503);
  }
}
