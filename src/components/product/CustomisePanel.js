"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { addToBag, openBag } from "@/components/cart/bag";
import { BAND_COLOURS, RIBBON_COLOURS } from "@/config/book-accessories";
import { ADD_ONS } from "@/config/pricing";
import { site } from "@/lib/site";
import { BUILTIN_FONTS, isSouthKoreaSerif } from "@/config/fonts";
import { usePersonalisationFonts } from "@/lib/use-personalisation-fonts";
import { PRINTED_LETTERING_COLOURS, SOLID_COVER_GROUPS, SOLID_COVER_ID } from "@/config/solid-covers";

import CustomPreview from "@/components/product/CustomPreview";
import { allowsBindingAddon } from "@/lib/binding-addons";
import { useCustomerDesignPreview } from "@/lib/use-customer-design-preview";
import SolidCoverPicker from "@/components/product/SolidCoverPicker";
import { uploadCustomerDesign } from "@/lib/customer-design-upload";
import { paperUpgradePrice, textPersonalisationPrice } from "@/lib/customisation-pricing";
import { centreCharacter, isInitialsOnly, limitPersonalisationText, personalisationLength, personalisationLimit, repeatedPersonalisationLetter } from "@/lib/personalisation-text";
import { customisationSteps, textStepForLetteringChoice } from "@/lib/customisation-steps";
import { isPremiumCategory } from "@/lib/product-category";

const money = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rs = (n) => `LKR ${money.format(n)}`;
const subscribeToClient = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

const FOIL_PRICE = ADD_ONS.find((item) => item.slug === "custom-foiling")?.price ?? 0;
const BASE_FOILS = [
  { id: "gold", name: "Gold", hex: "#b08d57", stops: ["#B08A3E", "#F2E2AA"] },
  { id: "silver", name: "Silver", hex: "#b9b9b9", stops: ["#9A9FA4", "#F6F7F8"] },
  { id: "rose", name: "Rose Gold", hex: "#c48b86", stops: ["#B06E5E", "#F6D8CC"] },
  { id: "black", name: "Black", hex: "#242424", stops: ["#242424", "#242424"] },
  { id: "white", name: "White", hex: "#f5f3ee", stops: ["#f5f3ee", "#f5f3ee"] },
  { id: "designer", name: "Designer’s Choice (Best Match)", hex: "#8b8176", stops: ["#8b8176", "#8b8176"] },
];
const METALLIC_FOILS = new Set(["gold", "silver", "rose"]);
const PLACES = [
  { id: "top", name: "Top", value: "top-centre", align: "items-start justify-center pt-3" },
  { id: "bottom", name: "Bottom", value: "bottom-centre", align: "items-end justify-center pb-3" },
  { id: "right", name: "Right", value: "bottom-right", align: "items-end justify-end pr-2 pb-3" },
];
const BINDING_DETAILS = {
  hardbound: { label: "Hardbound", description: "A traditional book finish with a firm spine.", image: "/images/products/bindings/blank-hardbound-cover.jpeg" },
  spiral: { label: "Spiral bound", description: "Opens flat, and the pages turn on a wire.", image: "/images/products/bindings/blank-black-spiral-cover.jpeg" },
  perfectbound: { label: "Perfect bound", description: "A smooth, glued spine with a clean edge." },
};

const readParams = () => new URLSearchParams(window.location.search);

// The catalogue flow collects product options here before personalisation and checkout.
export default function CustomisePanel({ product: rawProduct, qty = 1, selection = {}, onSelect, onPageChange, pageChoiceFromShop = false, checkoutOnComplete = false, onCheckout, editItem, onSave, onCancel }) {
  const editing = Boolean(editItem);
  const saved = editItem?.config || {};
  const configuredLetteringMethods = rawProduct.letteringMethods || rawProduct.customisation?.letteringMethods || [];
  const initialsOnly = Boolean(rawProduct.initialsOnly ?? rawProduct.customisation?.initialsOnly);
  const premiumProduct = isPremiumCategory(rawProduct.category);
  const letteringMethods = configuredLetteringMethods;
  const fontIds = rawProduct.personalisationFontIds || rawProduct.customisation?.fontIds || [];
  const allowPersonalisation = Boolean(rawProduct.personal ?? rawProduct.customisation?.allowPersonalisation);
  const premiumLettering = letteringMethods.length > 0;
  const colourOnly = premiumProduct || initialsOnly;
  const configuredPlaces = Array.isArray(rawProduct.placements) ? rawProduct.placements : [];
  const availablePlaces = (configuredPlaces.length ? PLACES.filter((item) => configuredPlaces.includes(item.value)) : colourOnly ? PLACES.filter((item) => item.id !== "top") : PLACES);
  // Premium colour products have a fixed cover and binding. Keep the product
  // data intact for pricing and order records, but remove legacy customer
  // choice sources before rendering the customiser.
  const product = colourOnly
    ? { ...rawProduct, clientCatalogue: false, personal: allowPersonalisation, allowOwnDesign: false, initialsOnly, letteringMethods, personalisationFontIds: fontIds, coverTypes: [], bindings: [], pages: [], innerPages: [], paperOptions: [], finishOptions: [], ...(premiumProduct ? {} : { addons: [], addOns: [] }) }
    : rawProduct;
  const covers = product.covers ?? [];
  const bindings = (product.bindings ?? []).filter((item) => item && typeof item === "object");
  const fallbackColours = (rows) => rows.map(([label, hex]) => ({ value: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), label, hex }));
  const bandColours = product.bandColourOptions || fallbackColours(BAND_COLOURS);
  const ribbonColours = product.ribbonColourOptions || fallbackColours(RIBBON_COLOURS);
  const solidColours = product.solidCoverColours?.length ? product.solidCoverColours : SOLID_COVER_GROUPS.flatMap(({ name: group, colours }) => colours.map(([label, hex]) => ({ value: `${group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, label, hex, group, active: true })));
  const printedColours = product.printedLetteringColours?.length ? product.printedLetteringColours : PRINTED_LETTERING_COLOURS.map(({ name: label, hex }) => ({ value: label.toLowerCase(), label, hex, active: true }));
  const foils = [...BASE_FOILS.slice(0, 3), ...printedColours.map(({ value, label, hex }) => ({ id: value, name: label, hex, stops: [hex, hex] })), ...BASE_FOILS.slice(3)];
  const legacyFoilId = String(saved.foil || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const solidChoice = solidColours.find((row) => row.value === selection.solidColour || row.label === selection.solidColour || row.value === selection.solidColourLabel) || null;
  const selectedColour = (rows, savedValue) => {
    const legacyKey = String(savedValue || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return rows.find((row) => row.value === savedValue || row.label === savedValue || row.value === legacyKey)?.value || "";
  };
  const pages = product.pages ?? [];
  const eligibleBinding = selection.binding || bindings[0]?.binding;
  const addons = (product.addons ?? []).filter((item) => allowsBindingAddon(item, eligibleBinding) && item.slug !== "custom-foiling" && !(product.paperOptions?.length && item.slug === "off-white-pages"));
  const base = product.prices?.softcover ?? product.prices?.hardcover ?? 0;

  const [open, setOpen] = useState(editing);
  const [savedFile, setSavedFile] = useState(saved.file || "");
  const [savedFileUrl, setSavedFileUrl] = useState(saved.ownDesignUrl || "");
  const ownFile = editing ? savedFile : selection.file || "";
  const ownFileUrl = editing ? savedFileUrl : selection.ownDesignUrl || "";
  const ownPreview = useCustomerDesignPreview(ownFileUrl, ownFile);
  const changeDesign = (file, url) => {
    if (editing) { setSavedFile(file); setSavedFileUrl(url); }
    else onSelect?.({ file, ownDesignUrl: url });
  };
  const [uploadingFile, setUploadingFile] = useState(false);
  const uploadInputId = useId();
  const uploadInputRef = useRef(null);
  const [fileUploadError, setFileUploadError] = useState("");
  const coverId = selection.coverId || covers[0]?.id || "";
  const colourId = selection.colourId ?? "";
  const bindingId =
    bindings.find((item) => item.cover === selection.cover && (item.binding ?? item.id) === selection.binding)?.id ?? bindings[0]?.id ?? "";
  const pageId = selection.innerPage || pages[0]?.id || pages[0]?.value || "";
  const setPageId = (id) => onPageChange?.(id);
  const [typedName, setName] = useState(saved.name || "");
  const [typedInitials, setInitials] = useState(saved.initials || "");
  const nameInputRef = useRef(null);
  const initialsInputRef = useRef(null);
  const [textEntryMode, setTextEntryMode] = useState(saved.textEntryMode === "numbers" ? "numbers" : "initials");
  const [letterCase, setLetterCase] = useState("typed");
  const applyCase = (text) => letterCase === "upper" ? text.toUpperCase() : letterCase === "lower" ? text.toLowerCase() : text;
  const name = applyCase(typedName);
  const initials = applyCase(typedInitials);
  const hasPersonalisation = Boolean(name.trim() || initials.trim());
  const { fonts, ready: fontReady, error: fontError, loaded: fontsLoaded } = usePersonalisationFonts(open && allowPersonalisation, fontIds);
  const [place, setPlace] = useState(availablePlaces.find((item) => item.name === saved.place)?.id || availablePlaces[0].id);
  const [selectedFontId, setFontId] = useState(saved.fontId || BUILTIN_FONTS.find((item) => item.name === saved.font)?.id || "");
  const availableFonts = colourOnly && fontIds.length ? fonts.filter((item) => fontIds.includes(item.id)) : fonts;
  const fontId = availableFonts.find((item) => item.id === selectedFontId)?.id || availableFonts[0]?.id || "";
  const savedFoilId = foils.find((item) => item.name === saved.foil || item.id === legacyFoilId)?.id || (saved.foil === "Rose" ? "rose" : "designer");
  const [foilId, setFoilId] = useState(() => (saved.name?.trim() || saved.initials?.trim()) ? savedFoilId : METALLIC_FOILS.has(savedFoilId) ? "designer" : savedFoilId);
  // A lettering method is only valid for products that explicitly offer
  // premium lettering.  Do not invent gold foil as a fallback: ordinary
  // printed-lettering products use foilId/foil instead, and the checkout
  // validator correctly rejects a method that is not in the product config.
  const [letteringMethod, setLetteringMethod] = useState(letteringMethods.includes(saved.letteringMethod) ? saved.letteringMethod : letteringMethods[0] || "");
  const [picked, setPicked] = useState(() => addons.filter((item) => saved.addons?.includes(item.name)).map((item) => item.id));
  const [cardNote, setCardNote] = useState(saved.note || "");
  const [bandColour, setBandColour] = useState(() => selectedColour(bandColours, saved.bandColour));
  const [ribbonColour, setRibbonColour] = useState(() => selectedColour(ribbonColours, saved.ribbonColour));
  const optionGroups = product.optionGroups || [];
  const [optionSelections, setOptionSelections] = useState(saved.optionSelections || {});
  const selectedBandColour = bandColours.find((row) => row.value === bandColour);
  const selectedRibbonColour = ribbonColours.find((row) => row.value === ribbonColour);
  const bandColoursRef = useRef(null);
  const ribbonColoursRef = useRef(null);
  const pendingColourScroll = useRef("");
  const [optionTouched, setOptionTouched] = useState(() => editing && saved.optionsConfirmed ? { cover: true, binding: true, paper: true, finish: true, colour: true } : {});
  const [showOptionErrors, setShowOptionErrors] = useState(false);
  const optionsRef = useRef(null);
  const [foilNotice, setFoilNotice] = useState(0);
  const [showTextRequiredNotice, setShowTextRequiredNotice] = useState(false);
  const [step, setStep] = useState(0);
  const [stepDirection, setStepDirection] = useState("forward");
  const [changingPage, setChangingPage] = useState(false);
  const [previewLarge, setPreviewLarge] = useState(false);
  const [debossingPreviewOpen, setDebossingPreviewOpen] = useState(false);
  const [view, setView] = useState("cover");
  useEffect(() => {
    if (!availablePlaces.some((item) => item.id === place)) setPlace(availablePlaces[0]?.id || "bottom");
  }, [availablePlaces, place]);
  const uploadOwnFile = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setFileUploadError("");
    try {
      const uploaded = await uploadCustomerDesign(file, product.slug);
      changeDesign(uploaded.name, uploaded.url);
    } catch (error) {
      setFileUploadError(error instanceof Error ? error.message : "The design could not be uploaded.");
    } finally {
      setUploadingFile(false);
      input.value = "";
    }
  };
  const closing = useRef(false);
  const closeRef = useRef(() => {});
  const panelRef = useRef(null);

  const cover = covers.find((item) => item.id === coverId) ?? covers[0];
  const isTriumphCard = Boolean(cover?.monogram && selection.coverMode !== "solid" && selection.coverMode !== "upload" && !ownFile);
  const centreLetter = isTriumphCard ? centreCharacter(typedInitials) : "";
  const personalName = isTriumphCard || initialsOnly ? "" : name;
  const personalInitials = isTriumphCard ? centreLetter : initials;
  const textLimit = personalisationLimit(product);
  const nameLimit = Math.max(0, textLimit - (personalInitials.trim() ? personalisationLength(personalInitials.trim()) + 1 : 0));
  const initialsLimit = isTriumphCard ? 1 : Math.max(0, textLimit - (personalName.trim() ? personalisationLength(personalName.trim()) + 1 : 0));
  const repeatedLetter = premiumProduct && letteringMethod === "debossing" ? repeatedPersonalisationLetter(`${personalName} ${personalInitials}`) : "";
  const updatePersonalisationText = (field, value) => {
    const nextName = field === "name" ? applyCase(value) : personalName;
    const nextInitials = field === "initials" ? applyCase(value) : personalInitials;
    if (premiumProduct && letteringMethod === "debossing" && repeatedPersonalisationLetter(`${nextName} ${nextInitials}`)) {
      const input = field === "name" ? nameInputRef.current : initialsInputRef.current;
      input?.animate?.([
        { transform: "translateX(0)", boxShadow: "0 0 0 1px #b44b47", borderColor: "#b44b47" },
        { transform: "translateX(-4px)", boxShadow: "0 0 0 1px #b44b47", borderColor: "#b44b47" },
        { transform: "translateX(4px)", boxShadow: "0 0 0 1px #b44b47", borderColor: "#b44b47" },
        { transform: "translateX(-3px)", boxShadow: "0 0 0 1px #b44b47", borderColor: "#b44b47" },
        { transform: "translateX(0)", boxShadow: "0 0 0 1px #b44b47", borderColor: "#b44b47" },
      ], { duration: 280, easing: "ease-out" });
    }
    if (field === "name") setName(value);
    else setInitials(value);
  };
  const centreFont = fonts.find(isSouthKoreaSerif);
  const centreFontReady = Boolean(centreFont && fontReady[centreFont.id] === "ready");
  const colours = cover?.allowsColour && cover.colours?.length
    ? cover.colours.map((item, index) => ({ ...item, id: item.id || `${cover.id}-${index}` }))
    : product.colours ?? [];
  const colour = colours.find((item) => item.id === colourId) || colours[0];
  const binding = bindings.find((item) => item.id === bindingId) ?? bindings[0];
  const page = pages.find((item) => (item.id ?? item.value) === pageId);
  const font = availableFonts.find((item) => item.id === fontId) ?? BUILTIN_FONTS[0];
  const fontValid = fontsLoaded && availableFonts.some(item => item.id === fontId) && fontReady[fontId] === "ready";
  const foil = foils.find((item) => item.id === foilId) ?? foils[0];
  const spot = PLACES.find((item) => item.id === place) ?? PLACES[0];
  const showColour = Boolean(selection.coverMode === "solid" || selection.coverMode === "collection" && cover?.allowsColour && colours.length && !ownFile);
  const foilOn = hasPersonalisation && (premiumLettering ? letteringMethod === "gold-foil" : METALLIC_FOILS.has(foilId));
  const debossOn = hasPersonalisation && premiumLettering && letteringMethod === "debossing";
  const isGift = product.type === "gift-set";
  const previewSrc = selection.coverMode === "solid" ? product.images?.[0]?.url || "" : (!ownFile && cover?.image) || product.images?.[0]?.url || "";

  const bindingBasePrice = (editing ? product.prices?.[selection.cover] : selection.price) ?? (binding
    ? (binding.cover === "softcover" ? product.prices?.softcover : product.prices?.hardcover) ?? base
    : base);
  const bindingSurcharge = premiumProduct ? 0 : Number(binding?.bindingSurcharge) || 0;
  const bindingPrice = bindingBasePrice + bindingSurcharge;
  const foilPrice = product.addons?.find((item) => item.slug === "custom-foiling")?.price ?? FOIL_PRICE;
  const personalisationPrice = hasPersonalisation && allowPersonalisation
    ? premiumLettering ? foilPrice : textPersonalisationPrice(product, [personalName.trim(), personalInitials.trim()].filter(Boolean).join(" "))
    : 0;
  const paperPrice = paperUpgradePrice(selection.paper, product.addons);
  const addonTotal = addons.filter((item) => picked.includes(item.id) && !(foilOn && item.slug === "custom-foiling")).reduce((sum, item) => sum + (item.price || 0), 0);
  const previewAddons = addons
    .filter((item) => picked.includes(item.id))
    .flatMap((item) => {
      if (item.slug === "book-band" || item.id === "book-band") return ["band"];
      if (item.slug === "book-ribbon" || item.id === "book-ribbon") return ["ribbon"];
      return [item.slug || item.id];
    });
  const selectedFlexibleChoices = optionGroups.flatMap((group) => (Array.isArray(optionSelections[group.key]) ? optionSelections[group.key] : []).map((key) => ({ group, option: group.options.find((option) => option.key === key) })).filter((row) => row.option));
  const selectedStockVariant = selectedFlexibleChoices.find(({ option }) => option.tracksStock) || null;
  const variantCoverImage = selectedStockVariant?.option.image || "";
  const variantCoverColour = selectedStockVariant?.option.hex || "";
  const flexiblePrice = selectedFlexibleChoices.reduce((sum, row) => sum + (Number(row.option.priceAdd) || 0), 0);
  const total = bindingPrice + (ownFileUrl ? product.ownDesignPrice || 0 : cover?.price || 0) + (page?.priceAdd || page?.price || 0) + paperPrice + personalisationPrice + (!premiumLettering && foilOn ? foilPrice : 0) + addonTotal + flexiblePrice;
  const bandSelected = picked.some((id) => addons.find((item) => item.id === id)?.slug === "book-band");
  const ribbonSelected = picked.some((id) => addons.find((item) => item.id === id)?.slug === "book-ribbon");
  useEffect(() => {
    const target = pendingColourScroll.current;
    if (!target || (target === "band" && !bandSelected) || (target === "ribbon" && !ribbonSelected)) return;
    pendingColourScroll.current = "";
    const frame = requestAnimationFrame(() => {
      (target === "band" ? bandColoursRef : ribbonColoursRef).current?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [picked, bandSelected, ribbonSelected]);
  const hasCoverChoices = !colourOnly && new Set(bindings.map((item) => item.cover)).size > 0;
  const hasBindingChoices = !colourOnly && bindings.some((item) => item.cover === selection.cover);
  const hasPageChoices = !colourOnly && pages.length > 0;
  const optionsComplete = (!product.clientCatalogue || Boolean(
    (!hasCoverChoices || optionTouched.cover) && (!hasBindingChoices || optionTouched.binding) &&
    (!product.paperOptions?.length || optionTouched.paper) &&
    (!product.finishOptions?.length || optionTouched.finish) &&
    (!showColour || optionTouched.colour)
  )) && optionGroups.every((group) => !group.required || (optionSelections[group.key] || []).length > 0);


  const write = (patch, mode) => {
    const url = new URL(window.location.href);
    Object.entries(patch).forEach(([key, value]) => {
      if (value == null || value === "") url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    });
    const next = `${url.pathname}${url.search}`;
    if (mode === "replace") window.history.replaceState(null, "", next);
    else window.history.pushState(null, "", next);
  };

  const applyParams = (params) => {
    const coverValue = params.get("cover");
    const colourValue = params.get("colour");
    const bindingValue = params.get("binding");
    const pageValue = params.get("pages");
    const urlBinding = bindings.find((item) => item.id === bindingValue);
    // Deep links can still carry cover, colour and binding; hand them to the product page
    onSelect?.({
      coverId: coverValue && covers.some((item) => item.id === coverValue) ? coverValue : undefined,
      colourId: colourValue && colours.some((item) => item.id === colourValue) ? colourValue : undefined,
      cover: urlBinding?.cover,
      binding: urlBinding?.binding ?? urlBinding?.id,
    });
    if (pageValue) setPageId(pageValue);
    setName(params.get("name") || "");
    setInitials(params.get("initials") || "");
    if (params.get("place")) setPlace(params.get("place"));
    if (params.get("font")) setFontId(params.get("font"));
    if (params.get("foil")) setFoilId(params.get("foil"));
    if (params.get("method")) setLetteringMethod(params.get("method"));
    const variant = params.get("variant");
    if (variant && optionGroups[0]?.options.some((option) => option.key === variant)) setOptionSelections(current => ({ ...current, [optionGroups[0].key]: [variant] }));
    setPicked((params.get("addons") ?? "").split(",").filter(Boolean));
    setCardNote(params.get("note") ?? "");
  };

  useEffect(() => {
    if (editing) return undefined;
    const sync = () => {
      const params = readParams();
      const isOpen = params.get("customise") === "1";
      if (isOpen) closing.current = false;
      setOpen(isOpen);
      if (isOpen) applyParams(params);
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("customise:open", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("customise:open", sync);
    };
    // The catalogue for this product does not change while the panel is mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    const previousRoot = document.documentElement.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const focusFrame = requestAnimationFrame(() => panelRef.current?.querySelector("button")?.focus({ preventScroll: true }));
    const onKey = (event) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab") {
        const controls = Array.from(panelRef.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), select, textarea, a[href], [tabindex="0"]') || [])
          .filter((node) => node.getClientRects().length > 0);
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && (document.activeElement === first || !panelRef.current?.contains(document.activeElement))) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !panelRef.current?.contains(document.activeElement))) {
          event.preventDefault(); first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.documentElement.style.overflow = previousRoot;
      cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKey);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (editing || !open || closing.current) return;
    write(
      {
        customise: "1",
        cover: cover?.id ?? "",
        colour: showColour ? colourId : "",
        binding: binding?.id ?? "",
        pages: pageId,
        name,
        initials,
        place,
        font: fontId,
        foil: foilId,
        method: letteringMethod,
        addons: picked.join(","),
        note: cardNote,
      },
      "replace",
    );
  }, [editing, open, cover?.id, colourId, showColour, binding?.id, pageId, name, initials, place, fontId, foilId, letteringMethod, picked, cardNote, ownFile, ownFileUrl]);

  const close = () => {
    if (editing) {
      onCancel?.();
      return;
    }
    closing.current = true;
    setShowOptionErrors(false);
    setOpen(false);
    const url = new URL(window.location.href);
    ["customise", "cover", "colour", "binding", "pages", "name", "initials", "place", "font", "foil", "method", "addons", "note", "file"].forEach((key) => url.searchParams.delete(key));
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };
  useEffect(() => {
    closeRef.current = close;
  });

  const mark = (value) => (value || "").trim();

  const add = () => {
    if (uploadingFile || (selection.coverMode === "upload" && !ownFileUrl) || (ownFile && !ownFileUrl) || !optionsComplete || (foilOn && !(personalName.trim() || personalInitials.trim())) || (bandSelected && !bandColour) || (ribbonSelected && !ribbonColour) || (personalName.trim() && !fontValid) || (!isTriumphCard && personalInitials.trim() && !fontValid) || (centreLetter && !centreFontReady)) return;
    const chosenAddons = addons.filter((item) => picked.includes(item.id));
    const summary = [
      ownFile ? `Own design: ${ownFile}` : selection.coverMode === "solid" ? "Solid colour" : cover?.name,
      showColour ? selection.coverMode === "solid" ? solidChoice?.label || selection.solidColourLabel || selection.solidColour : colour?.name : null,
      binding?.name,
      selection.binding === "spiral" ? `${selection.spiralColour || "black"} spiral` : null,
      page?.name ?? page?.label,
      selection.paper, selection.finish,
      ...selectedFlexibleChoices.map(({ group, option }) => `${group.name}: ${option.name}`),
      personalName.trim() ? `Name ${mark(personalName)}` : null,
      premiumLettering && debossOn ? `Debossing${isTriumphCard ? ", Centre, South Korea Serif" : `, ${spot.name}, ${font.name}`}` : null,
      premiumLettering && foilOn ? `Gold foil${isTriumphCard ? ", Centre, South Korea Serif" : `, ${spot.name}, ${font.name}`}` : null,
      personalInitials.trim() ? isTriumphCard ? `Centre character ${centreLetter} (South Korea Serif)` : `Initials ${personalInitials.trim()}` : null,
      chosenAddons.length ? chosenAddons.map((item) => item.name).join(", ") : null,
      bandSelected ? `Book band: ${selectedBandColour?.label || ""}` : null,
      ribbonSelected ? `Book ribbon: ${selectedRibbonColour?.label || ""}` : null,
    ]
      .filter(Boolean)
      .join(", ");
    const key = [
      product.slug,
      selection.coverMode === "solid" ? SOLID_COVER_ID : cover?.id,
      ownFileUrl || ownFile,
      showColour ? selection.coverMode === "solid" ? solidChoice?.value || selection.solidColour : colourId : "",
      binding?.id,
      selection.binding === "spiral" ? selection.spiralColour || "black" : "",
      pageId,
      selection.paper, selection.finish,
      ...optionGroups.map((group) => `${group.key}:${(optionSelections[group.key] || []).slice().sort().join("+")}`),
      personalName.trim(),
      personalInitials.trim(),
      place,
      fontId,
      foilId,
      letteringMethod,
      picked.slice().sort().join("+"),
      bandColour, ribbonColour,
      cardNote,
    ].join("|");
    const nextItem = {
      ...editItem,
      key,
      title: product.name,
      opts: summary,
      price: total,
      unitPrice: total,
      qty,
      img: previewSrc,
      // Preserve the product's per-cover base price. The binding surcharge is
      // derived separately and the checkout server recalculates both values.
      checkoutProduct: product,
      config: {
        ...saved,
        sku: product.sku,
        layout: colourOnly ? "" : selection.layout || saved.layout,
        layoutLabel: colourOnly ? "" : selection.layoutLabel || saved.layoutLabel,
        coverId: colourOnly ? "" : selection.coverMode === "solid" ? SOLID_COVER_ID : coverId,
        coverType: colourOnly ? "" : selection.cover || binding?.cover,
        optionsConfirmed: optionsComplete,
        bindingId,
        pageId,
        cover: colourOnly ? "" : selection.coverMode === "solid" ? SOLID_COVER_ID : ownFile || cover?.name,
        colour: colourOnly ? "" : showColour ? selection.coverMode === "solid" ? solidChoice?.label || selection.solidColourLabel || selection.solidColour : colour?.name : "",
        solidColour: colourOnly ? "" : selection.coverMode === "solid" ? solidChoice?.value || selection.solidColour : "",
        solidColourLabel: colourOnly ? "" : selection.coverMode === "solid" ? solidChoice?.label || selection.solidColourLabel || selection.solidColour : "",
        solidColourHex: colourOnly ? "" : selection.coverMode === "solid" ? solidChoice?.hex || selection.solidHex : "",
        binding: colourOnly ? "" : binding?.name,
        bindingLabel: colourOnly ? "" : binding?.bindingLabel || BINDING_DETAILS[binding?.binding]?.label || binding?.name,
        spiralColour: colourOnly ? "" : selection.binding === "spiral" ? selection.spiralColour || "black" : "",
        spiralColourLabel: colourOnly ? "" : selection.binding === "spiral" ? product.spiralColourOptions?.find((item) => item.value === selection.spiralColour)?.label || selection.spiralColour || "black" : "",
        pages: colourOnly ? "" : page?.name ?? page?.label ?? "",
        paper: colourOnly ? "" : selection.paper || saved.paper || "", finish: colourOnly ? "" : selection.finish || saved.finish || "",
        name: personalName,
        initials: personalInitials.trim(),
        place: isTriumphCard ? "Centre" : spot.name,
        font: isTriumphCard ? centreFont?.name || "South Korea Serif" : font.name,
        fontId: isTriumphCard ? centreFont?.id || "" : font.id,
        fontUrl: isTriumphCard ? centreFont?.fileUrl || "" : font.fileUrl || "",
        foil: personalName.trim() || personalInitials.trim() ? premiumLettering ? letteringMethod === "gold-foil" ? "Gold" : "Debossing" : foil.name : "None",
        foilId: personalName.trim() || personalInitials.trim() ? premiumLettering ? letteringMethod : foil.id : "",
        foilHex: personalName.trim() || personalInitials.trim() ? premiumLettering && letteringMethod === "debossing" ? "" : foil.hex : "",
        letteringMethod: personalName.trim() || personalInitials.trim() ? letteringMethod : "",
        addons: colourOnly ? [] : chosenAddons.map((item) => item.name),
        bandColour: bandSelected ? bandColour : "",
        bandColourLabel: bandSelected ? selectedBandColour?.label || "" : "",
        ribbonColour: ribbonSelected ? ribbonColour : "",
        ribbonColourLabel: ribbonSelected ? selectedRibbonColour?.label || "" : "",
        note: cardNote,
        optionSelections,
        file: colourOnly ? "" : ownFile,
        ownDesignUrl: colourOnly ? "" : ownFileUrl,
        total,
      },
    };
    if (editing) {
      onSave?.(nextItem);
      return;
    }
    if (checkoutOnComplete && onCheckout) {
      close();
      onCheckout(nextItem);
      return;
    }
    addToBag(nextItem);
    close();
    openBag();
  };

  const personalisationText = [personalName.trim() && `Name ${mark(personalName)}`, personalInitials.trim() && (isTriumphCard ? `Centre character ${centreLetter} (South Korea Serif)` : `Initials ${personalInitials.trim()}`), (personalName.trim() || personalInitials.trim()) && `${isTriumphCard ? "Centre, South Korea Serif" : `${spot.name}, ${font.name}`}, ${premiumLettering ? (debossOn ? "Debossing" : "Gold Foil") : `${foil.name}${foilOn ? " foil" : " lettering"}`}`].filter(Boolean).join(", ");
  const addonsText = `${addons.filter((item) => picked.includes(item.id)).map((item) => item.name).join(", ") || "None"}${bandSelected ? ` · Book band: ${selectedBandColour?.label || ""}` : ""}${ribbonSelected ? ` · Book ribbon: ${selectedRibbonColour?.label || ""}` : ""}${cardNote ? `. Card message: ${cardNote}` : ""}`;
  const extras = personalisationPrice + (!premiumLettering && foilOn ? foilPrice : 0) + addonTotal;

  // Share the choices with the product page so its WhatsApp link carries them too
  useEffect(() => {
    if (editing) return;
    window.dispatchEvent(
      new CustomEvent("customise:change", {
        detail: { personalisation: personalisationText, addons: addonsText === "None" ? "" : addonsText, extras },
      }),
    );
  }, [editing, personalisationText, addonsText, extras]);

  const mounted = useSyncExternalStore(subscribeToClient, clientSnapshot, serverSnapshot);
  const choice = (on) => `inline-flex min-h-11 items-center justify-center rounded-md border px-3 font-montreal text-[14px] font-normal text-neutral-900 transition-colors duration-200 ${on ? "border-neutral-800 bg-[#eae5df] ring-1 ring-neutral-800" : "border-neutral-200 bg-white hover:bg-[#f4f2ef]"}`;
  const optionBlock = (missing) => `rounded-sm bg-neutral-50 px-3 py-4 ring-inset sm:p-4 ${showOptionErrors && missing ? "ring-1 ring-[#bd716b]" : ""}`;
  const optionCard = (on) => `flex min-h-32 flex-col items-start rounded-md border px-3 py-3 text-left font-montreal transition-colors duration-200 ${on ? "border-neutral-800 bg-[#eae5df] ring-1 ring-neutral-800" : "border-neutral-200 bg-white hover:bg-[#f4f2f0]"}`;
  const optionSwatchCard = (on) => `flex min-h-[76px] w-full min-w-0 flex-nowrap items-center gap-2 overflow-hidden rounded-md border px-3 py-3 text-left font-montreal transition-colors duration-200 ${on ? "border-neutral-800 bg-[#eae5df] ring-1 ring-neutral-800" : "border-neutral-200 bg-white hover:bg-[#f4f2ef]"}`;
  const letteringButtons = (items) => items.map((item) => (
    <button key={item.id} type="button" aria-label={`${item.name}${METALLIC_FOILS.has(item.id) ? `, adds ${rs(foilPrice)} when text is entered` : ""}`} title={item.name} aria-pressed={foilId === item.id} onClick={() => selectPersonalisationOption(() => { if (hasPersonalisation && !foilOn && METALLIC_FOILS.has(item.id)) setFoilNotice(Date.now()); setFoilId(item.id); })} className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-sm px-3 text-[14px] transition-colors ${foilId === item.id ? "bg-[#eae5df]" : "bg-neutral-50 hover:bg-[#f1eeea]"}`}>
      <span aria-hidden="true" className="size-6 rounded-full border border-black/10" style={{ background: `linear-gradient(135deg, ${item.stops[0]}, ${item.stops[1]})` }} /><span>{item.name}</span>{METALLIC_FOILS.has(item.id) && <span className="font-montreal text-[12px] text-[#0e7f77]">{hasPersonalisation ? `+ ${rs(foilPrice)}` : `${rs(foilPrice)} with text`}</span>}
    </button>
  ));
  const steps = customisationSteps({
    editing,
    clientCatalogue: product.clientCatalogue,
    coverMode: selection.coverMode,
    colourOnly,
    isGift,
    hasPages: !colourOnly && pages.length > 0,
    hasOptionGroups: optionGroups.length > 0,
    addonCount: colourOnly && !premiumProduct ? 0 : addons.length,
  });
  const currentStep = steps[Math.min(step, steps.length - 1)] || steps[0];
  const lastStep = step >= steps.length - 1;
  const goToStep = (nextStep) => {
    setStepDirection(nextStep < step ? "backward" : "forward");
    setStep(nextStep);
  };
  const selectPersonalisationOption = (select) => {
    select();
    const textStep = textStepForLetteringChoice(steps, hasPersonalisation);
    if (textStep >= 0 && step > textStep) {
      setShowTextRequiredNotice(true);
      goToStep(textStep);
    }
  };

  if (!mounted) return null;
  return createPortal(
    <div className={`fixed inset-0 z-[80] font-montreal ${open ? "" : "pointer-events-none"}`} aria-hidden={!open} inert={!open}>
      <button type="button" aria-label="Close customisation" onClick={close} className={`absolute inset-0 bg-[#1c1916]/20 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Edit customisation" : "Customise"}
        className={`absolute inset-0 flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-white transition-transform duration-500 ease-smooth md:flex-row ${
          open ? "translate-y-0" : "max-md:translate-y-full md:translate-x-full"
        }`}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => setPreviewLarge((value) => !value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setPreviewLarge((value) => !value);
            }
          }}
          className={`relative min-w-0 shrink-0 cursor-pointer overflow-hidden bg-[#eeedeb] transition-[width,height] duration-500 ease-smooth ${previewLarge ? "h-[78dvh] md:h-full md:w-full" : "h-[26dvh] md:h-full md:w-1/2"}`}
        >
          <p className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 text-[11px] font-normal text-[#111]">
            {previewLarge ? "Click to shrink" : "Click to expand"}
          </p>
          {ownFile && ownPreview.message && <p role="status" className="px-6 text-center text-[13px] text-mid">{ownPreview.message}</p>}
          <CustomPreview
            colour={selection.coverMode === "solid" ? solidChoice?.hex || selection.solidHex : !variantCoverImage && variantCoverColour ? variantCoverColour : showColour && !(cover?.image || product.preview?.coverImage) ? colour?.hex : ""}
            foilHex={premiumLettering && letteringMethod === "gold-foil" ? "#B08A3E" : foil.hex}
            designImage={ownFile ? ownPreview.image : selection.coverMode === "solid" ? "" : variantCoverImage || (isTriumphCard ? cover?.letterPreview : cover?.image || product.preview?.coverImage || "")}
            preview={{ ...product.preview, ...(selection.coverMode === "solid" || ownFile ? { coverImage: "" } : {}), insideImage: page?.image || product.preview?.insideImage || "" }}
            cropPhotoEdge={premiumProduct}
            name={fontValid && !isTriumphCard ? [personalName.trim(), personalInitials.trim()].filter(Boolean).join(" ") : ""}
            monogram={centreFontReady ? centreLetter : ""}
            monogramFontFamily={centreFont?.css}
            foil={foil.id}
            letteringMethod={premiumLettering && hasPersonalisation ? letteringMethod : ""}
            bandColour={selectedBandColour?.hex}
            ribbonColour={selectedRibbonColour?.hex}
            fontFamily={font.css}
            place={spot.id}
            pageStyle={page?.value || page?.id || product.preview?.pageStyle || "ruled"}
            addons={previewAddons}
            showInside={pages.length > 0 || Boolean(product.innerPages?.length)}
            view={view}
            onView={setView}
            binding={[binding?.binding, binding?.id, binding?.name].filter(Boolean).join(" ")}
            spiralColour={selection.spiralColour || "black"}
            spiralColourHex={product.spiralColourOptions?.find((item) => item.value === selection.spiralColour)?.hex}
          />
        </div>
        <div className={`relative z-10 min-h-0 min-w-0 flex-1 flex-col bg-white md:w-1/2 ${previewLarge ? "hidden" : "flex"}`}>
        <header className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-6 py-4 lg:px-10">
          <p className="font-montreal text-[16px] font-medium text-neutral-900">{editing ? "Edit your piece" : "Make it yours"}</p>
          <button type="button" onClick={close} className="min-h-10 px-2 text-[14px] text-neutral-700 transition-colors hover:bg-neutral-50">
            Close ×
          </button>
        </header>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-white px-4 py-5 sm:px-6 lg:px-10 lg:py-7">
          <div className="hidden">
            <div className={`relative shrink-0 overflow-hidden bg-[#f3f1ec] h-[134px] w-[96px] md:h-[168px] md:w-[120px] ${spot.align} flex`}>
              {previewSrc ? (
                <Image src={previewSrc} alt="" fill sizes="120px" className="object-cover" />
              ) : null}
              {name.trim() && (
                <span className="relative z-[1] px-1 text-center text-[12px] font-normal" style={{ color: foil.hex, fontFamily: font.css }}>
                  {mark(name)}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-normal text-[#111]">{product.name}</p>
              <p className="mt-1 text-[14px] font-normal text-brand-teal-dark">{rs(total)}</p>
              {personalisationPrice > 0 && <p className="mt-1 text-[12px] text-mid">Name personalisation {rs(personalisationPrice)}{foilOn ? ` + foiling ${rs(foilPrice)}` : ""}</p>}
              <p className="mt-2 text-[11px] leading-[1.35] font-normal text-[#5c5951]">
                The live preview might not be accurate.{" "}
                <a href={`https://wa.me/${site.contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="underline">
                  WhatsApp us
                </a>{" "}
                if you need any assistance.
              </p>
            </div>
          </div>

          <p className="border-b border-neutral-200 pb-5 text-[13px] leading-relaxed text-neutral-500">
            <span className="mb-1 block text-[18px] font-normal text-neutral-900">{product.name}</span>
            {[ownFile ? `Own design: ${ownFile}` : selection.coverMode === "solid" ? "Solid colour" : cover?.name, showColour ? selection.coverMode === "solid" ? solidChoice?.label || selection.solidColourLabel || selection.solidColour : colour?.name : null, isGift ? null : binding?.name].filter(Boolean).join(", ")}
          </p>

          <nav aria-label="Customisation steps" className="my-5 flex gap-1.5">{steps.map((item, index) => <button key={`${item.id}-${index}`} type="button" aria-label={`Step ${index + 1}: ${item.label}`} aria-current={index === step ? "step" : undefined} disabled={!optionsComplete && index > 0} onClick={() => { goToStep(index); if (item.id === "pages") setView("inside"); }} className={`h-1.5 flex-1 transition-colors disabled:cursor-not-allowed ${index <= step ? "bg-neutral-800" : "bg-neutral-200 hover:bg-neutral-400"}`} />)}</nav>
          <div key={`${currentStep?.id}-${currentStep?.page ?? ""}`} style={{ animation: `customisation-step-${stepDirection} 420ms cubic-bezier(.2,.7,.2,1) both` }}>
          <div className="mb-5 flex items-baseline justify-between gap-3"><h2 className="text-[20px] font-normal text-neutral-900">{currentStep?.label}</h2><span className="text-[12px] text-neutral-500">{step + 1} / {steps.length}</span></div>

          <input ref={uploadInputRef} id={uploadInputId} aria-label="Upload your cover design PDF or PNG" type="file" accept="application/pdf,image/png,.pdf,.png" disabled={uploadingFile} className="sr-only" tabIndex={-1} onChange={uploadOwnFile} />
          {currentStep?.id === "options" && (
            <div ref={optionsRef} className="flex flex-col gap-1 pb-5 font-montreal">
              <p className="mb-3 text-[14px] leading-relaxed text-mid">Choose each option before continuing. Your selections will be saved with your order.</p>
              {colourOnly && !optionGroups.length && <p className="rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">No colour choices have been added to this product yet. Please contact us before ordering.</p>}
              {!editing && product.clientCatalogue && selection.coverMode !== "collection" && product.allowOwnDesign !== false && <fieldset className={optionBlock(false)}><legend className="mb-3 text-[14px] font-medium">Your cover</legend><div className="grid grid-cols-2 gap-1"><button type="button" aria-pressed={selection.coverMode === "solid"} onClick={() => { onSelect?.({ coverMode: "solid" }); setStep(0); }} className={choice(selection.coverMode === "solid")}>Solid colour</button><button type="button" disabled={uploadingFile} aria-pressed={selection.coverMode === "upload"} onClick={() => { onSelect?.({ coverMode: "upload" }); setStep(0); uploadInputRef.current?.click(); }} className={choice(selection.coverMode === "upload")}>{uploadingFile ? "Uploading your design…" : "Upload PDF or PNG"}</button></div></fieldset>}
              {optionGroups.map((group) => {
                const selected = optionSelections[group.key] || [];
                const toggle = (key) => setOptionSelections((current) => {
                  const before = current[group.key] || [];
                  const next = group.selectionMode === "multiple" ? before.includes(key) ? before.filter((value) => value !== key) : [...before, key] : before.includes(key) ? [] : [key];
                  return { ...current, [group.key]: next };
                });
                return <fieldset key={group.key} data-option-missing={group.required && selected.length === 0} className={optionBlock(group.required && selected.length === 0)}>
                  <legend className="mb-3 text-[14px] font-medium">{group.name}{group.required ? " · Required" : " · Optional"}</legend>
                  {group.displayType === "dropdown" ? <select multiple={group.selectionMode === "multiple"} aria-label={group.name} className="min-h-11 w-full rounded-sm bg-white px-3" value={selected} onChange={(event) => setOptionSelections((current) => ({ ...current, [group.key]: [...event.target.selectedOptions].map((option) => option.value).filter(Boolean) }))}><option value="">{group.required ? "Choose one" : "No selection"}</option>{group.options.map((option) => <option key={option.key} value={option.key} disabled={option.tracksStock && option.stockQuantity < 1}>{option.name}{option.tracksStock && option.stockQuantity < 1 ? " — Sold out" : option.priceAdd ? ` (+ LKR ${Number(option.priceAdd).toLocaleString("en-LK")})` : ""}</option>)}</select> : <div className="flex flex-col gap-3">
                    {group.options.map((option) => <button key={option.key} type="button" disabled={option.tracksStock && option.stockQuantity < 1} aria-pressed={selected.includes(option.key)} onClick={() => toggle(option.key)} className={`${group.displayType === "cards" ? optionCard(selected.includes(option.key)) : group.displayType === "swatches" ? optionSwatchCard(selected.includes(option.key)) : choice(selected.includes(option.key))} w-full disabled:cursor-not-allowed disabled:opacity-40`}>
                      {option.image && <Image src={option.image} alt="" width={64} height={64} unoptimized className={`${group.displayType === "swatches" ? "m-0 shrink-0" : "mb-1"} size-12 object-contain`} />}
                      {group.displayType === "swatches" && option.hex && <span aria-hidden="true" className="size-5 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: option.hex }} />}
                      <span className={`${group.displayType === "swatches" ? "min-w-0 flex-1 break-words leading-snug" : ""}`}>{option.name}{option.priceAdd > 0 && <span className="ml-1 text-[12px] text-mid">+ {rs(option.priceAdd)}</span>}
                        {option.tracksStock && option.stockQuantity <= 3 && option.stockQuantity > 0 && <span className="mt-1 block text-[12px] leading-snug text-amber-800">Only {option.stockQuantity} left</span>}
                        {option.tracksStock && option.stockQuantity > 3 && option.stockQuantity < 7 && <span className="mt-1 block text-[12px] leading-snug text-amber-800">Low stock</span>}
                        {option.tracksStock && option.stockQuantity < 1 && <span className="mt-1 block text-[12px] leading-snug text-red-700">Sold out</span>}
                      </span>
                      {group.displayType === "cards" && option.description && <span className="mt-1 text-left text-[12px] text-mid">{option.description}</span>}
                    </button>)}
                  </div>}
                  {group.displayType !== "cards" && selected.map((key) => group.options.find((option) => option.key === key)?.description).filter(Boolean).map((description) => <p key={description} className="mt-2 text-[12px] text-mid">{description}</p>)}
                </fieldset>;
              })}
              {hasCoverChoices && <fieldset data-option-missing={!optionTouched.cover} className={optionBlock(!optionTouched.cover)}>
                <legend className="sr-only">Cover type</legend>
                <p className="mb-3 text-[14px] font-medium">Cover type <span className="font-normal text-mid">· {optionTouched.cover ? (selection.cover === "hardcover" ? "Hardcover" : "Softcover") : "Choose one"}</span></p>
                <div className={`grid gap-1 ${new Set(bindings.map((item) => item.cover)).size === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                  {[...new Set(bindings.map((item) => item.cover))].map((value) => <button key={value} type="button" aria-pressed={optionTouched.cover && selection.cover === value} onClick={() => {
                    const first = bindings.find((item) => item.cover === value);
                    onSelect?.({ cover: value, binding: first?.binding || first?.id });
                    setOptionTouched((current) => ({ ...current, cover: true, binding: false }));
                  }} className={optionCard(optionTouched.cover && selection.cover === value)}>
                    <span className="text-[15px] font-medium">{value === "hardcover" ? "Hardcover" : "Softcover"}</span>
                    <span className="mt-1 text-[13px] leading-snug text-mid">{value === "hardcover" ? "A firm board that holds its shape on a desk." : "A lighter cover, easier to carry in a bag."}</span>
                    <span className="mt-auto pt-4 text-[13px] text-neutral-900">{rs(product.prices?.[value] ?? base)}</span>
                  </button>)}
                </div>
              </fieldset>}
              {hasBindingChoices && <fieldset data-option-missing={!optionTouched.binding} className={optionBlock(!optionTouched.binding)}>
                <legend className="sr-only">Binding</legend>
                <p className="mb-3 text-[14px] font-medium">Binding <span className="font-normal text-mid">· {optionTouched.binding ? BINDING_DETAILS[selection.binding]?.label || "Selected" : "Choose one"}</span></p>
                <div className={`grid gap-1 ${bindings.filter((item) => item.cover === selection.cover).length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                  {bindings.filter((item) => item.cover === selection.cover).map((item) => {
                    const detail = BINDING_DETAILS[item.binding] || { label: item.bindingLabel || item.name, description: item.note };
                    return <button key={item.id} type="button" aria-pressed={optionTouched.binding && bindingId === item.id} onClick={() => {
                      onSelect?.({ binding: item.binding || item.id });
                      setOptionTouched((current) => ({ ...current, binding: true }));
                    }} className={optionCard(optionTouched.binding && bindingId === item.id)}>
                      {detail.image && <span className="relative mb-2 block size-12"><Image src={detail.image} alt="" fill sizes="48px" className="object-contain" /></span>}
                      <span className="text-[15px] font-medium">{detail.label}</span>
                      <span className="mt-1 text-[13px] leading-snug text-mid">{detail.description}</span>
                      {Number(item.bindingSurcharge) > 0 && <span className="mt-1 text-[12px] font-medium text-[#51483f]">+ {rs(Number(item.bindingSurcharge))}</span>}
                    </button>;
                  })}
                </div>
              </fieldset>}
              {selection.binding === "spiral" && product.spiralColours?.length > 0 && <fieldset className={optionBlock(false)}><legend className="mb-3 text-[14px] font-medium">Spiral colour</legend><div className={`grid gap-1 ${product.spiralColours.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                {product.spiralColourOptions?.length ? product.spiralColourOptions.map((option) => <button key={option.value} type="button" aria-pressed={selection.spiralColour === option.value} onClick={() => onSelect?.({ spiralColour: option.value })} className={choice(selection.spiralColour === option.value)}><span className="mr-2 inline-block size-3 rounded-full border" style={{ backgroundColor: option.hex }} />{option.label}</button>) : product.spiralColours.map((value) => <button key={value} type="button" aria-pressed={selection.spiralColour === value} onClick={() => onSelect?.({ spiralColour: value })} className={choice(selection.spiralColour === value)}>{value}</button>)}
              </div></fieldset>}
              {product.paperOptions?.length > 0 && <fieldset data-option-missing={!optionTouched.paper} className={optionBlock(!optionTouched.paper)}><legend className="mb-3 text-[14px] font-medium">Paper</legend><div className="flex flex-col gap-1">
                {product.paperOptions.map((value) => <button key={value} type="button" aria-pressed={optionTouched.paper && selection.paper === value} onClick={() => {
                  onSelect?.({ paper: value });
                  setOptionTouched((current) => ({ ...current, paper: true }));
                }} className={`${choice(optionTouched.paper && selection.paper === value)} w-full justify-start text-left`}>{value}{paperUpgradePrice(value, product.addons) > 0 && <span className="ml-2 text-[12px] text-mid">+ {rs(paperUpgradePrice(value, product.addons))}</span>}</button>)}
              </div></fieldset>}
              {product.finishOptions?.length > 0 && <fieldset data-option-missing={!optionTouched.finish} className={optionBlock(!optionTouched.finish)}><legend className="mb-3 text-[14px] font-medium">Cover finish</legend><div className={`grid gap-1 ${product.finishOptions.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                {product.finishOptions.map((value) => <button key={value} type="button" aria-pressed={optionTouched.finish && selection.finish === value} onClick={() => {
                  onSelect?.({ finish: value });
                  setOptionTouched((current) => ({ ...current, finish: true }));
                }} className={choice(optionTouched.finish && selection.finish === value)}>{value}</button>)}
              </div></fieldset>}
              {showColour && <fieldset data-option-missing={!optionTouched.colour} className={optionBlock(!optionTouched.colour)}><legend className="mb-3 text-[14px] font-medium">Cover colour</legend>
                {selection.coverMode === "solid" ? <SolidCoverPicker value={solidChoice?.value || selection.solidColour} colours={solidColours} selectionVisible={optionTouched.colour} compact onChange={(value) => {
                  const row = solidColours.find((item) => item.value === value);
                  onSelect?.({ solidColour: value, solidColourLabel: row?.label || "", solidHex: row?.hex || "" });
                  setOptionTouched((current) => ({ ...current, colour: true }));
                }} /> : <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                  {colours.map((item) => <button key={item.id} type="button" aria-pressed={optionTouched.colour && colourId === item.id} onClick={() => {
                    onSelect?.({ colourId: item.id });
                    setOptionTouched((current) => ({ ...current, colour: true }));
                  }} className={choice(optionTouched.colour && colourId === item.id)}><span aria-hidden="true" className="mr-2 size-3 rounded-full border border-black/10" style={{ backgroundColor: item.hex }} />{item.name}</button>)}
                </div>}
              </fieldset>}
              {showOptionErrors && !optionsComplete && <p role="status" className="mt-2 text-[13px] text-[#9d514b]">Please choose an option in each highlighted section.</p>}
            </div>
          )}

          {currentStep?.id === "design" && (
            <div className="text-[15px] font-normal text-[#111]">
              {ownFile ? (
                <p>
                  {ownFile} · uploaded{" "}
                  <button type="button" onClick={() => changeDesign("", "")} className="underline">
                    Remove
                  </button>
                </p>
              ) : (
                <label htmlFor={uploadInputId} className={`block cursor-pointer rounded-sm border border-dashed border-[#ccc7bd] bg-[#faf9f6] p-4 ${uploadingFile ? "pointer-events-none opacity-60" : "hover:border-[#777]"}`}>
                  <span className="block text-[14px] underline underline-offset-4">{uploadingFile ? "Uploading your design…" : "Upload your own PDF or PNG"}</span>
                  <span className="mt-2 block text-[12px] text-[#777]">Print-ready PDF or high-resolution PNG · up to 10 MB{product.ownDesignPrice > 0 ? ` · ${rs(product.ownDesignPrice)} per book` : ""}</span>
                </label>
              )}
              {fileUploadError && <p role="alert" className="mt-2 text-[13px] text-[#a33]">{fileUploadError}</p>}
            </div>
          )}

          {currentStep?.id === "pages" && (
              <div>
                {pageChoiceFromShop && !changingPage && (
                  <div className="rounded-sm bg-neutral-50 p-4">
                    <p className="text-[14px] text-neutral-600">Your selected pages</p>
                    <p className="mt-1 text-[17px] text-neutral-900">{pages.find((item) => (item.id ?? item.value) === pageId)?.name ?? pages.find((item) => (item.id ?? item.value) === pageId)?.label}</p>
                    <button type="button" onClick={() => setChangingPage(true)} className="mt-3 text-[14px] underline underline-offset-4">Change page layout</button>
                  </div>
                )}
                {(!pageChoiceFromShop || changingPage) && <div className="grid grid-cols-2 gap-3">
                  {pages.map((item) => {
                    const id = item.id ?? item.value;
                    const on = pageId === id;
                    const kind = item.value || item.id;
                    const fallbackImage = ["ruled", "dotted", "blank", "mixed"].includes(kind) ? `/images/inner-pages/${kind}.png` : "";
                    return (
                      <button key={id} type="button" aria-pressed={on} onClick={() => { setPageId(id); setView("inside"); }} className={`flex min-w-0 flex-col rounded-sm bg-white p-3 transition-colors ${on ? "border border-neutral-500" : "border border-neutral-200 hover:bg-neutral-50"}`}>
                        <span className="relative block w-full overflow-hidden bg-[#f3f1ec] aspect-[640/420]">
                          {(item.image || fallbackImage) && <Image src={item.image || fallbackImage} alt="" fill sizes="(max-width: 640px) 45vw, 260px" className="object-contain" onError={(event) => { if (fallbackImage && event.currentTarget.src !== new URL(fallbackImage, window.location.origin).href) event.currentTarget.src = fallbackImage; }} />}
                        </span>
                        <span className="mt-3 block w-full text-center text-[14px] font-normal text-neutral-900">{item.name ?? item.label}</span>
                      </button>
                    );
                  })}
                </div>}
              </div>
          )}

          {allowPersonalisation && ["name", "lettering", "finish"].includes(currentStep?.id) && (
            <div className="pb-6">
            <div className="hidden">
            <h2 className="text-[20px] font-medium">Make it yours</h2>
            <p className="mb-5 mt-1 text-[13px] leading-relaxed text-neutral-500">Add a name or initials, then choose how they appear on your cover. Leave the fields empty for a cover without personalisation.</p>
            </div>
            {currentStep.id === "name" && <>
            <section className="bg-white">
            <p className="mb-5 text-[14px] leading-relaxed text-neutral-600">{isTriumphCard ? "Enter the character you want printed at the centre of this cover. Any letter shown in the product image is just an example." : initialsOnly ? "Enter your initials or numbers. Leave them blank if you do not want personalisation." : "A name, a few initials, a personal touch. Leave these blank if you do not want to add personalisation."}</p>
            {showTextRequiredNotice && !hasPersonalisation && <p role="alert" className="mb-4 rounded-sm border-l-2 border-red-500 bg-red-50 px-3 py-2 text-[13px] leading-relaxed text-red-800">Please add a name or initials to use the lettering option you selected. You can also leave these blank and continue without lettering.</p>}
            {false && !isTriumphCard && !ownFile && !["solid", "upload"].includes(selection.coverMode) && <aside aria-label="Text included on your cover" className="mb-6 rounded-md bg-[#f5f3ef] px-4 py-4 text-[14px] leading-7 text-neutral-700 sm:px-5">
              <p className="mb-1 text-[13px] font-medium text-neutral-900">Text included on your cover</p>
              <p>Please note that “2027” and any other text appearing on the cover mockup are for display purposes and will be included by default. These can be removed upon request - please provide instructions under <span className="font-medium text-neutral-900">{"'Order Notes'"}</span></p>
            </aside>}
            {!isTriumphCard && !ownFile && !["solid", "upload"].includes(selection.coverMode) && <aside aria-label="Text included on your cover" className="mb-6 rounded-md bg-[#f5f3ef] px-4 py-4 text-[14px] leading-7 text-neutral-700 sm:px-5">
              <p className="mb-1 text-[13px] font-medium text-neutral-900">Text included on your cover</p>
              <p>Please note that 2027 and any other text appearing on the cover mockup are for display purposes and will be included by default.</p>
            </aside>}
            <div className={`flex items-stretch ${initialsOnly ? "flex-row gap-0" : "flex-col gap-3 sm:flex-row sm:items-center"}`}>
              {!isTriumphCard && !initialsOnly && <input
                ref={nameInputRef}
                aria-label="Name or text to personalise"
                aria-invalid={Boolean(repeatedLetter) || undefined}
                value={typedName}
                placeholder="Name or text, e.g. 2027"
                onChange={(event) => { const value = limitPersonalisationText(event.target.value, nameLimit); updatePersonalisationText("name", value); if (value.trim()) setShowTextRequiredNotice(false); }}
                className={`h-12 min-h-12 w-full min-w-0 rounded-sm border ${repeatedLetter ? "border-[#b44b47] bg-red-50 focus:border-[#b44b47]" : "border-neutral-200 bg-neutral-50 focus:border-neutral-500"} px-4 text-[15px] text-neutral-900 outline-none sm:flex-1`}
              />}
              {initialsOnly && <select aria-label="Personalisation type" value={textEntryMode} onChange={(event) => { const mode = event.target.value; setTextEntryMode(mode); setInitials(typedInitials.replace(mode === "numbers" ? /\D/g : /[^\p{L} .'-]/gu, "")); }} className="h-12 w-32 shrink-0 rounded-sm border border-neutral-200 bg-neutral-50 px-3 text-[15px] text-neutral-900 outline-none focus:border-neutral-500 sm:rounded-r-none">
                <option value="initials">Initials</option>
                <option value="numbers">Numbers</option>
              </select>}
              <input
                ref={initialsInputRef}
                aria-label={isTriumphCard ? "Centre character for cover" : initialsOnly ? `${textEntryMode === "numbers" ? "Numbers" : "Initials"} for cover` : "Initials or extra text"}
                aria-invalid={Boolean(repeatedLetter) || undefined}
                value={typedInitials}
                placeholder={isTriumphCard ? "Character" : initialsOnly ? textEntryMode === "numbers" ? "Numbers" : "Initials" : "Extra text"}
                inputMode={initialsOnly && textEntryMode === "numbers" ? "numeric" : "text"}
                onChange={(event) => { const raw = isTriumphCard ? centreCharacter(event.target.value) : textEntryMode === "numbers" ? event.target.value.replace(/\D/g, "") : limitPersonalisationText(event.target.value.replace(/[^\p{L} .'-]/gu, ""), initialsLimit); const value = limitPersonalisationText(raw, initialsLimit); updatePersonalisationText("initials", value); if (value.trim()) setShowTextRequiredNotice(false); }}
                className={`h-12 w-full rounded-sm border ${repeatedLetter ? "border-[#b44b47] bg-red-50 focus:border-[#b44b47]" : "border-neutral-200 bg-neutral-50 focus:border-neutral-500"} px-3 text-[15px] text-neutral-900 outline-none ${initialsOnly ? "sm:flex-1 sm:rounded-l-none" : isTriumphCard ? "sm:w-40" : "sm:w-24"}`}
              />
              {personalisationPrice > 0 && <span className="shrink-0 self-center whitespace-nowrap text-[12px] font-normal text-[#111]">+ {rs(personalisationPrice)}</span>}
            </div>
            {repeatedLetter && <p role="alert" className="mt-2 text-[12px] leading-relaxed text-[#a33e3a]">Please use each letter only once for now. Remove or replace the repeated “{repeatedLetter}” to continue.</p>}
            <p className="mt-2 text-[12px] leading-relaxed text-neutral-500">{isTriumphCard ? "One character only: a letter, number or symbol, centred in South Korea Serif. Leave blank for no lettering." : initialsOnly ? `Initials only, up to ${textLimit} characters.` : `Use either field or both for names, numbers or symbols, such as “Maya 2027” or “!#”. Up to ${textLimit} characters in total, including spaces.`}</p>
            {initialsOnly && typedInitials && !isInitialsOnly(typedInitials) ? <p className="mt-2 text-[12px] text-[#a14e45]" role="alert">Use initials such as AJ or A.J., or numbers such as 27.</p> : null}
            {!hasPersonalisation ? <p className="mt-2 text-[12px] leading-relaxed text-neutral-500">You can continue without lettering. If you choose a lettering option, we’ll bring you back here to add the text.</p> : textPersonalisationPrice(product, "text") === 0 && <p className="mt-2 text-[12px] leading-relaxed text-neutral-500">{premiumLettering ? "Choose Gold Foil or Debossing for your personalisation." : `Printed lettering is included. Metallic foil adds ${rs(foilPrice)}.`}</p>}
            {isTriumphCard && initials.trim() && !centreFontReady && <p className="mt-2 text-[12px] text-[#a14e45]" role="alert">The South Korea Serif font is unavailable. Please ask us to enable it before ordering this character.</p>}
            </section>
            </>}
            {/* Metallic lettering is charged when its finish is selected. */}
              <div className="grid gap-[6px]">
                {currentStep.id === "lettering" && <>
                <section className="bg-white">
                {!isTriumphCard && <fieldset className="mb-5">
                  <legend className="mb-2 text-[13px] font-medium">Letter case</legend>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-neutral-100 p-1">
                    {[["As typed", "typed"], ["UPPERCASE", "upper"], ["lowercase", "lower"]].map(([label, value]) => (
                      <button key={value} type="button" aria-pressed={letterCase === value} onClick={() => selectPersonalisationOption(() => setLetterCase(value))} className={`min-h-8 rounded-md px-2 font-montreal text-[12px] font-normal text-neutral-900 transition-colors duration-200 focus-visible:bg-white focus-visible:outline-none ${letterCase === value ? "bg-white" : "bg-transparent hover:bg-white/60"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[12px] text-neutral-500">Your name will be printed exactly as shown in the preview.</p>
                </fieldset>}
                {isTriumphCard ? <p className="text-[14px]">Centre letter font: <span className="font-medium">South Korea Serif</span></p> : <><p className="text-[14px] font-medium">Font</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {availableFonts.map((item) => (
                    <button key={item.id} type="button" aria-label={item.name} aria-pressed={fontId === item.id} onClick={() => selectPersonalisationOption(() => setFontId(item.id))} disabled={fontReady[item.id] !== "ready"} className={`flex min-h-[74px] flex-col items-start justify-center gap-1.5 rounded-md border bg-white px-3 py-2 text-left transition-colors disabled:opacity-40 ${fontId === item.id ? "border-neutral-800 ring-1 ring-neutral-800" : "border-neutral-200 hover:bg-neutral-50"}`}>
                      <span aria-hidden="true" className="text-[20px] leading-none" style={{ fontFamily: item.css }}>{fontReady[item.id] === "error" ? "!" : "Aa"}</span><span className="font-montreal text-[12px] text-neutral-900">{item.name}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[12px] leading-relaxed text-neutral-500" aria-live="polite">{fontError || (!fontsLoaded ? "Loading fonts…" : !fonts.length ? "No personalisation fonts are currently available." : !fontValid ? "Choose an available font. If a font failed to load, close and reopen the drawer to retry." : `Your text is previewed in ${font.name}.`)}</p></>}
                </section>
                </>}
                {currentStep.id === "finish" && <>
                <section className="bg-white">
                {colourOnly && <>
                  <p className="text-[13px] font-medium">Font</p>
                  <div className="mt-3 grid gap-2">
                    {availableFonts.map((item) => <button key={item.id} type="button" aria-pressed={fontId === item.id} onClick={() => selectPersonalisationOption(() => setFontId(item.id))} disabled={fontReady[item.id] !== "ready"} className={`flex min-h-14 items-center justify-between rounded-md border px-3 py-2 text-left transition-colors disabled:opacity-40 ${fontId === item.id ? "border-neutral-800 bg-[#eae5df] ring-1 ring-neutral-800" : "border-neutral-200 bg-white hover:bg-neutral-50"}`}><span><span aria-hidden="true" className="block text-[20px] leading-none" style={{ fontFamily: item.css }}>Aa</span><span className="font-montreal text-[12px] text-neutral-900">{item.name}</span></span>{fontId === item.id ? <span className="text-[11px] text-neutral-600">Selected</span> : null}</button>)}
                  </div>
                  {!fontsLoaded ? <p className="mt-3 text-[12px] text-neutral-500">Loading font…</p> : !availableFonts.length ? <p className="mt-3 text-[12px] text-[#a14e45]">No font is currently available for this product.</p> : null}
                </>}
                <p className="mt-3 text-[13px] font-medium">Position on cover</p>
                {isTriumphCard ? <p className="mt-3 rounded-sm bg-neutral-50 px-4 py-3 text-[14px]">Centre · fixed for this cover</p> : <div className="mt-3 grid grid-cols-3 gap-2">
                  {availablePlaces.map((item) => (
                    <button key={item.id} type="button" aria-pressed={place === item.id} onClick={() => selectPersonalisationOption(() => setPlace(item.id))} className={`${choice(place === item.id)} flex-col gap-3 py-4`}>
                      <svg viewBox="0 0 48 62" aria-hidden="true" className="h-12 w-10"><rect x="5" y="2" width="38" height="58" rx="1" fill="#fafafa" stroke="#b4b4b4" /><path d="M10 2v58" stroke="#ddd" /><rect x={item.id === "right" ? 33 : 17} y={item.id === "bottom" ? 49 : item.id === "right" ? 25 : 11} width={item.id === "right" ? 3 : 16} height={item.id === "right" ? 16 : 3} fill="#333" /></svg>
                      {item.name}
                    </button>
                  ))}
                </div>}
                {premiumLettering ? <>
                  <p className="mt-4 text-[13px] font-medium">Lettering method</p>
                  <div className={`mt-3 grid gap-2 ${letteringMethods.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>{letteringMethods.map((method) => <button key={method} type="button" aria-pressed={letteringMethod === method} onClick={() => setLetteringMethod(method)} className={`min-h-16 rounded-md border px-3 text-[14px] ${letteringMethod === method ? "border-neutral-800 bg-[#eae5df] ring-1 ring-neutral-800" : "border-neutral-200 bg-neutral-50 hover:bg-[#f1f2ef]"}`}>{method === "gold-foil" ? "Gold Foil" : "Debossing"}<span className="mt-1 block text-[12px] text-mid">{personalisationPrice > 0 ? `+ ${rs(personalisationPrice)}` : "Included"}</span></button>)}</div>
                  {letteringMethods.includes("debossing") && <div className="mt-3">
                    <aside className="rounded-sm border-l-2 border-neutral-400 bg-neutral-50 px-3 py-2 text-[13px] leading-relaxed text-neutral-900">
                      <span className="font-medium">Debossing note:</span> letters are produced at 8 mm height in Clarendon BT.
                    </aside>
                    <button type="button" className="mt-1 text-[12px] text-neutral-700 underline underline-offset-2" onClick={() => setDebossingPreviewOpen(true)}>
                      View how debossing looks
                    </button>
                  </div>}
                </> : <>
                  {!colourOnly && <><p className="mt-4 text-[13px] font-medium">Printed lettering colours</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{letteringButtons(foils.filter((item) => !METALLIC_FOILS.has(item.id)))}</div>
                  <p className="mt-5 text-[13px] font-medium">Metallic foil <span className="font-normal text-mid">· {hasPersonalisation ? `adds ${rs(foilPrice)}` : `${rs(foilPrice)} with text`}</span></p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{letteringButtons(foils.filter((item) => METALLIC_FOILS.has(item.id)))}</div></>}
                </>}
                {foilNotice > 0 && foilOn && <p key={foilNotice} aria-live="polite" className="mt-2 font-montreal text-[13px] font-medium text-[#0e7f77]" style={{ animation: "coin-up 1.15s ease-out forwards" }}>+ {rs(foilPrice)} added</p>}
                {foilOn && !(personalName.trim() || personalInitials.trim()) && <p className="mt-2 text-[13px] text-[#77614f]">{isTriumphCard ? "Add a centre character to use metallic foil." : "Add your name or initials to use metallic foil."}</p>}
                </section>
                </>}
              </div>
            </div>
          )}

          {currentStep?.id === "addons" && (
            <div className="mb-6 bg-white">
              <p className="mb-4 mt-1 text-[14px] text-neutral-500">Optional extras to make it yours.</p>
              <div className="grid grid-cols-2 gap-[6px]">
                {addons.slice((currentStep.page || 0) * 4, ((currentStep.page || 0) + 1) * 4).map((item) => {
                  const on = picked.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => {
                        if (!on && item.slug === "book-band") pendingColourScroll.current = "band";
                        if (!on && item.slug === "book-ribbon") pendingColourScroll.current = "ribbon";
                        setPicked((current) => (current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]));
                      }}
                      className={`relative flex min-h-28 flex-col items-start gap-2 rounded-sm border p-3 text-left transition-colors ${on ? "border-neutral-500 bg-neutral-50" : "border-neutral-200 bg-white hover:bg-neutral-50"}`}
                    >
                      {item.image ? <Image src={typeof item.image === "string" ? item.image : item.image.url} alt="" width={56} height={56} className="size-14 rounded-md object-cover" /> : <svg aria-hidden="true" viewBox="0 0 48 48" className="size-12 rounded-md bg-neutral-100 p-2 text-neutral-500"><path d="M10 8h24v32H10zM15 8v32M20 17h9M20 23h9M20 29h6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>}
                      <span className={`absolute right-3 top-3 grid size-4 shrink-0 place-items-center border ${on ? "border-neutral-800 bg-neutral-800 text-white" : "border-neutral-300 bg-white text-transparent"}`}>
                        <svg viewBox="0 0 15 15" className="size-3.5" aria-hidden="true">
                          <path d="M3.5 7.6 6.1 10.2 11.5 4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        </svg>
                      </span>
                      <span className="text-[14px] font-normal text-[#111]">{item.name}</span>
                      {item.price > 0 && <span className="text-[13px] font-normal text-neutral-500">+ {rs(item.price)}</span>}
                    </button>
                  );
                })}
              </div>
              {bandSelected && <fieldset ref={bandColoursRef} className="mt-5"><legend className="mb-2 text-[14px] font-medium">Book band colour</legend><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{bandColours.map(({ value, label, hex }) => <button key={value} type="button" aria-pressed={bandColour === value} onClick={() => setBandColour(value)} className={`rounded-sm p-2 text-left transition-colors ${bandColour === value ? "bg-[#eae5df]" : "bg-neutral-50 hover:bg-[#f1eeea]"}`}><span className="block h-9 rounded-sm border border-black/10" style={{ backgroundColor: hex }} /><span className="mt-1 block text-[11px] leading-tight">{label}</span></button>)}</div></fieldset>}
              {ribbonSelected && <fieldset ref={ribbonColoursRef} className="mt-5"><legend className="mb-2 text-[14px] font-medium">Book ribbon colour</legend><div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{ribbonColours.map(({ value, label, hex }) => <button key={value} type="button" aria-pressed={ribbonColour === value} onClick={() => setRibbonColour(value)} className={`rounded-sm p-2 text-left transition-colors ${ribbonColour === value ? "bg-[#eae5df]" : "bg-neutral-50 hover:bg-[#f1eeea]"}`}><span className="block h-9 rounded-sm border border-black/10" style={{ backgroundColor: hex }} /><span className="mt-1 block text-[11px] leading-tight">{label}</span></button>)}</div></fieldset>}
              <div>
                {picked.includes("card") && (
                  <input
                    value={cardNote}
                    maxLength={500}
                    placeholder="Card message"
                    onChange={(event) => setCardNote(event.target.value)}
                    className="mt-2 h-10 w-full rounded-none border border-[#e7e4de] bg-white px-2 text-[13px] font-normal text-[#111] outline-none"
                  />
                )}
              </div>
            </div>
          )}
          </div>
        </div>

        <footer className="shrink-0 border-t border-neutral-200 bg-white px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-10">
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={() => goToStep(Math.max(0, step - 1))} disabled={step === 0} className="text-[13px] font-normal text-[#111] underline disabled:opacity-30">
              Back
            </button>
            <p aria-live="polite" className="text-[15px] font-normal text-neutral-900"><span className="mb-0.5 block text-[11px] text-neutral-500">Your total</span>{rs(total)}</p>
            {lastStep ? (
              <button type="button" onClick={add} disabled={uploadingFile || Boolean(selection.coverMode === "upload" && !ownFileUrl) || Boolean(ownFile && !ownFileUrl) || !optionsComplete || Boolean(foilOn && !(personalName.trim() || personalInitials.trim())) || Boolean(bandSelected && !bandColour) || Boolean(ribbonSelected && !ribbonColour) || Boolean(!isTriumphCard && (personalName.trim() || personalInitials.trim()) && !fontValid) || Boolean(centreLetter && !centreFontReady)} className="min-h-9 rounded-full bg-neutral-900 px-5 text-[13px] font-normal text-white transition-colors hover:bg-neutral-700 disabled:opacity-40">
                {editing ? "Save changes" : checkoutOnComplete ? "Continue to checkout" : "Add to cart"}
              </button>
            ) : (
              <button type="button" disabled={uploadingFile} onClick={() => {
                if (currentStep?.id === "options" && !optionsComplete) {
                  setShowOptionErrors(true);
                  optionsRef.current?.querySelector('[data-option-missing="true"]')?.scrollIntoView({ behavior: "smooth", block: "center" });
                  return;
                }
                if (currentStep?.id === "design" && !ownFileUrl) {
                  setFileUploadError("Please upload your cover PDF or PNG to continue.");
                  return;
                }
                if (steps[step + 1]?.id === "pages") setView("inside");
                goToStep(Math.min(steps.length - 1, step + 1));
              }} className="min-h-9 rounded-full bg-neutral-900 px-5 font-montreal text-[13px] font-normal text-white transition-colors hover:bg-neutral-700 disabled:opacity-40">
                Continue
              </button>
            )}
          </div>
        </footer>
        {debossingPreviewOpen && <div role="dialog" aria-modal="true" aria-labelledby="debossing-preview-title" className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-4" onClick={() => setDebossingPreviewOpen(false)}>
          <div className="relative max-h-[90vh] max-w-[min(90vw,720px)] overflow-auto bg-white p-4 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-6">
              <h2 id="debossing-preview-title" className="text-[15px] font-medium">How debossing looks</h2>
              <button type="button" aria-label="Close debossing preview" className="text-2xl leading-none text-neutral-700" onClick={() => setDebossingPreviewOpen(false)}>×</button>
            </div>
            <img src="/images/personalise/debossing" alt="Example of initials debossed into a planner cover" className="max-h-[75vh] w-auto object-contain" />
          </div>
        </div>}
        </div>
      </aside>
    </div>, document.body
  );
}
