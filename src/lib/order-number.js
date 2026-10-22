export async function allocateOrderReference(Counter, year) {
  let counter;
  try { counter = await Counter.findOneAndUpdate({ _id: `orders:${year}` }, { $inc: { value: 1 } }, { upsert: true, returnDocument: "after" }).lean(); }
  catch (error) {
    if (error.code !== 11000) throw error;
    counter = await Counter.findOneAndUpdate({ _id: `orders:${year}` }, { $inc: { value: 1 } }, { returnDocument: "after" }).lean();
  }
  return `CP-${year}-${String(counter.value).padStart(6, "0")}`;
}
