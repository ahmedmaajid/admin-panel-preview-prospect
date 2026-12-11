import { createElement as h } from "react";
import { Body, Button, Container, Head, Hr, Html, Link, Preview, Row, Section, Text } from "react-email";
import { Address, Product, TotalRow } from "./order-template.js";

const ink = "#51483f";
const muted = "#7b7269";
const copy = { margin: "0 0 12px", fontSize: "14px", lineHeight: "22px", color: ink };
const heading = { margin: "0 0 14px", fontSize: "12px", lineHeight: "18px", letterSpacing: "1.4px", textTransform: "uppercase", color: muted };

export default function AdminOrderTemplate({ model, kind }) {
  const review = kind === "admin_review";
  const paid = kind === "admin_paid";
  const title = review ? "Payment needs investigation" : paid ? "Paid order received" : "New WhatsApp order";
  const status = review ? "Review payment in PayHere before production." : paid ? "Payment received" : "Order confirmed · Payment pending";
  return h(Html, { lang: "en" },
    h(Head, {}, h("meta", { name: "color-scheme", content: "light" }), h("style", {}, `
      @media only screen and (max-width: 600px) {
        .admin-shell > tbody > tr > td { padding: 12px 0 !important; }
        .admin-content > tbody > tr > td { padding-left: 20px !important; padding-right: 20px !important; }
        .admin-header > tbody > tr > td { padding: 32px 20px !important; }
        .product-image-cell { width: 92px !important; padding-right: 14px !important; }
        .product-photo { width: 78px !important; height: 114px !important; }
        .product-title-cell, .product-price-cell { display: block !important; width: 100% !important; text-align: left !important; padding-right: 0 !important; }
        .address-cell { display: block !important; width: 100% !important; padding-right: 0 !important; }
      }
    `)),
    h(Preview, {}, `${title} · ${model.reference} · ${model.customerName}`),
    h(Body, { style: { margin: "0", padding: "0", backgroundColor: "#f1f1f1", fontFamily: "Arial, Helvetica, sans-serif", color: ink } },
      h(Section, { className: "admin-shell", style: { padding: "30px 12px 40px" } },
        h(Container, { style: { maxWidth: "600px", width: "100%", margin: "0 auto", backgroundColor: "#ffffff" } },
          h(Section, { className: "admin-header", style: { backgroundColor: "#1c1c1b", padding: "38px 40px", textAlign: "center" } },
            h(Text, { style: { fontFamily: "'PP Neue Montreal', Arial, Helvetica, sans-serif", color: "#ffffff", fontSize: "27px", lineHeight: "34px", letterSpacing: "3px", margin: "0" } }, "COLOUR PRESS"),
            h(Text, { style: { color: "#e9e5df", fontSize: "10px", letterSpacing: "1.5px", margin: "12px 0 0" } }, "ADMIN ORDER ALERT"),
          ),
          h(Section, { className: "admin-content", style: { padding: "36px 40px 0" } },
            model.sandbox && h(Text, { style: { ...copy, color: "#805c38" } }, "SANDBOX TEST · Do not fulfil this order."),
            h(Text, { style: { ...copy, color: "#302b26", fontSize: "24px", lineHeight: "30px", marginBottom: "8px" } }, title),
            h(Text, { style: { ...copy, fontWeight: "600", marginBottom: "18px", color: review ? "#a13737" : ink } }, status),
            h(Text, { style: { ...copy, marginBottom: "4px" } }, "Order: ", h("strong", {}, model.reference)),
            model.placedOn && h(Text, { style: { ...copy, fontSize: "12px", color: muted } }, `Placed ${model.placedOn}`),
            model.arrival && h(Text, { style: { ...copy, margin: "12px 0 0" } }, h("strong", {}, model.preorder ? "Pre-order delivery: " : model.pickup ? "Collection timing: " : "Estimated delivery: "), model.arrival),
            h(Button, { href: `${model.siteUrl}/admin`, style: { display: "inline-block", backgroundColor: "#1c1c1b", color: "#ffffff", padding: "13px 22px", margin: "22px 0 28px", fontSize: "12px", textDecoration: "none" } }, "VIEW ORDER IN ADMIN"),
            h(Hr, { style: { border: "0", borderTop: `1px solid ${muted}`, margin: "0" } }),
            h(Text, { style: { ...heading, margin: "26px 0 0" } }, `Items · ${model.items.length}`),
            ...model.items.map((item, index) => h(Product, { key: index, item })),
            h(Section, { style: { padding: "26px 0" } },
              h(TotalRow, { name: "Subtotal", amount: model.subtotal }),
              model.bulkDiscount && h(TotalRow, { name: "10% quantity discount", amount: `−${model.bulkDiscount}` }),
              ...model.orderAddOns.map((addon, index) => h(TotalRow, { key: index, name: addon.name, amount: addon.price })),
              h(TotalRow, { name: model.pickup ? "Collection" : "Delivery", amount: model.fee }),
              model.coupon && h(TotalRow, { name: `Promo code (${model.coupon.code})`, amount: `−${model.coupon.discount}` }),
              h(TotalRow, { name: "Total", amount: model.total, strong: true }),
            ),
            h(Hr, { style: { border: "0", borderTop: "1px solid #e5e1dc", margin: "0" } }),
            h(Section, { style: { padding: "26px 0 8px" } }, h(Row, {}, h(Address, { title: "Customer", lines: model.customerLines }), h(Address, { title: model.pickup ? "Collection" : "Delivery address", lines: model.addressLines }))),
            model.billingLines.length > 0 && h(Section, {}, h(Text, { style: heading }, "Billing address"), ...model.billingLines.map((line, index) => h(Text, { key: index, style: { ...copy, fontSize: "12px", marginBottom: "3px" } }, line))),
            model.gift && h(Text, { style: { ...copy, whiteSpace: "pre-line" } }, h("strong", {}, "Gift message: "), model.gift),
            model.note && h(Text, { style: { ...copy, whiteSpace: "pre-line" } }, h("strong", {}, "Customer note: "), model.note),
            model.trackingId && h(Text, { style: { ...copy, fontSize: "12px", margin: "18px 0 28px", overflowWrap: "anywhere" } }, `Tracking ID: ${model.trackingId}`),
          ),
          h(Section, { className: "admin-content", style: { borderTop: "1px solid #e5e1dc", padding: "24px 40px 30px" } }, h(Text, { style: { ...copy, fontSize: "12px", color: muted, margin: "0" } }, "The selections above are the customer’s saved order details. ", h(Link, { href: `${model.siteUrl}/admin`, style: { color: ink, textDecoration: "underline" } }, "Open the admin panel"), " for the full record and any payment updates.")),
        ),
      ),
    ),
  );
}
