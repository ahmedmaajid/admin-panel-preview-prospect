const productTypes = new Set(["planner", "notebook", "stationery", "gift-set", "corporate"]);
const coverTypes = new Set(["hardcover", "softcover"]);
const defaultBindings = new Set(["spiral", "hardbound", "perfectbound"]);
const letteringMethods = new Set(["gold-foil", "debossing"]);
const defaultSpiralColours = new Set(["black", "white"]);
const placements = new Set(["top-left", "top-centre", "top-right", "bottom-left", "bottom-centre", "bottom-right"]);
const objectIdPattern = /^[a-f0-9]{24}$/i;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class ProductInputError extends Error {}

function fail(message) {
  throw new ProductInputError(message);
}

function cleanText(value, label, { required = false, max = 500 } = {}) {
  if (typeof value !== "string") fail(`${label} must be text.`);
  const cleaned = value.trim();
  if (required && !cleaned) fail(`${label} is required.`);
  if (cleaned.length > max) fail(`${label} is too long.`);
  return cleaned;
}

function cleanNumber(value, label, { integer = false, min = 0, defaultValue } = {}) {
  if ((value === "" || value == null) && defaultValue !== undefined) return defaultValue;
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || (integer && !Number.isInteger(value))) {
    fail(`${label} must be ${integer ? "a whole number" : "a valid number"} of ${min} or more.`);
  }
  return value;
}

function cleanBoolean(value, label) {
  if (typeof value !== "boolean") fail(`${label} must be true or false.`);
  return value;
}

function cleanObjectId(value, label) {
  if (typeof value !== "string" || !objectIdPattern.test(value)) fail(`Select a valid ${label}.`);
  return value;
}

function cleanArray(value, label, max) {
  if (!Array.isArray(value) || value.length > max) fail(`${label} contains too many items.`);
  return value;
}

function cleanStringList(value, label, maxItems, maxLength = 100) {
  return [...new Set(cleanArray(value, label, maxItems).map((item) => cleanText(item, label, { required: true, max: maxLength })))];
}

function cleanReferenceList(value, label) {
  return [...new Set(cleanArray(value, label, 100).map((id) => cleanObjectId(id, label)))];
}

function cleanImageUrl(value, label, required = false) {
  const url = cleanText(value, label, { required, max: 2000 });
  if (!url) return "";
  if (/^\/images\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp)$/.test(url)) return url;
  try {
    if (new URL(url).protocol !== "https:") fail(`${label} must use HTTPS.`);
  } catch (error) {
    if (error instanceof ProductInputError) throw error;
    fail(`${label} is not a valid URL.`);
  }
  return url;
}

function cleanRows(value, label, max, mapper) {
  return cleanArray(value, label, max).map((row, index) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) fail(`${label} ${index + 1} is invalid.`);
    return mapper(row, index);
  });
}

export function parseProductInput(body, { bindingValues = defaultBindings, spiralColourValues = defaultSpiralColours } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) fail("Invalid product details.");

  const name = cleanText(body.name, "Product name", { required: true, max: 200 });
  const slug = cleanText(body.slug, "URL slug", { required: true, max: 200 }).toLowerCase();
  const sku = cleanText(body.sku ?? "", "Product code/SKU", { max: 80 });
  if (!slugPattern.test(slug)) fail("Use only lowercase letters, numbers and hyphens in the URL slug.");
  if (!productTypes.has(body.type)) fail("Select a valid product type.");

  const images = cleanRows(body.images ?? [], "Product images", 12, (row, index) => ({
    url: cleanImageUrl(row.url, `Product image ${index + 1}`, true),
    alt: cleanText(row.alt ?? "", `Product image ${index + 1} alternative text`, { max: 300 }),
  }));

  const layouts = cleanRows(body.layouts ?? [], "Layouts", 20, (row, index) => ({
    label: cleanText(row.label, `Layout ${index + 1} label`, { required: true, max: 100 }),
    value: cleanText(row.value, `Layout ${index + 1} value`, { required: true, max: 100 }),
    hardcoverPrice: cleanNumber(row.hardcoverPrice, `Layout ${index + 1} hardcover price`, { defaultValue: 0 }),
    softcoverPrice: cleanNumber(row.softcoverPrice, `Layout ${index + 1} softcover price`, { defaultValue: 0 }),
  }));

  const innerPages = cleanRows(body.innerPages ?? [], "Inner page choices", 20, (row, index) => ({
    label: cleanText(row.label, `Inner page choice ${index + 1} label`, { required: true, max: 100 }),
    value: cleanText(row.value, `Inner page choice ${index + 1} value`, { required: true, max: 100 }),
    priceAdd: cleanNumber(row.priceAdd, `Inner page choice ${index + 1} price`, { defaultValue: 0 }),
    image: cleanImageUrl(row.image ?? "", `Inner page choice ${index + 1} image`),
    description: cleanText(row.description ?? "", `Inner page choice ${index + 1} description`, { max: 400 }),
  }));
  const optionGroups = cleanRows(body.optionGroups ?? [], "Option groups", 20, (group, groupIndex) => {
    const label = `Option group ${groupIndex + 1}`;
    const key = cleanText(group.key, `${label} key`, { required: true, max: 80 }).toLowerCase();
    if (!slugPattern.test(key)) fail(`${label} needs a valid key.`);
    if (!['single', 'multiple'].includes(group.selectionMode)) fail(`${label} needs a valid selection mode.`);
    if (!['buttons', 'swatches', 'cards', 'dropdown'].includes(group.displayType)) fail(`${label} needs a valid display style.`);
    const options = cleanRows(group.options ?? [], `${label} choices`, 50, (choice, choiceIndex) => {
      const choiceLabel = `${label} choice ${choiceIndex + 1}`;
      const choiceKey = cleanText(choice.key, `${choiceLabel} key`, { required: true, max: 80 }).toLowerCase();
      if (!slugPattern.test(choiceKey)) fail(`${choiceLabel} needs a valid key.`);
      if (choice.hex && !/^#[a-f0-9]{6}$/i.test(choice.hex)) fail(`${choiceLabel} colour must be a six-digit hex value.`);
      return {
        key: choiceKey,
        name: cleanText(choice.name, `${choiceLabel} name`, { required: true, max: 100 }),
        image: cleanImageUrl(choice.image ?? '', `${choiceLabel} image`),
        hex: cleanText(choice.hex ?? '', `${choiceLabel} colour`, { max: 7 }),
        description: cleanText(choice.description ?? '', `${choiceLabel} description`, { max: 400 }),
        priceAdd: cleanNumber(choice.priceAdd, `${choiceLabel} additional price`, { defaultValue: 0 }),
        order: choiceIndex,
        isActive: cleanBoolean(choice.isActive ?? true, `${choiceLabel} active status`),
        tracksStock: cleanBoolean(choice.tracksStock ?? false, `${choiceLabel} stock tracking`),
        stockQuantity: cleanNumber(choice.stockQuantity, `${choiceLabel} stock quantity`, { integer: true, defaultValue: 0 }),
      };
    });
    if (!options.some((choice) => choice.isActive)) fail(`${label} needs at least one active choice.`);
    if (new Set(options.map((choice) => choice.key)).size !== options.length) fail(`${label} choice keys must be unique.`);
    return {
      key, name: cleanText(group.name, `${label} name`, { required: true, max: 100 }),
      required: cleanBoolean(group.required ?? false, `${label} required status`),
      tracksStock: cleanBoolean(group.tracksStock ?? false, `${label} stock tracking`),
      selectionMode: group.selectionMode, displayType: group.displayType,
      order: groupIndex, options,
    };
  });
  if (new Set(optionGroups.map((group) => group.key)).size !== optionGroups.length) fail('Option group keys must be unique.');
  if (body.type === "notebook" && new Set(innerPages.map(page => page.value)).size !== innerPages.length) fail("Each notebook page style needs a different value.");
  const cardInput = body.plannerCard ?? {};
  if (typeof cardInput !== "object" || Array.isArray(cardInput)) fail("Planner shop card is invalid.");
  const plannerCard = {
    enabled: cleanBoolean(cardInput.enabled ?? false, "Show planner shop card"),
    order: cleanNumber(cardInput.order, "Planner card order", { integer: true, defaultValue: 100 }),
    title: cleanText(cardInput.title ?? "", "Planner card title", { max: 100 }),
    shortTitle: cleanText(cardInput.shortTitle ?? "", "Planner card short title", { max: 100 }),
    caption: cleanText(cardInput.caption ?? "", "Planner card caption", { max: 400 }),
    image: cleanImageUrl(cardInput.image ?? "", "Planner card image"),
  };
  if (plannerCard.enabled && body.type !== "planner") fail("Only planner products can appear as planner layout cards.");

  const specs = cleanRows(body.specs ?? [], "Specifications", 50, (row, index) => ({
    label: cleanText(row.label, `Specification ${index + 1} label`, { required: true, max: 100 }),
    value: cleanText(row.value, `Specification ${index + 1} value`, { required: true, max: 300 }),
  }));

  const customisation = body.customisation;
  if (!customisation || typeof customisation !== "object" || Array.isArray(customisation)) fail("Customisation details are invalid.");
  const selectedPlacements = cleanStringList(customisation.placements ?? [], "Personalisation placements", 6);
  if (selectedPlacements.some((value) => !placements.has(value))) fail("Select valid personalisation placements.");

  const selectedCoverTypes = cleanStringList(body.coverTypes ?? [], "Cover types", 2);
  const selectedBindings = cleanStringList(body.bindings ?? [], "Bindings", 30);
  const selectedSpiralColours = cleanStringList(body.spiralColours ?? [], "Spiral colours", 30);
  const selectedLetteringMethods = cleanStringList(customisation.letteringMethods ?? [], "Lettering methods", 2);
  const selectedFontIds = cleanStringList(customisation.fontIds ?? [], "Personalisation fonts", 50);
  const initialsOnly = cleanBoolean(customisation.initialsOnly, "Initials only");
  if (selectedCoverTypes.some((value) => !coverTypes.has(value))) fail("Select valid cover types.");
  if (selectedBindings.some((value) => !bindingValues.has(value))) fail("Select valid bindings from Price Management.");
  if (selectedSpiralColours.some((value) => !spiralColourValues.has(value))) fail("Select valid spiral colours from Price Management.");
  if (selectedLetteringMethods.some((value) => !letteringMethods.has(value))) fail("Select valid lettering methods.");
  if (initialsOnly && selectedLetteringMethods.length && selectedFontIds.length === 0) fail("Select Clarendon BT in Personalisation fonts for initials-only products.");
  if (selectedBindings.includes("spiral") && selectedSpiralColours.length === 0) fail("Select at least one spiral colour.");

  return {
    name,
    slug,
    sku,
    type: body.type,
    category: cleanObjectId(body.category, "category"),
    shortDescription: cleanText(body.shortDescription ?? "", "Short description", { max: 400 }),
    description: cleanText(body.description ?? "", "Description", { max: 10000 }),
    images,
    plannerCard,
    basePrice: cleanNumber(body.basePrice, "Base price"),
    acceptingOrders: cleanBoolean(body.acceptingOrders ?? true, "Accepting orders"),
    quoteOnly: cleanBoolean(body.quoteOnly, "Quote only"),
    layouts,
    coverTypes: selectedCoverTypes,
    bindings: selectedBindings,
    spiralColours: selectedBindings.includes("spiral") ? selectedSpiralColours : [],
    innerPages,
    paperOptions: cleanStringList(body.paperOptions ?? [], "Paper options", 10),
    finishOptions: cleanStringList(body.finishOptions ?? [], "Cover finishes", 10),
    optionGroups,
    customisation: {
      coverDesigns: cleanReferenceList(customisation.coverDesigns ?? [], "cover design"),
      allowOwnDesign: cleanBoolean(customisation.allowOwnDesign, "Allow own design"),
      ownDesignPrice: cleanNumber(customisation.ownDesignPrice, "Own design price", { defaultValue: 0 }),
      allowPersonalisation: cleanBoolean(customisation.allowPersonalisation, "Allow personalisation"),
      personalisationPrice: cleanNumber(customisation.personalisationPrice, "Personalisation price", { defaultValue: 0 }),
      maxNameLength: cleanNumber(customisation.maxNameLength, "Maximum name length", { integer: true, min: 1 }),
      initialsOnly,
      letteringMethods: selectedLetteringMethods,
      fontIds: selectedFontIds,
      placements: selectedPlacements,
    },
    addOns: cleanReferenceList(body.addOns ?? [], "add-on"),
    specs,
    included: cleanStringList(body.included ?? [], "Included items", 50, 300),
    processingDays: cleanNumber(body.processingDays, "Processing days", { integer: true }),
    isActive: cleanBoolean(body.isActive, "Active status"),
    isFeatured: cleanBoolean(body.isFeatured, "Featured status"),
    isNewArrival: cleanBoolean(body.isNew, "New status"),
    tags: cleanStringList(body.tags ?? [], "Tags", 50),
  };
}
