import { createElement as h } from "react";
import { Body, Button, Column, Container, Head, Hr, Html, Img, Link, Preview, Row, Section, Text } from "react-email";

const ink = "#51483f";
const muted = "#7b7269";
const rule = "#e5e1dc";
const copy = { margin: "0 0 12px", fontSize: "14px", lineHeight: "23px", color: ink };
const small = { margin: "0 0 5px", fontSize: "12px", lineHeight: "19px", color: muted };
const heading = { margin: "0 0 16px", fontSize: "12px", lineHeight: "18px", fontWeight: "400", letterSpacing: "1.4px", textTransform: "uppercase", color: muted };

function ItemImage({ item }) {
  if (item.image) return h(Img, { src: item.image, alt: `${item.coverName || item.name} cover`, width: "108", height: "148", className: "product-photo", style: { display: "block", width: "108px", height: "148px", objectFit: "contain", border: "0", backgroundColor: "#f5f3ef" } });
  return h(Section, { style: { width: "108px", backgroundColor: "#f5f3ef" } }, h(Text, { style: { ...small, margin: "0", padding: "30px 10px", textAlign: "center" } }, "Colour Press", h("br"), item.coverName || item.name));
}

export function Product({ item }) {
  return h(Section, { style: { borderBottom: `1px solid ${rule}`, padding: "28px 0" } },
    h(Row, {},
      h(Column, { className: "product-image-cell", width: "128", style: { width: "128px", verticalAlign: "top", paddingRight: "20px" } }, h(ItemImage, { item })),
      h(Column, { style: { verticalAlign: "top" } },
        h(Row, {},
          h(Column, { className: "product-title-cell", style: { verticalAlign: "top", paddingRight: "12px" } }, h(Text, { style: { margin: "0 0 14px", color: "#302b26", fontSize: "20px", lineHeight: "25px", fontWeight: "400" } }, item.name)),
          h(Column, { className: "product-price-cell", width: "100", style: { width: "100px", verticalAlign: "top", textAlign: "right" } }, h(Text, { style: { ...copy, margin: "0", whiteSpace: "nowrap", fontSize: "14px" } }, item.total), h(Text, { style: { ...small, margin: "3px 0 12px", fontSize: "11px" } }, `Qty: ${item.quantity}`)),
        ),
        item.quantity > 1 && h(Text, { style: small }, `${item.unit} each`),
        item.details.map(([name, value]) => h(Text, { key: name, style: { ...small, overflowWrap: "anywhere", wordBreak: "break-word" } }, h("span", { style: { color: muted } }, `${name}: `), h("span", { style: { color: ink } }, value))),
        item.addOns.length > 0 && h(Section, { style: { paddingTop: "12px" } }, h(Text, { style: { ...small, color: ink, marginBottom: "4px" } }, "Add-ons"), item.addOns.map((addon, index) => h(Text, { key: index, style: small }, `${addon.name} · ${addon.price}${item.quantity > 1 ? " each" : ""}`)), h(Text, { style: { ...small, fontSize: "11px", marginTop: "5px" } }, "Included in the item price above.")),
      ),
    ),
  );
}

export function TotalRow({ name, amount, strong = false }) {
  return h(Row, {},
    h(Column, {}, h(Text, { style: { ...copy, fontSize: strong ? "16px" : "13px", margin: strong ? "14px 0 0" : "0 0 8px", fontWeight: strong ? "600" : "400" } }, name)),
    h(Column, { style: { textAlign: "right" } }, h(Text, { style: { ...copy, fontSize: strong ? "16px" : "13px", margin: strong ? "14px 0 0" : "0 0 8px", whiteSpace: "nowrap", fontWeight: strong ? "600" : "400" } }, amount)),
  );
}

export function Address({ title, lines }) {
  return h(Column, { className: "address-cell", width: "50%", style: { width: "50%", verticalAlign: "top", paddingRight: "20px", paddingBottom: "20px" } }, h(Text, { style: heading }, title), lines.filter(Boolean).map((line, index) => h(Text, { key: index, style: { ...small, color: ink, marginBottom: "3px", wordBreak: "break-word" } }, line)));
}

export default function OrderEmailTemplate({ model }) {
  return h(Html, { lang: "en" },
    h(Head, {}, h("meta", { name: "color-scheme", content: "light" }), h("meta", { name: "supported-color-schemes", content: "light" }), h("style", {}, `
      @media only screen and (max-width: 600px) {
        .email-shell > tbody > tr > td { padding: 12px 0 !important; }
        .email-content > tbody > tr > td { padding-left: 22px !important; padding-right: 22px !important; }
        .email-header > tbody > tr > td { padding: 36px 20px 30px !important; }
        .brand-name { font-size: 27px !important; letter-spacing: 3px !important; }
        .header-nav a { font-size: 9px !important; letter-spacing: .8px !important; }
        .product-image-cell { width: 92px !important; padding-right: 14px !important; }
        .product-photo { width: 78px !important; height: 114px !important; }
        .product-title-cell, .product-price-cell { display: block !important; width: 100% !important; text-align: left !important; padding-right: 0 !important; }
        .address-cell { display: block !important; width: 100% !important; padding-right: 0 !important; }
      }
    `)),
    h(Preview, {}, `${model.title} · ${model.reference} · ${model.paymentLabel}`),
    h(Body, { style: { margin: "0", padding: "0", backgroundColor: "#f1f1f1", fontFamily: "Arial, Helvetica, sans-serif", color: ink } },
      h(Section, { className: "email-shell", style: { padding: "30px 12px 40px" } },
        model.trackingUrl && !model.cancelled && h(Container, { style: { maxWidth: "600px", textAlign: "right" } }, h(Link, { href: model.trackingUrl, style: { display: "inline-block", color: ink, fontSize: "10px", lineHeight: "16px", textDecoration: "underline", marginBottom: "14px" } }, "View your order")),
        h(Container, { style: { maxWidth: "600px", width: "100%", margin: "0 auto", backgroundColor: "#ffffff" } },
          h(Section, { className: "email-header", style: { backgroundColor: "#1c1c1b", padding: "45px 32px 38px", textAlign: "center" } },
            h(Link, { href: model.siteUrl, style: { textDecoration: "none", color: "#ffffff" } }, h(Text, { className: "brand-name", style: { fontFamily: "'PP Neue Montreal', Arial, Helvetica, sans-serif", fontSize: "36px", lineHeight: "44px", fontWeight: "400", letterSpacing: "4px", color: "#ffffff", margin: "0 0 22px" } }, "COLOUR PRESS")),
            h(Text, { className: "header-nav", style: { margin: "0", lineHeight: "16px", fontSize: "10px", letterSpacing: "1.2px" } },
              [["PLANNERS", "/shop/planners"], ["NOTEBOOKS", "/shop/notebooks"], ["OUR STORY", "/about"]].map(([name, url], index) => h("span", { key: name }, index > 0 && h("span", { style: { color: "#1c1c1b" } }, "　　"), h(Link, { href: `${model.siteUrl}${url}`, style: { color: "#e9e5df", textDecoration: "none" } }, name))),
            ),
          ),
          h(Section, { className: "email-content", style: { padding: "42px 40px 0", textAlign: "center" } },
            model.sandbox && h(Text, { style: { ...small, marginBottom: "20px", color: "#805c38" } }, "SANDBOX TEST · This is not a production order."),
            h(Text, { style: copy }, model.customerName ? `Dear ${model.customerName},` : "Hello,"),
            model.cancelled
              ? h(Section, {},
                  h(Text, { style: { ...copy, color: "#a13737", fontSize: "22px", lineHeight: "29px", fontWeight: "600", margin: "18px 0 15px" } }, "Your order has been cancelled"),
                  h(Text, { style: { ...copy, maxWidth: "430px", margin: "0 auto 18px" } }, "We’re sorry your order could not go ahead."),
                  h(Text, { style: { ...copy, maxWidth: "430px", margin: "0 auto 18px", whiteSpace: "pre-line" } }, h("strong", {}, "Reason for cancellation: "), model.reason || "Please contact our team for details."),
                  h(Text, { style: { ...copy, maxWidth: "430px", margin: "0 auto 26px" } }, "If you have any questions about your order or payment, please contact us on WhatsApp."),
                )
              : h(Section, {},
                  h(Text, { style: { ...copy, marginBottom: "5px" } }, "Thank you for shopping with Colour Press."),
                  h(Text, { style: { ...copy, maxWidth: "430px", margin: "0 auto 24px" } }, model.message),
                ),
            h(Text, { style: { ...copy, marginBottom: "26px" } }, model.cancelled ? "Order details for your records" : "Below are your order details for your records."),
            h(Text, { style: { ...small, marginBottom: "5px", fontSize: "11px", letterSpacing: ".5px" } }, "Order number"),
            h(Text, { style: { ...copy, fontSize: "20px", lineHeight: "27px", marginBottom: "8px", color: "#302b26" } }, model.reference),
            h(Text, { style: { ...small, fontSize: "11px", marginBottom: "24px" } }, [model.placedOn, model.paymentLabel].filter(Boolean).join(" · ")),
            model.arrival && h(Section, { style: { padding: "0 12px 20px" } }, h(Text, { style: { ...small, marginBottom: "6px", letterSpacing: ".4px" } }, model.preorder ? "Pre-order delivery" : model.pickup ? "Collection timing" : "Estimated delivery"), h(Text, { style: { ...copy, margin: "0", fontSize: "14px" } }, model.arrival), model.preorder && h(Text, { style: { ...small, margin: "8px 0 0", fontSize: "11px" } }, "Deliveries begin from this date; it is not a guaranteed arrival date.")),
            !model.cancelled && model.reason && h(Text, { style: { ...copy, whiteSpace: "pre-line", marginBottom: "24px" } }, model.reason),
            h(Hr, { style: { border: "0", borderTop: "1px solid #51483f", margin: "14px 0 0" } }),
          ),
          h(Section, { className: "email-content", style: { padding: "0 40px" } },
            model.items.map((item, index) => h(Product, { key: index, item })),
            h(Section, { style: { padding: "25px 0 28px" } },
              h(TotalRow, { name: "Subtotal", amount: model.subtotal }),
              model.bulkDiscount && h(TotalRow, { name: "10% quantity discount", amount: `−${model.bulkDiscount}` }),
              model.orderAddOns.map((addon, index) => h(TotalRow, { key: index, name: addon.name, amount: addon.price })),
              h(TotalRow, { name: model.pickup ? "Collection" : "Delivery", amount: model.fee }),
              model.coupon && h(TotalRow, { name: `Promo code (${model.coupon.code})`, amount: `−${model.coupon.discount}` }),
              h(TotalRow, { name: "Total", amount: model.total, strong: true }),
              h(Text, { style: { ...small, marginTop: "12px", fontSize: "11px", textAlign: "right" } }, `${model.paymentLabel} · LKR`),
            ),
            h(Hr, { style: { border: "0", borderTop: `1px solid ${rule}`, margin: "0" } }),
            h(Section, { style: { padding: "28px 0 8px" } }, h(Row, {}, h(Address, { title: "Customer", lines: model.customerLines }), h(Address, { title: model.pickup ? "Collection" : "Delivery address", lines: model.addressLines }))),
            model.billingLines.length > 0 && h(Section, {}, h(Text, { style: heading }, "Billing address"), ...model.billingLines.map((line, index) => h(Text, { key: index, style: { ...small, color: ink } }, line))),
            (model.gift || model.note) && h(Section, { style: { padding: "0 0 24px" } }, model.gift && h(Text, { style: { ...copy, fontSize: "13px", whiteSpace: "pre-line" } }, h("strong", {}, "Gift message: "), model.gift), model.note && h(Text, { style: { ...copy, fontSize: "13px", whiteSpace: "pre-line" } }, h("strong", {}, "Order note: "), model.note)),
            model.trackingUrl && !model.cancelled && h(Section, { style: { textAlign: "center", padding: "8px 0 32px" } }, h(Button, { href: model.trackingUrl, style: { backgroundColor: "#1c1c1b", color: "#ffffff", padding: "15px 30px", fontSize: "12px", lineHeight: "16px", letterSpacing: ".7px", textDecoration: "none", borderRadius: "0" } }, "TRACK YOUR ORDER"), h(Text, { style: { ...small, fontSize: "10px", margin: "14px 0 0", overflowWrap: "anywhere", wordBreak: "break-all" } }, `Tracking ID: ${model.trackingId}`)),
          ),
          h(Section, { className: "email-content", style: { borderTop: `1px solid ${rule}`, padding: "28px 40px 32px", textAlign: "center" } }, h(Text, { style: { ...copy, fontSize: "13px", marginBottom: "8px" } }, "Need a hand with your order?"), h(Text, { style: { ...small, marginBottom: "22px" } }, h(Link, { href: model.whatsappUrl, style: { color: ink, textDecoration: "underline" } }, "Contact us on WhatsApp"), "　·　", h(Link, { href: `${model.siteUrl}/faq`, style: { color: ink, textDecoration: "underline" } }, "Ordering FAQs")), h(Text, { style: { ...small, margin: "0", fontSize: "10px", letterSpacing: "1.5px" } }, "COLOUR PRESS STATIONERY")),
        ),
        h(Container, { style: { maxWidth: "600px", textAlign: "center" } }, h(Text, { style: { ...small, margin: "20px 20px 0", fontSize: "10px" } }, "Made for your kind of year.", h("br"), "Keep this email as a record of your selected details.")),
      ),
    ),
  );
}
