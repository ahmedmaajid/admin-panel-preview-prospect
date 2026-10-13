import { ADD_ONS, calcLineTotal, DELIVERY_AREAS, FULFILMENT, PROCESSING_TIME } from "@/config/pricing";
import { products } from "@/data/products";
import { orderText, rupees } from "@/lib/orderText";
import { site } from "@/lib/site";

export const CHECKOUT_FORM_KEY = "cp-checkout-form";
export const ORDER_KEY = "cp-orders";
export const SUGGEST_SLUGS = ["gift-wrap"];
export const GIFT_LIMIT = 180;

const whole = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 });

export function lkr(amount) {
  return `LKR ${whole.format(Math.round(Number(amount) || 0))}`;
}

export function readJson(store, key, fallback) {
  try {
    const value = JSON.parse(store.getItem(key) || "");
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

export function productFor(item) {
  const key = String(item?.key || "");
  return (
    products
      .filter((product) => key === product.slug || key.startsWith(`${product.slug}|`) || key.startsWith(`${product.slug}-`))
      .sort((a, b) => b.slug.length - a.slug.length)[0] || null
  );
}

export function isPersonalised(item) {
  const config = item?.config || {};
  const name = (config.name || "").trim();
  const initials = (config.initials || "").trim();
  const foil = (config.foil || "").toLowerCase();
  if (name || initials) return true;
  if (foil && foil !== "none") return true;
  const text = String(item?.opts || "");
  return /name |initials |foil/i.test(text);
}

export function optionLine(item) {
  const product = productFor(item);
  const config = item?.config;
  if (!config) return item?.opts || "";
  const cover = config.cover || "";
  const allows = product?.covers?.find((row) => row.name === cover)?.allowsColour;
  const pages = product?.type === "notebook" ? config.pages : "";
  return [cover, config.binding, allows ? config.colour : "", pages].filter(Boolean).join(", ");
}

export function personalLine(item) {
  if (!isPersonalised(item)) return "";
  const config = item?.config || {};
  const bits = [
    config.name ? `Name ${String(config.name).trim().toUpperCase()}` : "",
    config.initials ? `Initials ${config.initials}` : "",
    config.font || "",
    config.foil && String(config.foil).toLowerCase() !== "none" ? `${config.foil} foil` : "",
    config.place || "",
    config.file ? config.file : "",
  ].filter(Boolean);
  return bits.join(", ");
}

export function itemAddons(item) {
  const names = item?.config?.addons;
  const named = Array.isArray(names) ? names : [];
  const extra = item?.lineAddons || [];
  return [
    ...named.map((name) => ({ name, price: ADD_ONS.find((row) => row.name === name)?.price || 0, source: "item" })),
    ...extra.map((row) => ({ name: row.name, price: Number(row.price) || 0, source: "line" })),
  ];
}

export function suggestAddons(items, orderAddons) {
  const taken = new Set([
    ...orderAddons.map((row) => row.slug),
    ...items.flatMap((item) => itemAddons(item).map((row) => ADD_ONS.find((add) => add.name === row.name)?.slug).filter(Boolean)),
  ]);
  const slugs = new Set(items.flatMap((item) => (productFor(item)?.addons || []).map((row) => row.id || row.slug)));
  return ADD_ONS.filter((row) => SUGGEST_SLUGS.includes(row.slug) && slugs.has(row.slug) && !taken.has(row.slug)).slice(0, 3);
}

export function deliveryChoice(id) {
  if (id === "pickup") return { id: "pickup", label: "Pickup", fee: FULFILMENT.pickup.fee, time: "when ready" };
  return DELIVERY_AREAS.find((area) => area.id === id) || null;
}

export function estimateText(items, areaId) {
  const madeToOrder = items.some((item) => {
    const product = productFor(item);
    return product?.corporate || product?.madeToOrder || product?.type === "corporate";
  });
  if (madeToOrder) return "Delivery timeline confirmed after order approval";
  const area = deliveryChoice(areaId);
  const personal = items.some(isPersonalised);
  if (personal) {
    const after = area ? area.time : "the delivery time for your area";
    return `Personalised items take ${PROCESSING_TIME} to make, then ${after} after dispatch`;
  }
  return area ? area.time : "Select an area";
}

export function orderTotals(items, orderAddons, areaId) {
  const subtotal = items.reduce((sum, item) => sum + calcLineTotal(item), 0);
  const extras = orderAddons.reduce((sum, row) => sum + (Number(row.price) || 0), 0);
  const area = deliveryChoice(areaId);
  const delivery = area ? area.fee : null;
  return { subtotal, extras, delivery, total: subtotal + extras + (delivery || 0) };
}

export function whatsAppHref(items, orderAddons, areaId, customer) {
  const totals = orderTotals(items, orderAddons, areaId);
  const area = deliveryChoice(areaId);
  const body = [
    "Hi Colour Press, I'd like to place this order.",
    ...items.map((item) =>
      orderText({
        name: item.title,
        sku: item.config?.sku || productFor(item)?.sku,
        qty: item.qty,
        cover: item.config?.cover,
        binding: item.config?.binding,
        colour: optionLine(item).includes(item.config?.colour || "\u0000") ? item.config?.colour : "",
        pages: productFor(item)?.type === "notebook" ? item.config?.pages : "",
        personalisation: personalLine(item) || "None",
        addons: [...itemAddons(item).map((row) => row.name), ...[]].join(", ") || "None",
        total: calcLineTotal(item),
      }),
    ),
    orderAddons.length ? `Order add-ons: ${orderAddons.map((row) => `${row.name} ${rupees(row.price)}`).join(", ")}` : "",
    customer?.name ? `Name: ${customer.name}` : "",
    customer?.phone ? `Mobile: ${customer.phone}` : "",
    area ? `Delivery: ${area.label} ${lkr(area.fee)}` : "Delivery: to be confirmed",
    `Total: ${rupees(totals.total)}`,
    estimateText(items, areaId),
  ]
    .filter(Boolean)
    .join("\n\n");
  return `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(body)}`;
}

export function nextOrderNumber() {
  const orders = readJson(localStorage, ORDER_KEY, []);
  const seq = Array.isArray(orders) ? orders.length + 1 : 1;
  const digits = String(1000 + ((seq * 97) % 9000)).slice(-4);
  return `CP${digits}`;
}

export function createOrder({ items, orderAddons, form, areaId }) {
  const totals = orderTotals(items, orderAddons, areaId);
  const area = deliveryChoice(areaId);
  const number = nextOrderNumber();
  const order = {
    number,
    createdAt: new Date().toISOString(),
    items: items.map((item) => ({
      key: item.key,
      title: item.title,
      qty: item.qty,
      img: item.img,
      options: optionLine(item),
      personalisation: personalLine(item),
      addons: itemAddons(item),
      lineTotal: calcLineTotal(item),
      config: item.config || null,
    })),
    orderAddons,
    subtotal: totals.subtotal,
    deliveryFee: totals.delivery || 0,
    total: totals.total,
    customer: {
      firstName: form.firstName,
      lastName: form.lastName,
      phone: form.phone,
      email: form.email,
      company: form.company,
    },
    delivery: {
      method: area?.id === "pickup" ? "pickup" : "delivery",
      area: area?.label || "",
      fee: totals.delivery || 0,
      address: area?.id === "pickup" ? "" : form.address,
      city: form.city,
      district: form.district,
      postal: form.postal,
    },
    billing: form.billingDifferent
      ? { address: form.billAddress, city: form.billCity, district: form.billDistrict, postal: form.billPostal }
      : null,
    gift: Boolean(form.gift),
    giftMessage: form.gift ? form.giftMessage : "",
    notes: form.notes,
    orderType: form.gift ? "Gift" : "Personal",
    estimate: estimateText(items, areaId),
    payment: "payhere",
  };
  const orders = readJson(localStorage, ORDER_KEY, []);
  localStorage.setItem(ORDER_KEY, JSON.stringify([...(Array.isArray(orders) ? orders : []), order]));
  // PayHere: replace this store-and-redirect with the gateway payload built from `order`.
  return order;
}

export const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  company: "",
  showCompany: false,
  address: "",
  city: "",
  district: "",
  postal: "",
  area: "",
  gift: false,
  giftMessage: "",
  showNotes: false,
  notes: "",
  billingDifferent: false,
  billAddress: "",
  billCity: "",
  billDistrict: "",
  billPostal: "",
};

const PHONE = /^(?:\+94|0)?7\d{8}$/;

export function validateForm(form) {
  const errors = {};
  if (!form.firstName.trim()) errors.firstName = "Add a first name";
  if (!form.lastName.trim()) errors.lastName = "Add a last name";
  if (!PHONE.test(form.phone.replace(/[\s-]/g, ""))) errors.phone = "Use a Sri Lankan mobile number";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Add a valid email";
  if (!form.area) errors.area = "Choose a delivery method";
  const pickup = form.area === "pickup";
  if (!pickup) {
    if (!form.address.trim()) errors.address = "Add a delivery address";
    if (!form.city.trim()) errors.city = "Add a city or town";
    if (!form.district.trim()) errors.district = "Add a district";
    if (!/^\d{5}$/.test(form.postal.trim())) errors.postal = "Add a 5 digit postal code";
  }
  if (form.billingDifferent) {
    if (!form.billAddress.trim()) errors.billAddress = "Add a billing address";
    if (!form.billCity.trim()) errors.billCity = "Add a billing city";
    if (!form.billDistrict.trim()) errors.billDistrict = "Add a billing district";
    if (!/^\d{5}$/.test(form.billPostal.trim())) errors.billPostal = "Add a 5 digit postal code";
  }
  return errors;
}
