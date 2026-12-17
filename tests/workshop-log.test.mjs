import test from "node:test";
import assert from "node:assert/strict";
import { workshopRows, workshopCsv } from "../src/lib/workshop-log.js";

test("workshop log keeps item choices and identifies manual WhatsApp records separately", () => {
  const rows = workshopRows([{ orderId: "CP1", createdAt: new Date("2026-10-29"), channel: "payhere", customer: { name: "Customer", phone: "+94771234567" }, status: "pending", paymentStatus: "paid", total: 5000, items: [{ name: "Daily Planner", quantity: 2, lineTotal: 5000, paper: "Off white", finish: "Gloss", cover: { name: "The Gambit" }, personalisation: { text: "Name", font: "Font name", foil: "Gold" } }] }], [{ reference: "WA1", createdAt: new Date("2026-10-28"), customer: "Offline", phone: "0771234567", product: "Weekly", quantity: 1, total: 2500 }]);
  assert.equal(rows.length, 2); assert.equal(rows[0].cover, "The Gambit"); assert.equal(rows[0].font, "Font name");
  assert.equal(rows[1].channel, "WhatsApp (manual)"); assert.match(rows[1].payment, /Verify offline/);
});
test("CSV protects formula-like customer text and escapes quotes", () => {
  const csv = workshopCsv([{ customer: '=HYPERLINK("x")', phone: "+94771234567", notes: 'Text, "quoted"' }]);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes("'=HYPERLINK")); assert.ok(csv.includes("'+94771234567")); assert.ok(csv.includes('Text, ""quoted""'));
});

test("workshop export includes selected premium product variants", () => {
  const [row] = workshopRows([{
    orderId: "CP2", createdAt: new Date("2026-12-17"), customer: { name: "Customer" }, totalMinor: 355000,
    items: [{
      name: "Velour – A6 Daily Planner", quantity: 1, lineTotal: 3550,
      optionSelections: [{ groupKey: "velour", groupName: "Velour", choices: [{ key: "burgundy", name: "Burgundy" }] }],
    }],
  }], []);
  assert.equal(row.variants, "Velour: Burgundy");
  const csv = workshopCsv([row]);
  assert.ok(csv.includes("Product variants"));
  assert.ok(csv.includes("Velour: Burgundy"));
});
