import assert from "node:assert/strict";
import test from "node:test";
import { notebookLayoutsFromProduct, plannerProductHref } from "../src/config/planner-layouts.js";

test("notebook shop cards come from admin inner pages and keep the selection through the cover journey", () => {
  const product = {
    slug: "2027-notebook",
    basePrice: 2700,
    description: "Notebook",
    innerPages: [
      { value: "ruled", label: "Ruled", image: "/ruled.png", description: "Writing lines" },
      { value: "dotted", label: "Dotted", image: "/dotted.png" },
      { value: "blank", label: "Blank", image: "/blank.png" },
      { value: "mixed", label: "Mixed", image: "/mixed.png" },
      { value: "grid", label: "Grid", image: "/grid.png", description: "For diagrams", priceAdd: 100 },
    ],
  };
  const layouts = notebookLayoutsFromProduct(product);
  assert.deepEqual(layouts.map(layout => layout.pageStyle), ["ruled", "dotted", "blank", "mixed", "grid"]);
  assert.equal(layouts[4].image, "/grid.png");
  assert.equal(layouts[4].description, "For diagrams");
  assert.equal(layouts[4].price, 2800);
  for (const layout of layouts) {
    const href = plannerProductHref({ slug: "2027-notebook", pageStyle: layout.pageStyle }, "bluebell");
    assert.equal(new URL(href, "https://www.colourpress.lk").searchParams.get("pageStyle"), layout.pageStyle);
    assert.equal(new URL(href, "https://www.colourpress.lk").searchParams.get("coverDesign"), "bluebell");
  }
});
