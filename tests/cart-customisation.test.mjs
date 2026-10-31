import test from "node:test";
import assert from "node:assert/strict";
import { products } from "../src/data/products.js";
import { savedSelection } from "../src/lib/cart-customisation.js";
import { buildCheckoutPayload } from "../src/lib/checkout-inputs.js";

const product = products.find((row) => row.slug === "notebook-planner");

test("solid covers, paper and lamination survive reopening a customised line", () => {
  const selection = savedSelection(product, { config: { coverId: "solid-colour", colour: "Teal", paper: "Premium Off-White", finish: "Gloss", binding: "Softcover spiral bound" } });
  assert.equal(selection.coverMode, "solid");
  assert.equal(selection.solidHex, "#4CAEB2");
  assert.equal(selection.paper, "Premium Off-White");
  assert.equal(selection.finish, "Gloss");
});

test("a quick-add item reopens at its advertised softcover price", () => {
  const selection = savedSelection(product, { key: product.slug, price: 2700 });
  assert.equal(selection.cover, "softcover");
  assert.equal(product.prices[selection.cover], 2700);
});

test("older product-page keys restore the actual design and binding", () => {
  const selection = savedSelection(product, {
    key: "notebook-planner-notebook-planner-abs01-sky-canvas-hardcover-spiral-pages-",
    price: 3000,
  });
  assert.equal(selection.coverId, "abs01-sky-canvas");
  assert.equal(selection.cover, "hardcover");
  assert.equal(selection.binding, "spiral");
});

test("saved configuration takes priority over an older cart key", () => {
  const selection = savedSelection(product, {
    key: "notebook-planner-hardcover-hardbound",
    config: { coverId: "hold", coverType: "softcover", bindingId: "softcover-spiral", colour: "Navy" },
    price: 3200,
  });
  assert.equal(selection.coverId, "hold");
  assert.equal(selection.cover, "softcover");
  assert.equal(selection.binding, "spiral");
  assert.equal(selection.colourId, "navy");
});

test("legacy personalised items restore selections from their named configuration", () => {
  const selection = savedSelection(product, {
    key: "notebook-planner|old-customisation",
    config: { cover: "Sky Canvas", binding: "Hardcover spiral bound" },
    price: 3500,
  });
  assert.equal(selection.coverId, "abs01-sky-canvas");
  assert.equal(selection.cover, "hardcover");
  assert.equal(selection.binding, "spiral");
});

test("edited configurations retain quantity and all customisation in the order contract", () => {
  const { payload, errors } = buildCheckoutPayload({
    form: { firstName: "Sample", lastName: "Customer", phone: "0771234567", email: "sample@example.com", area: "pickup" },
    items: [{ key: `${product.slug}|edited|sample`, qty: 2, price: 3400, config: {
      cover: "Sky Canvas", coverType: "softcover", binding: "Softcover spiral bound", name: "Sample Name",
      initials: "CP", font: "Montreal", place: "Bottom", foil: "Silver", addons: ["Book ribbon"], note: "Keep this message",
    } }],
  });
  assert.deepEqual(errors, {});
  const line = payload.items[0];
  assert.equal(line.productSlug, product.slug);
  assert.equal(line.quantity, 2);
  assert.equal(line.selection.coverType, "softcover");
  assert.equal(line.selection.cover, "Sky Canvas");
  assert.equal(line.personalisation.initials, "CP");
  assert.equal(line.personalisation.placement, "Bottom");
  assert.deepEqual(line.addOnSlugs, ["book-ribbon"]);
  assert.equal(line.note, "Keep this message");
  assert.equal("price" in line, false);
});
