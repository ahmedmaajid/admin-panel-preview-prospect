import { SOLID_COVER_ID, findSolidCover } from "../config/solid-covers.js";

// Older bag lines stored their choices in the label/key. Prefer explicit fields
// and use those labels only when reopening an older item.
export function savedSelection(product, item) {
  const config = item.config || {};
  const text = `${item.key || ""}, ${item.opts || ""}`.toLowerCase();
  const bindings = product.bindings || [];
  const savedBinding = bindings.find((row) => row.id === config.bindingId || row.name === config.binding);
  const cover = config.coverType || savedBinding?.cover ||
    (text.includes("softcover") ? "softcover" : text.includes("hardcover") ? "hardcover" :
      Number(item.unitPrice ?? item.price) === product.prices?.hardcover ? "hardcover" : "softcover");
  const binding = savedBinding?.binding ||
    (text.includes("spiral") ? "spiral" : text.includes("perfectbound") || text.includes("perfect bound") ? "perfectbound" : text.includes("hardbound") || text.includes("hard bound") ? "hardbound" :
      bindings.find((row) => row.cover === cover)?.binding);
  const design = product.covers?.find((row) => row.id === config.coverId || row.name === config.cover) ||
    product.covers?.find((row) => text.includes(row.id.toLowerCase()) || text.includes(row.name.toLowerCase()));
  const colour = product.colours?.find((row) => row.name === config.colour) ||
    product.colours?.find((row) => text.includes(row.id.toLowerCase()));
  const page = product.pages?.find((row) => row.id === config.pageId || row.name === config.pages) ||
    product.pages?.find((row) => text.includes(row.id.toLowerCase()));
  return {
    coverMode: config.ownDesignUrl ? "upload" : config.coverId === SOLID_COVER_ID ? "solid" : "collection",
    solidColour: config.solidColour || config.colour || "",
    solidColourLabel: config.solidColourLabel || config.colour || "",
    solidHex: config.solidColourHex || product.solidCoverColours?.find((row) => row.value === config.solidColour || row.label === config.colour)?.hex || findSolidCover(config.colour)?.hex || "",
    paper: config.paper || product.paperOptions?.[0] || "",
    finish: config.finish || product.finishOptions?.[0] || "",
    cover, binding, spiralColour: config.spiralColour || "black", coverId: design?.id || product.covers?.[0]?.id || "",
    colourId: colour?.id || product.colours?.[0]?.id || "",
    innerPage: page?.id || product.pages?.[0]?.id || "",
  };
}
