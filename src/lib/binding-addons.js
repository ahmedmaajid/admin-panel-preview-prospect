// Cover material does not determine binding: both hard and soft covers can be spiral.
export function allowsBindingAddon(addon, binding) {
  return addon.slug !== "book-ribbon" || ["hardbound", "perfectbound"].includes(binding);
}
