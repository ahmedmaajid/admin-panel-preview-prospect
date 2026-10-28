import test from "node:test";
import assert from "node:assert/strict";
import { normaliseCoverOrder, swapCoverOrder } from "../src/config/cover-order.js";

test("cover positions repair duplicates and keep hidden covers after active designs", () => {
  const input = [{ _id: "old", name: "Old", order: 1, isActive: false }, { _id: "b", name: "B", order: 1 }, { _id: "a", name: "A", order: 1 }];
  const rows = normaliseCoverOrder(input);
  assert.deepEqual(rows.map(r => [r._id, r.order]), [["a", 1], ["b", 2], ["old", 3]]);
  assert.equal(input[1].order, 1);
});

test("moving a cover to an occupied position swaps exactly those covers", () => {
  const rows = Array.from({ length: 5 }, (_, i) => ({ _id: String(i + 1), name: String(i + 1), order: i + 1 }));
  const result = swapCoverOrder(rows, "2", 5);
  assert.deepEqual(result.map(r => r._id), ["1", "5", "3", "4", "2"]);
  assert.deepEqual(result.map(r => r.order), [1, 2, 3, 4, 5]);
  assert.equal(rows[1]._id, "2");
  assert.throws(() => swapCoverOrder(rows, "missing", 1));
  assert.throws(() => swapCoverOrder(rows, "2", 0));
  assert.throws(() => swapCoverOrder(rows, "2", 6));
});
