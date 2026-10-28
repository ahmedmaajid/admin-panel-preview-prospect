export function normaliseCoverOrder(rows) {
  return [...rows].sort((a, b) => Number(b.isActive !== false) - Number(a.isActive !== false) || (Number(a.order) || 0) - (Number(b.order) || 0) || a.name.localeCompare(b.name) || String(a._id).localeCompare(String(b._id)))
    .map((row, index) => ({ ...row, order: index + 1 }));
}

export function swapCoverOrder(rows, id, position) {
  const ordered = [...rows].sort((a, b) => a.order - b.order);
  const index = ordered.findIndex(row => String(row._id) === String(id));
  if (index < 0) throw new Error("Cover not found.");
  if (!Number.isSafeInteger(position) || position < 1 || position > ordered.length) throw new Error("Choose an available display position.");
  const target = position - 1;
  [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
  return ordered.map((row, i) => ({ ...row, order: i + 1 }));
}
