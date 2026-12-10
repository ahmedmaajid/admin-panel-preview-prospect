export function customisationSteps({
  editing = false,
  clientCatalogue = false,
  coverMode = "",
  isGift = false,
  hasPages = false,
  addonCount = 0,
  hasOptionGroups = false,
  colourOnly = false,
}) {
  const steps = [
    editing || clientCatalogue || hasOptionGroups ? { id: "options", label: "Product options" } : null,
    !colourOnly && coverMode === "upload" ? { id: "design", label: "Your cover design" } : null,
    !colourOnly && !isGift && hasPages ? { id: "pages", label: "Pages" } : null,
    colourOnly ? { id: "name", label: "Your initials" } : { id: "name", label: "Your text" },
    colourOnly ? null : { id: "lettering", label: "Lettering" },
    colourOnly ? { id: "finish", label: "Lettering method and placement" } : { id: "finish", label: "Placement and foil" },
    ...Array.from({ length: Math.ceil(addonCount / 4) }, (_, index) => ({ id: "addons", label: "Finishing touches", page: index })),
  ];
  return steps.filter(Boolean);
}

export function textStepForLetteringChoice(steps, hasPersonalisation) {
  return hasPersonalisation ? -1 : steps.findIndex(({ id }) => id === "name");
}
