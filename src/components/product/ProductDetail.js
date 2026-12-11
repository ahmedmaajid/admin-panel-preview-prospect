"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import BookPreview from "@/components/home/BookPreview";
import CustomPreview from "@/components/product/CustomPreview";
import { useCustomerDesignPreview } from "@/lib/use-customer-design-preview";
import { orderText } from "@/lib/orderText";
import { catalogueSlug, matchesCatalogueChoice } from "@/config/planner-layouts";
import { addToBag, openBag, prepareBuyNow } from "@/components/cart/bag";
import CustomisePanel from "@/components/product/CustomisePanel";
import SolidCoverPicker from "@/components/product/SolidCoverPicker";
import DeliveryFeesDialog, { DELIVERY_FROM } from "@/components/product/DeliveryFeesDialog";
import { DEFAULT_SOLID_COVER, SOLID_COVERS, SOLID_COVER_ID } from "@/config/solid-covers";
import { PROCESSING_TIME, SPIRAL_COLOURS } from "@/config/pricing";
import { site } from "@/lib/site";
import { uploadCustomerDesign } from "@/lib/customer-design-upload";
import { paperUpgradePrice } from "@/lib/customisation-pricing";
import { cloudinaryImageDelivery, cloudinaryImageLoader, isCloudinaryImage } from "@/lib/cloudinary-image";
import { isPremiumCategory } from "@/lib/product-category";

const rupees = new Intl.NumberFormat("en-LK", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const rs = (n) => `LKR ${rupees.format(n)}`;
const COVER_LABEL = { hardcover: "Hardcover", softcover: "Softcover" };
const COVER_NOTE = {
  hardcover: "A firm board that holds its shape on a desk.",
  softcover: "A lighter cover, easier to carry in a bag.",
};
const BIND_NOTE = {
  hardbound: "A traditional book finish with a firm spine.",
  spiral: "Opens flat, and the pages turn on a wire.",
  perfectbound: "Pages are glued along the spine for a clean, smooth finish.",
};
const BIND_IMAGE = {
  hardbound: "/images/products/bindings/blank-hardbound-cover.jpeg",
  perfectbound: "/images/products/bindings/blank-hardbound-cover.jpeg",
  spiral: "/images/products/bindings/blank-black-spiral-cover.jpeg",
};
const PAGE_NOTE = {
  ruled: "Even lines for notes and lists.",
  blank: "Open pages, with nothing printed on them.",
  dotted: "A light dot grid for writing or sketching.",
};
const LAYOUT_NOTE = {
  notebook: "A book of pages, with no dates printed.",
  "dated-full": "One full page for every date of the year.",
  "dated-half": "Two days on each page, in a slimmer book.",
  "notebook-planner": "Planner pages in front, notebook pages behind.",
  daily: "A full page for each day.",
  weekly: "A week across two pages, with room for notes.",
};
const optionCard = (on) =>
  `flex cursor-pointer items-start justify-between gap-4 rounded-sm px-4 py-4 font-montreal transition-colors duration-300 has-[:focus-visible]:bg-[#e7e1da] ${
    on ? "bg-[#eae5df]" : "bg-neutral-50 hover:bg-[#f1eeea]"
  }`;
const choiceLabel =
  "mb-3 flex w-full items-baseline gap-1 font-montreal text-[14px] font-normal text-[#111]";
const sideCta =
  "flex min-h-12 w-full items-center justify-center gap-2 border border-neutral-400 bg-white px-3 font-montreal text-[14px] font-normal text-neutral-900 transition-colors duration-300 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-4";

// Card badges: Visa wordmark and Mastercard circles, each on a white hairline card (32x20)
function CustomiseMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[16px] shrink-0"
    >
      <circle cx="7.5" cy="9" r="4.2" fill="#1F3A34" />
      <circle cx="14.2" cy="7.6" r="4.2" fill="#C4787A" />
      <circle cx="11.2" cy="15.2" r="4.2" fill="#C6A15B" />
      <circle cx="17.6" cy="14.4" r="3" fill="#3D4F86" />
    </svg>
  );
}

function WhatsAppLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[16px] shrink-0"
      fill="#25D366"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

function CardBadges({ id = "cb", className = "" }) {
  const card = "block h-5 w-8 shrink-0 border border-[#D6D2C4] bg-white";
  return (
    <span className={`items-center gap-1.5 ${className}`}>
      <span className="sr-only">Visa and Mastercard accepted</span>
      <svg viewBox="0 0 32 20" aria-hidden="true" className={card}>
        <g transform="translate(5.2 3.4) scale(0.9)">
          <path
            fill="#1434CB"
            d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 0 1 .894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 0 1 1.913.336l.34-1.59a5.207 5.207 0 0 0-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 0 0-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"
          />
        </g>
      </svg>
      <svg viewBox="0 0 32 20" aria-hidden="true" className={card}>
        <defs>
          <clipPath id={`${id}-mc`}>
            <circle cx="12.6" cy="10" r="6" />
          </clipPath>
        </defs>
        <circle cx="12.6" cy="10" r="6" fill="#EB001B" />
        <circle cx="19.4" cy="10" r="6" fill="#F79E1B" />
        <circle
          cx="19.4"
          cy="10"
          r="6"
          fill="#FF5F00"
          clipPath={`url(#${id}-mc)`}
        />
      </svg>
    </span>
  );
}

// Aesop-style product hero: large image with thumbnails on the left, product info and
// options on the right (title first on mobile), then the tabbed details section full width.
export default function ProductDetail(props) {
  const searchParams = useSearchParams();
  const initialCoverChoice = searchParams.get("coverDesign") || "";
  const initialPageChoice = searchParams.get("pageStyle") || "";
  const initialLayoutChoice = searchParams.get("layout") || "";
  const initialVariantChoice = searchParams.get("variant") || "";
  const entryMode = initialCoverChoice ? "collection" : ["solid", "upload"].includes(searchParams.get("mode")) ? searchParams.get("mode") : "collection";
  // A new product/cover journey must not inherit the previous customiser's state.
  // Ignore lettering and drawer query changes so an open preview stays intact.
  return <ProductDetailContent key={`${props.product.id || props.product.slug}:${initialCoverChoice}:${entryMode}:${initialPageChoice}:${initialLayoutChoice}:${initialVariantChoice}`} {...props} entryMode={entryMode} initialCoverChoice={initialCoverChoice} initialPageChoice={initialPageChoice} initialLayoutChoice={initialLayoutChoice} initialVariantChoice={initialVariantChoice} />;
}

function ProductDetailContent({ product, children, entryMode, initialCoverChoice, initialPageChoice, initialLayoutChoice, initialVariantChoice }) {
  const initialsOnly = Boolean(product.initialsOnly ?? product.customisation?.initialsOnly);
  const letteringMethods = product.letteringMethods || product.customisation?.letteringMethods || [];
  const premiumProduct = isPremiumCategory(product.category);
  const colourOnly = Boolean(premiumProduct || (initialsOnly && letteringMethods.length && product.customisation?.initialsOnly));
  const router = useRouter();
  const bindingLabels = { hardbound: "Hardbound", spiral: "Spiral bound", perfectbound: "Perfect bound", ...Object.fromEntries((product.bindingOptions || []).map((item) => [item.value, item.label])) };
  const covers = colourOnly ? [] : product.coverTypes?.length
    ? product.coverTypes
    : ["hardcover"];
  const coverDesigns = colourOnly ? [] : product.covers ?? [];
  const bindings = [
    ...new Set(
      (product.bindings || []).map((b) =>
        typeof b === "string" ? b : b.binding ?? b.id,
      ),
    ),
  ].sort((a, b) => (a === "hardbound" ? -1 : b === "hardbound" ? 1 : 0));
  const pages = colourOnly ? [] : product.innerPages ?? [];
  const layouts = colourOnly ? [{ label: product.name, value: "default", hardcoverPrice: product.basePrice || product.prices?.hardcover || 0, softcoverPrice: 0 }] : product.layouts?.length
    ? product.layouts
    : [
        {
          label: product.layoutLabel,
          value: "default",
          hardcoverPrice: product.prices.hardcover,
          softcoverPrice: product.prices.softcover,
        },
      ];
  const [cover, setCover] = useState(
    covers.includes("hardcover") ? "hardcover" : covers[0],
  );
  const [coverId, setCoverId] = useState(coverDesigns.find(c => matchesCatalogueChoice(c, initialCoverChoice))?.id || coverDesigns[0]?.id || "");
  const [binding, setBinding] = useState(
    bindings.includes("hardbound") ? "hardbound" : bindings[0],
  );
  const [bindingStep, setBindingStep] = useState("binding");
  const spiralColourOptions = product.spiralColourOptions?.length ? product.spiralColourOptions : SPIRAL_COLOURS;
  const spiralColours = product.spiralColours?.length ? product.spiralColours : spiralColourOptions.map((item) => item.value);
  const [spiralColour, setSpiralColour] = useState(spiralColours.includes("black") ? "black" : spiralColours[0]);
  const [innerPage, setInnerPage] = useState(pages.some(page => page.value === initialPageChoice) ? initialPageChoice : pages[0]?.value ?? "");
  const [paper, setPaper] = useState(product.paperOptions?.[0] || "");
  const [finish, setFinish] = useState(product.finishOptions?.[0] || "");
  const [layoutValue, setLayoutValue] = useState(layouts.some((item) => item.value === initialLayoutChoice) ? initialLayoutChoice : layouts[0].value);
  const colourList = product.colours?.length ? product.colours : [];
  const [colour, setColour] = useState(colourList[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [customiseIntent, setCustomiseIntent] = useState("cart");
  const [shown, setShown] = useState(Math.max(0, pages.findIndex(page => page.value === initialPageChoice)));
  const [visibleCoverCount, setVisibleCoverCount] = useState(8);
  const [collectionFilter, setCollectionFilter] = useState("");
  const filteredCovers = coverDesigns.filter(c => !collectionFilter || c.collectionId === collectionFilter);
  const coverCollections = [...new Map(coverDesigns.filter(c => c.collectionId && c.collectionName).map(c => [c.collectionId, c.collectionName])).entries()];
  const [coverMode, setCoverMode] = useState(entryMode);
  const solidCoverColours = colourOnly ? [] : product.solidCoverColours?.length ? product.solidCoverColours : SOLID_COVERS.map((item) => ({ ...item, value: `${item.group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, active: true }));
  const defaultSolidColour = solidCoverColours.find((item) => item.label === DEFAULT_SOLID_COVER)?.value || solidCoverColours[0]?.value || "";
  const [solidColour, setSolidColour] = useState(defaultSolidColour);
  const [bindingPreview, setBindingPreview] = useState("");
  useEffect(() => {
    if (!bindingPreview) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setBindingPreview("");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bindingPreview]);
  const [ownDesign, setOwnDesign] = useState("");
  const [ownDesignUrl, setOwnDesignUrl] = useState("");
  const ownPreview = useCustomerDesignPreview(ownDesignUrl, ownDesign);
  const [uploadingDesign, setUploadingDesign] = useState(false);
  const [designUploadError, setDesignUploadError] = useState("");
  const [feesOpen, setFeesOpen] = useState(false);
  // Personalisation and add-ons chosen in the customise panel, for the WhatsApp message
  const [custom, setCustom] = useState(null);
  useEffect(() => {
    const onChange = (event) => setCustom(event.detail ?? null);
    window.addEventListener("customise:change", onChange);
    return () => window.removeEventListener("customise:change", onChange);
  }, []);
  const [coin, setCoin] = useState(null);
  const [variantsOpen, setVariantsOpen] = useState(Boolean(product.clientCatalogue));
  const [barOn, setBarOn] = useState(false);
  const [actionsVisible, setActionsVisible] = useState(false);
  const detailsStartRef = useRef(null);
  const actionsRef = useRef(null);

  const openVariants = () => {
    setVariantsOpen((open) => !open);
  };

  // Keep purchase actions visible from the moment product details enter view.
  useEffect(() => {
    const el = detailsStartRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      setBarOn(entry.isIntersecting || entry.boundingClientRect.top < 0);
    }, { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = actionsRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setActionsVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const showStickyBar = barOn && !actionsVisible;

  const layout = layouts.find((l) => l.value === layoutValue) ?? layouts[0];
  const bindingPrice =
    layout[`${cover}Price`] ??
    product.prices[cover] ??
    product.prices.hardcover;
  // Premium products have no customer-selectable binding; their displayed
  // price must not inherit the catalogue's default spiral surcharge.
  const bindingSurcharge = premiumProduct ? 0 : Number(product.bindingOptions?.find((item) => item.value === binding)?.surcharge) || 0;
  const chosenCover =
    coverDesigns.find((c) => c.id === coverId) ?? coverDesigns[0];
  const variantChoice = product.optionGroups?.flatMap((group) => group.options || []).find((option) => option.key === initialVariantChoice);
  const displayName = product.clientCatalogue && coverMode === "collection" && chosenCover ? `${chosenCover.name} — ${product.name}` : product.name;
  const selectedPage = pages.find((p) => p.value === innerPage);
  const solid = solidCoverColours.find((item) => item.value === solidColour || item.label === solidColour) || solidCoverColours[0] || { label: "", hex: "#000000", value: "" };
  const coverChoiceLabel = coverMode === "solid" ? `${solid.label} solid cover` : coverMode === "upload" ? "Your own artwork" : chosenCover?.name;
  const price = bindingPrice + bindingSurcharge + (coverMode === "upload" ? product.ownDesignPrice || 0 : coverMode === "collection" ? chosenCover?.price || 0 : 0) + (selectedPage?.priceAdd || selectedPage?.price || 0) + paperUpgradePrice(paper, product.addons);
  const coinSeq = useRef(0);
  const showAdded = (nextPrice, target) => {
    const delta = nextPrice - price;
    if (delta <= 0) return;
    const id = coinSeq.current + 1;
    coinSeq.current = id;
    setCoin({ id, amount: delta, target });
    setTimeout(
      () => setCoin((current) => (current?.id === id ? null : current)),
      1200,
    );
  };
  const pageLabel = pages.find((p) => p.value === innerPage)?.label;
  const availableColours = chosenCover?.allowsColour
    ? chosenCover.colours?.length
      ? chosenCover.colours.map((item, index) => ({ ...item, id: item.id || `${chosenCover.id}-${index}` }))
      : colourList
    : [];
  const selectedColour = availableColours.find((item) => item.id === colour) || availableColours[0];
  const allowsColour = availableColours.length > 0;
  const colourName = selectedColour?.name || "";
  const opts = [
    layouts.length > 1 ? layout.label : null,
    coverMode === "upload" ? `Own design: ${ownDesign || "PDF pending"}` : coverMode === "solid" ? `Solid ${solid.label}` : chosenCover?.name,
    COVER_LABEL[cover],
    bindingLabels[binding] || binding,
    binding === "spiral" ? `${spiralColour} spiral` : null,
    pageLabel,
    paper,
    finish,
    coverMode === "solid" ? solid.label : colourName,
  ]
    .filter(Boolean)
    .join(", ");
  const line = (product.type === "notebook" && selectedPage?.description) || product.description || product.shortDescription;

  const lineItem = () => ({
    key: `${product.slug}-${layout.value}-${coverMode}-${coverMode === "solid" ? solid.value : ownDesignUrl || ownDesign || chosenCover?.id || "cover"}-${cover}-${binding}-${binding === "spiral" ? spiralColour : ""}-${paper}-${finish}-${innerPage || "pages"}-${selectedColour?.id || ""}`,
    title: product.name,
    opts,
    price,
    img: coverMode === "solid" ? product.images?.[0]?.url : chosenCover?.image ?? product.images?.[0]?.url,
    config: {
      sku: product.sku || product.slug,
      layout: layout.value,
      layoutLabel: layout.label,
      coverId: coverMode === "solid" ? SOLID_COVER_ID : coverMode === "upload" ? "" : chosenCover?.id || "",
      coverType: cover,
      cover: coverMode === "solid" ? SOLID_COVER_ID : coverMode === "upload" ? ownDesign : chosenCover?.name || "",
      bindingId: `${cover}-${binding}`,
      binding: `${COVER_LABEL[cover]} ${bindingLabels[binding] || binding}`,
      bindingLabel: bindingLabels[binding] || binding,
      spiralColour: binding === "spiral" ? spiralColour : "",
      spiralColourLabel: binding === "spiral" ? spiralColourOptions.find((item) => item.value === spiralColour)?.label || spiralColour : "",
      pageId: innerPage || "",
      pages: pageLabel || "",
      paper, finish,
      colour: coverMode === "solid" ? solid.label : colourName,
      solidColour: coverMode === "solid" ? solid.value : "",
      solidColourLabel: coverMode === "solid" ? solid.label : "",
      solidColourHex: coverMode === "solid" ? solid.hex : "",
      file: coverMode === "upload" ? ownDesign || "" : "",
      ownDesignUrl: coverMode === "upload" ? ownDesignUrl : "",
    },
    // Checkout uses this display snapshot to let customers revise Mongo-backed
    // products after Purchase now. The order API always re-prices from MongoDB.
    checkoutProduct: {
      slug: product.slug,
      sku: product.sku || product.slug,
      name: product.name,
      type: product.type,
      allowOwnDesign: colourOnly ? false : product.allowOwnDesign !== false,
      ownDesignPrice: product.ownDesignPrice || 0,
      personalisationPrice: product.personalisationPrice || 0,
      maxNameLength: product.maxNameLength || 20,
      personal: product.personal,
      initialsOnly,
      letteringMethods,
      personalisationFontIds: product.personalisationFontIds || [],
      customisation: product.customisation,
      covers: product.covers || [],
      colours: product.colours || [],
      bindings: product.bindings || [],
      bindingOptions: product.bindingOptions || [],
      spiralColours: product.spiralColours || [],
      spiralColourOptions: product.spiralColourOptions || [],
      bandColourOptions: product.bandColourOptions || [],
      ribbonColourOptions: product.ribbonColourOptions || [],
      solidCoverColours,
      printedLetteringColours: product.printedLetteringColours || [],
      pages: product.pages || [],
      addons: product.addons || [],
      images: product.images || [],
      preview: product.preview || null,
      paperOptions: product.paperOptions || [], finishOptions: product.finishOptions || [],
      acceptingOrders: product.acceptingOrders !== false, pricingReview: product.pricingReview,
      clientCatalogue: product.clientCatalogue,
      prices: {
        hardcover: layout.hardcoverPrice,
        softcover: layout.softcoverPrice,
      },
    },
  });
  const uploadOwnDesign = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploadingDesign(true);
    setDesignUploadError("");
    try {
      const uploaded = await uploadCustomerDesign(file, product.slug);
      setOwnDesign(uploaded.name);
      setOwnDesignUrl(uploaded.url);
      setCoverId("");
    } catch (error) {
      setDesignUploadError(error instanceof Error ? error.message : "The design could not be uploaded.");
    } finally {
      setUploadingDesign(false);
      input.value = "";
    }
  };
  // This product only. The saved bag is not changed.
  const addToCart = () => {
    if (uploadingDesign) return;
    const item = lineItem();
    for (let i = 0; i < qty; i++) addToBag(item);
    openBag();
  };
  const openCustomisation = (intent = "cart") => {
    setCustomiseIntent(intent === "whatsapp" ? "whatsapp" : "cart");
    const url = new URL(window.location.href);
    if (url.searchParams.get("customise") !== "1") {
      url.searchParams.set("customise", "1");
      window.history.pushState(null, "", url);
    }
    window.dispatchEvent(new Event("customise:open"));
  };
  const purchaseNow = () => {
    if (uploadingDesign) return;
    prepareBuyNow({ ...lineItem(), qty });
    router.push("/checkout?buy=1");
  };

  const waNumber = (site.contact?.whatsapp ?? "").replace(/\D/g, "");
  const waText = orderText({
    name: product.name,
    sku: product.sku || product.slug,
    qty,
    cover: coverMode === "solid" ? "Solid colour" : coverMode === "upload" ? ownDesign : chosenCover?.name,
    binding: `${COVER_LABEL[cover] || cover} ${bindingLabels[binding] || binding}${binding === "spiral" ? `, ${spiralColour} wire` : ""}`,
      colour: coverMode === "solid" ? solid.label : colourName,
    pages: pageLabel,
    paper, finish,
    personalisation: custom?.personalisation || "None",
    addons: custom?.addons || "None",
    total: (price + (custom?.extras || 0)) * qty,
    pricingReview: product.pricingReview,
  });
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}`;

  // Gallery: live cover, inside view, then catalogue images
  const preview = {
    colour: coverMode === "solid" ? solid.hex : selectedColour?.hex || colour,
    design: chosenCover?.id || product.design,
    layoutLabel: layout.label,
    cover,
    binding,
    spiralColour,
  };
  const spiral = String(binding || "").toLowerCase().includes("spiral");
  const chosenCoverImage = chosenCover?.mockup || chosenCover?.image || "";
  const premiumGalleryImage = premiumProduct && !variantChoice ? product.images?.[0] : null;
  const coverPhoto = variantChoice?.image ? {
    key: `variant-${variantChoice.key}`,
    zoom: true,
    label: variantChoice.name,
    render: (cls, big) => <Image src={cloudinaryImageDelivery(variantChoice.image, big ? 1200 : 160)} unoptimized={isCloudinaryImage(variantChoice.image)} alt={variantChoice.name} fill priority={big} sizes={big ? "(min-width: 1000px) 62vw, 100vw" : "80px"} className={`${premiumProduct ? "scale-[1.4] object-cover object-center" : "object-contain object-center"} ${big && !premiumProduct ? "p-10 lg:p-16" : "p-0"}`} />,
  } : premiumGalleryImage?.url ? {
    key: `product-image-${premiumGalleryImage.url}`,
    zoom: true,
    label: premiumGalleryImage.alt || product.name,
    render: (cls, big) => <Image src={cloudinaryImageDelivery(premiumGalleryImage.url, big ? 1200 : 160)} unoptimized={isCloudinaryImage(premiumGalleryImage.url)} alt={premiumGalleryImage.alt || product.name} fill priority={big} sizes={big ? "(min-width: 1000px) 62vw, 100vw" : "80px"} className="scale-[1.4] object-cover object-center p-0" />,
  } : coverMode === "upload" ? {
    key: "own-design", label: "Your own cover design",
    render: () => <CustomPreview preview={{ ...product.preview, coverImage: "" }} designImage={ownPreview.image} binding={binding} spiralColour={spiralColour} spiralColourHex={spiralColourOptions.find((item) => item.value === spiralColour)?.hex} bare />,
  } : coverMode === "solid" ? {
    key: `solid-${solid.value}-${binding}`,
    label: `${solid.label} solid cover`,
    render: () => <CustomPreview preview={{ ...product.preview, coverImage: "" }} colour={solid.hex} designImage="" binding={binding} spiralColour={spiralColour} spiralColourHex={spiralColourOptions.find((item) => item.value === spiralColour)?.hex} bare />,
  } : chosenCover && spiral
    ? {
        // a flat photo can't show the binding, so draw it on the board with the coil
        key: `design-${chosenCover.id}-spiral`,
        label: chosenCover.name,
        render: () => <CustomPreview designImage={chosenCover.image} binding={binding} spiralColour={spiralColour} spiralColourHex={spiralColourOptions.find((item) => item.value === spiralColour)?.hex} bare />,
      }
    : chosenCover
    ? {
        key: `design-${chosenCover.id}`,
        zoom: true,
        label: chosenCover.name,
        render: (cls, big) => (
          <Image
            src={cloudinaryImageDelivery(chosenCoverImage, big ? 1200 : 160)}
            unoptimized={isCloudinaryImage(chosenCoverImage)}
            alt={chosenCover.name}
            fill
            priority={big}
            sizes={big ? "(min-width: 1000px) 62vw, 100vw" : "80px"}
            className={`object-contain object-center ${big ? "p-10 lg:p-16" : "p-1"}`}
          />
        ),
      }
    : {
        key: "cover",
        label: "Cover",
        render: (cls) => <BookPreview {...preview} className={cls} />,
      };
  const gallery = [
    coverPhoto,
    {
      key: `inside-${selectedPage?.value || "default"}`,
      zoom: Boolean(selectedPage?.image || product.preview?.insideImage),
      label: selectedPage?.label ? `${selectedPage.label} inside pages` : "Inside pages",
      render: (cls, big) => selectedPage?.image || product.preview?.insideImage ? (
        <Image
          src={cloudinaryImageDelivery(selectedPage?.image || product.preview.insideImage, big ? 1200 : 160)}
          unoptimized={isCloudinaryImage(selectedPage?.image || product.preview.insideImage)}
          alt={`${selectedPage?.label || product.name} inside pages`}
          fill
          sizes={big ? "(min-width: 1000px) 62vw, 100vw" : "80px"}
          className={`object-contain object-center ${big ? "p-10 lg:p-16" : "p-1"}`}
        />
      ) : (
        <BookPreview {...preview} view="inside" className={cls} />
      ),
    },
    ...(product.images?.length
      ? product.images
      : product.image
        ? [product.image]
        : []
    )
      .slice(0, 3)
      .map((img, i) => ({
        key: img.url,
        zoom: true,
        label: img.alt || product.name,
        render: (cls, big) => (
          <Image
            src={cloudinaryImageDelivery(img.url, big ? 1200 : 160)}
            unoptimized={isCloudinaryImage(img.url)}
            alt={img.alt || product.name}
            fill
            priority={big && i === 0}
            sizes={big ? "(min-width: 1000px) 62vw, 100vw" : "80px"}
            className="object-contain p-[4%]"
          />
        ),
      })),
  ];
  const current = gallery[shown] ?? gallery[0];

  const barLine = [
    layout.label,
    coverChoiceLabel,
    bindingLabels[binding] || binding,
    binding === "spiral" ? `${spiralColour} wire` : null,
    pageLabel,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      {/* Aesop-style sticky product bar */}
      {!product.quoteOnly && <div
        aria-hidden={!showStickyBar}
        inert={!showStickyBar}
        className={`fixed inset-x-0 bottom-0 z-[60] border-t border-neutral-200 bg-white transition-[translate,opacity] duration-500 ease-smooth ${
          showStickyBar
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-full opacity-0"
        }`}
      >
        <div className="mx-auto flex h-[64px] max-w-[1280px] items-center gap-3 px-3 sm:h-[76px] sm:gap-5 md:px-[calc(var(--spacing-inset)+var(--spacing-fp))]">
          <span className="relative grid size-10 shrink-0 place-items-center sm:size-12">
            {product.clientCatalogue ? coverMode === "solid" ? <CustomPreview preview={{ coverImage: "" }} colour={solid.hex} binding={binding} spiralColour={spiralColour} spiralColourHex={spiralColourOptions.find((item) => item.value === spiralColour)?.hex} bare /> : coverMode === "upload" ? <span className="text-[11px]">PDF</span> : chosenCover && <Image src={chosenCover.mockup || chosenCover.image} loader={isCloudinaryImage(chosenCover.mockup || chosenCover.image) ? cloudinaryImageLoader : undefined} alt="" fill sizes="48px" className="object-contain" /> : <BookPreview {...preview} className="w-[80%]" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-montreal text-[15px] font-normal text-head sm:text-[16px]">
              {displayName}
            </p>
            {barLine && (
              <p className="truncate text-[13px] font-normal text-mid">
                {barLine}
              </p>
            )}
          </div>
          <button type="button" onClick={openCustomisation} className={`${product.clientCatalogue || product.pricingReview || product.acceptingOrders === false ? "inline-flex" : "hidden min-[480px]:inline-flex"} h-10 shrink-0 items-center justify-center rounded-full bg-[#0e7f77] px-3 font-montreal text-[13px] font-medium text-white transition-colors hover:bg-[#09645d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e7f77] sm:h-11 sm:px-5 sm:text-[14px]`}>Customise this</button>
          {product.acceptingOrders !== false && !product.pricingReview && !product.clientCatalogue && <button
            type="button"
            onClick={purchaseNow}
            className="inline-flex h-10 shrink-0 items-center gap-2 bg-neutral-900 px-3 text-[13px] font-medium whitespace-nowrap text-white tabular-nums transition-opacity duration-300 hover:opacity-90 sm:h-11 sm:px-4 sm:text-[14px]"
          >
            <span className="hidden sm:inline">{rs(price)} </span>Purchase now
            <CardBadges id="bar-cards" className="hidden sm:inline-flex" />
          </button>}
        </div>
      </div>}

      <div className="flex flex-col font-glacial lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.85fr)] lg:grid-rows-[max-content_1fr] lg:items-start lg:gap-x-12">
        <section
          aria-label={`${product.name} images`}
          className="relative order-1 left-1/2 flex w-screen -translate-x-1/2 min-w-0 flex-col overflow-hidden bg-[#eeedeb] lg:left-auto lg:col-start-1 lg:row-start-1 lg:w-full lg:translate-x-0"
        >
          <div className="relative mx-auto h-[65svh] min-h-[360px] max-h-[850px] w-full lg:h-[78svh]">
            <div className="absolute inset-0 grid place-items-center">
              {current.zoom ? (
                <ZoomFrame key={current.key}>{current.render("h-[80%] w-auto max-w-[85%]", true)}</ZoomFrame>
              ) : (
                current.render("h-[80%] w-auto max-w-[85%]", true)
              )}
            </div>
          </div>
          <div
            className="absolute bottom-5 right-5 left-5 flex items-center justify-center gap-1 overflow-x-auto [scrollbar-width:none] min-[480px]:justify-end lg:bottom-8 lg:right-8"
            role="group"
            aria-label="Choose an image"
          >
            {gallery.map((g, i) => (
              <button
                key={g.key}
                type="button"
                aria-label={`Show ${g.label.toLowerCase()}`}
                aria-current={i === shown}
                onClick={() => setShown(i)}
                className={`relative grid size-11 shrink-0 place-items-center overflow-hidden bg-white/60 transition-[background-color,opacity] duration-300 sm:size-14 ${
                  i === shown
                    ? "bg-[#eae5df] opacity-100"
                    : "opacity-70 hover:bg-[#f1eeea] hover:opacity-100"
                }`}
              >
                {g.render("w-[70%]", false)}
              </button>
            ))}
            <button type="button" aria-label="Previous image" onClick={() => setShown((shown + gallery.length - 1) % gallery.length)} className="ml-3 hidden size-10 shrink-0 place-items-center rounded-full bg-white/80 hover:bg-white min-[480px]:grid">←</button>
            <button type="button" aria-label="Next image" onClick={() => setShown((shown + 1) % gallery.length)} className="hidden size-10 shrink-0 place-items-center rounded-full bg-white/80 hover:bg-white min-[480px]:grid">→</button>
          </div>
        </section>

        <div className="order-5 min-w-0 py-10 lg:col-start-1 lg:row-start-2 lg:py-10">
            {line && (
              <div className="max-w-[42rem] space-y-3 text-[16px] leading-[1.8] font-normal text-neutral-700">
                {line.split(/\n\n+/).map((paragraph) => (
                  <p key={paragraph.slice(0, 32)}>{paragraph}</p>
                ))}
              </div>
            )}
            <div className="mt-10"><div ref={detailsStartRef} aria-hidden="true" className="h-px" />{children}</div>
        </div>

        {/* The desktop right column can grow independently of the gallery and details. */}
        <div className="contents lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:min-w-0 lg:flex-col lg:gap-6 lg:py-12">
          <div className="order-2 min-w-0 px-0 pt-10 lg:pt-0">
            <h1
              id="product-title"
              className="font-montreal text-[22px] leading-tight font-normal lg:text-[26px]"
              style={{ color: "#333333" }}
            >
              {displayName}
            </h1>
            <p
              className="mt-3 font-montreal text-[16px] font-normal"
              style={{ color: "#333333" }}
              aria-live="polite"
            >
              {product.quoteOnly ? "Price on request" : rs(price)}
            </p>
            {product.pricingReview && <p className="mt-3 text-[14px] leading-relaxed text-mid">Prices are for guidance. Send your choices on WhatsApp to confirm the final price.</p>}
            {premiumProduct && product.description && <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-mid">{product.description}</p>}
            {product.clientCatalogue && chosenCover?.note && coverMode === "collection" && <p className="mt-5 text-[15px] leading-relaxed text-mid">{chosenCover.note}</p>}

            {!product.quoteOnly && <><button type="button" onClick={openCustomisation} className="mt-7 flex min-h-12 w-full items-center justify-center rounded-full bg-[#0e7f77] px-6 font-montreal text-[16px] font-normal text-white transition-colors hover:bg-[#09645d] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e7f77]">Customise this</button><p className="mt-2 font-montreal text-[14px] leading-relaxed text-mid">{colourOnly ? "Choose a colour, then add your initials if you want personalisation." : "Choose your cover type, binding and finish, then add personal touches."}</p>{!colourOnly && product.clientCatalogue && entryMode !== "collection" && product.allowOwnDesign !== false && <button type="button" onClick={() => { setCoverMode("upload"); openCustomisation(); }} className="mt-3 font-montreal text-[14px] text-[#0e7f77] underline underline-offset-4 hover:text-[#09645d]">Have your own cover? Upload a PDF or PNG</button>}</>}

          </div>

          {/* Options and CTAs */}
          {premiumProduct && !product.quoteOnly && <section className="order-3 mt-6 min-w-0" aria-label="Premium product order actions">
            <div className="flex items-center gap-4"><span className="font-montreal text-[12px] font-normal text-mid">Quantity</span><div className="flex h-8 w-32 items-center justify-between border border-[#D6D2C4] text-[15px] font-normal text-head"><button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-11 place-items-center">−</button><span aria-live="polite" className="tabular-nums">{qty}</span><button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(20, q + 1))} className="grid size-11 place-items-center">+</button></div></div>
            {qty >= 10 && <a href={waHref} className="mt-3 block text-[13px] underline">Buying 10 or more? Contact us for bulk pricing</a>}
            <p className="mt-5 font-montreal text-[13px] leading-relaxed text-mid">Choose your colour, initials, lettering method, and extras in the next step.</p>
            <div className="mt-3 grid gap-2.5"><button type="button" onClick={openCustomisation} className="flex min-h-12 w-full items-center justify-center rounded-full bg-neutral-900 px-3 font-montreal text-[14px] text-white hover:bg-neutral-700">Add to cart</button><button type="button" onClick={() => openCustomisation("whatsapp")} className={`${sideCta} rounded-full px-2`}><WhatsAppLogo /><span>Order on WhatsApp</span></button></div>
            <div className="mt-6 border-t border-neutral-200 pt-5 text-[13px] leading-[1.7] text-mid"><p>Delivery from <span className="font-montreal">{rs(DELIVERY_FROM)}</span>. See your estimated delivery date at checkout.</p><button type="button" onClick={() => setFeesOpen(true)} className="mt-1 underline underline-offset-2">Delivery fees</button></div>
          </section>}
          {premiumProduct && <DeliveryFeesDialog open={feesOpen} onClose={() => setFeesOpen(false)} />}
          {!colourOnly && <section
            aria-label={product.clientCatalogue ? "Order actions" : "Choose your options"}
            hidden={product.quoteOnly}
            className="order-3 w-full min-w-0"
          >
            {!product.clientCatalogue && (
            <div className="border-b border-neutral-200 font-glacial">
              <button
                type="button"
                aria-expanded={variantsOpen}
                aria-controls="product-variants"
                onClick={openVariants}
                className="group flex w-full flex-col items-start gap-4 bg-neutral-50 px-5 py-5 text-left transition-colors hover:bg-neutral-100 focus-visible:bg-neutral-100 focus-visible:outline-none"
              >
                <span className="min-w-0">
                  <span className="block text-[16px] font-semibold text-neutral-900">{product.clientCatalogue ? "Choose your finish and binding" : "Choose your cover and finish"}</span>
                  <span className="mt-2 block text-[15px] leading-relaxed text-mid">{product.clientCatalogue ? "Choose your options, then add your personal touches in Customise this." : `Explore ${coverDesigns.length || "our"} cover designs, choose your binding and make it yours.`}</span>
                  <span className="mt-1 block truncate text-[14px] font-normal text-mid">
                    {[layouts.length > 1 ? layout.label : null, coverChoiceLabel, COVER_LABEL[cover], bindingLabels[binding] || binding, pageLabel, colourName].filter(Boolean).join(", ")}
                  </span>
                </span>
                <span className="flex w-full items-center justify-center gap-2 border-t border-neutral-200 pt-4 text-[13px] font-medium text-neutral-900">
                  {variantsOpen ? "Close options" : "Explore options"}
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className={`size-4 ${variantsOpen ? "rotate-180" : "motion-safe:animate-bounce"}`}><path d="m5 7.5 5 5 5-5" /></svg>
                </span>
              </button>
              <div
                id="product-variants"
                inert={!variantsOpen}
                aria-hidden={!variantsOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-500 ease-smooth ${variantsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
              >
                <div className="overflow-hidden">
                  <div className="flex flex-col gap-7 pt-6 pb-6">
            {layouts.length > 1 && (
              <fieldset>
                <legend className={choiceLabel}>Layout</legend>
                <div className="grid gap-2">
                  {layouts.map((l) => (
                    <label key={l.value} className={optionCard(layoutValue === l.value)}>
                      <input type="radio" name="layout" value={l.value} checked={layoutValue === l.value} onChange={() => setLayoutValue(l.value)} className="sr-only" />
                      <span>
                        <span className="block font-montreal text-[15px] font-medium text-[#111]">{l.label}</span>
                        {LAYOUT_NOTE[l.value] && <span className="mt-0.5 block font-glacial text-[15px] leading-snug font-normal text-mid">{LAYOUT_NOTE[l.value]}</span>}
                      </span>
                      <span className="shrink-0 text-right font-montreal text-[13px] font-normal text-[#111] tabular-nums">{rs(l[`${cover}Price`] ?? l.hardcoverPrice)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {(!product.clientCatalogue || entryMode !== "collection") && <div className={`grid ${product.clientCatalogue || product.allowOwnDesign === false ? "grid-cols-2" : "grid-cols-3"} gap-1 rounded-md bg-neutral-100 p-1`} role="group" aria-label="Cover choice">
              {[["collection", "Our covers"], ["solid", "Solid colour"], ["upload", "Upload PDF / PNG"]].filter(([mode]) => (!product.clientCatalogue || mode !== "collection") && (mode !== "upload" || product.allowOwnDesign !== false)).map(([mode, label]) => (
                <button key={mode} type="button" role="tab" aria-selected={coverMode === mode} onClick={() => { setCoverMode(mode); setShown(0); }} className={`min-w-0 min-h-9 rounded px-1 text-[clamp(9px,2.5vw,13px)] whitespace-nowrap transition-colors sm:px-2 ${coverMode === mode ? "bg-[#eae5df] text-[#51483f]" : "text-mid hover:bg-[#f1eeea]"}`}>{label}</button>
              ))}
            </div>}
            {product.clientCatalogue && <div className="flex flex-wrap items-start justify-between gap-3 rounded-sm bg-neutral-50 p-4 font-montreal text-[14px]"><div><p className="font-medium">{entryMode === "collection" ? chosenCover?.name : "Create your own"}</p>{entryMode === "collection" && <p className="mt-1 text-[13px] text-neutral-500">{chosenCover?.collectionName}</p>}</div><Link href={`${product.shopPath || (product.type === "notebook" ? "/shop/notebooks" : "/shop")}?layout=${encodeURIComponent(product.type === "notebook" ? `notebook-${innerPage}` : layout.value)}${entryMode === "collection" && chosenCover?.collectionId ? `&collection=${encodeURIComponent(catalogueSlug(chosenCover.collectionName) || chosenCover.collectionId)}` : ""}`} className="text-[12px] underline underline-offset-4">Change {entryMode === "collection" ? "cover" : "collection"}</Link></div>}
            {coverMode === "solid" && (
              <fieldset className="rounded-sm bg-neutral-50 p-5">
                <legend className="font-montreal text-[14px] font-medium text-neutral-900">Choose your cover colour</legend>
                <p className="mt-1 text-[13px] text-mid">Add your own text in Customise this.</p>
                <div className="mt-4"><SolidCoverPicker value={solidColour} colours={solidCoverColours} onChange={(value) => { setSolidColour(value); setShown(0); }} /></div>
              </fieldset>
            )}
            {coverMode === "upload" && product.allowOwnDesign !== false && (
              <div className="rounded-sm bg-neutral-50 p-5">
                <p className="font-montreal text-[14px] font-medium text-neutral-900">Already have your own cover design?</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-mid">Upload your artwork as a print-ready PDF or high-resolution PNG, up to 10 MB, and we’ll use it for your cover.</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <label className={`relative inline-flex min-h-12 items-center justify-between gap-8 overflow-hidden rounded-sm bg-neutral-200/70 px-5 text-[14px] font-medium text-neutral-900 font-montreal transition-colors hover:bg-neutral-200 focus-within:bg-neutral-300 ${uploadingDesign ? "cursor-wait opacity-60" : "cursor-pointer"}`}>
                    {uploadingDesign ? "Uploading your design…" : ownDesign ? "Replace your design" : "Choose PDF or PNG"}
                    <span aria-hidden="true">→</span>
                    <input aria-label="Upload your cover design PDF or PNG" type="file" accept="application/pdf,image/png,.pdf,.png" disabled={uploadingDesign} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={uploadOwnDesign} />
                  </label>
                </div>
                {product.ownDesignPrice > 0 && <p className="mt-3 font-montreal text-[13px] text-mid">{rs(product.ownDesignPrice)} per book.</p>}
                {designUploadError && <p role="alert" className="mt-3 text-[13px] text-red-700">{designUploadError}</p>}
                {ownDesign && <div className="mt-3 flex flex-wrap items-center gap-3 text-[13px] text-mid"><span className="break-all">{ownDesign} · uploaded</span><button type="button" disabled={uploadingDesign} onClick={() => { setOwnDesign(""); setOwnDesignUrl(""); }} className="underline underline-offset-2 disabled:opacity-50">Remove</button></div>}
              </div>
            )}
            {!product.clientCatalogue && coverMode === "collection" && coverDesigns.length > 0 && (
              <fieldset className="mb-6">
                <legend className={choiceLabel}>
                  <span>Cover design</span>
                  <span className="text-[13px] font-normal text-mid">
                    {chosenCover?.name}
                  </span>
                </legend>
                {coverCollections.length > 0 && <div className="mb-4 flex flex-wrap gap-1 rounded-sm bg-neutral-50 p-1" role="group" aria-label="Cover collections">
                  {[["", "All"], ...coverCollections].map(([id, name]) => <button key={id} type="button" aria-pressed={collectionFilter === id} onClick={() => { setCollectionFilter(id); setVisibleCoverCount(8); }} className={`min-h-9 rounded-sm px-3 py-1.5 font-montreal text-[13px] transition-colors ${collectionFilter === id ? "bg-[#eae5df] font-medium text-[#51483f]" : "text-mid hover:bg-[#f1eeea]"}`}>{name}</button>)}
                </div>}
                <div
                  className="grid grid-cols-4 gap-2"
                  role="radiogroup"
                  aria-label="Cover design"
                >
                  {filteredCovers.slice(0, visibleCoverCount).map((c) => {
                    const on = chosenCover?.id === c.id;
                    return (
                      <label
                        key={c.id}
                        className={`cursor-pointer rounded-sm p-2 transition-colors duration-300 has-[:focus-visible]:bg-[#e7e1da] ${on ? "bg-[#eae5df]" : "bg-neutral-50 hover:bg-[#f1eeea]"}`}
                      >
                        <input
                          type="radio"
                          name="cover-design"
                          value={c.id}
                          checked={on}
                          onChange={() => {
                            setCoverId(c.id);
                            setOwnDesign("");
                            setOwnDesignUrl("");
                            setShown(0);
                          }}
                          className="sr-only"
                        />
                        <span className="relative block aspect-square w-full">
                          <Image
                            src={cloudinaryImageDelivery(c.image, 160)}
                            unoptimized={isCloudinaryImage(c.image)}
                            alt=""
                            fill
                            sizes="120px"
                            className="object-contain"
                          />
                        </span>
                        <span className="mt-1 block text-center text-[11px] font-normal text-[#111]">
                          {c.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {filteredCovers.length > visibleCoverCount && (
                  <button type="button" onClick={() => setVisibleCoverCount((count) => count + 8)} className="mx-auto mt-4 flex min-h-10 items-center gap-2 px-4 text-[13px] text-mid transition-colors hover:bg-neutral-50 hover:text-neutral-900">
                    Load more <span aria-hidden="true">+</span>
                  </button>
                )}
              </fieldset>
            )}


            <div className="space-y-6 border-t border-neutral-100 pt-6">
              <p className="font-montreal text-[14px] font-semibold text-neutral-900">Finish and binding</p>
              {[["Paper", product.paperOptions || [], paper, setPaper], ["Cover finish", product.finishOptions || [], finish, setFinish]].filter(([, options]) => options.length).map(([label, options, value, update]) => <fieldset key={label}><legend className={choiceLabel}>{label}</legend><div className="grid grid-cols-2 gap-2">{options.map(option => <label key={option} className={optionCard(value === option)}><input className="sr-only" type="radio" name={label} value={option} checked={value === option} onChange={() => update(option)} /><span className="font-montreal text-[14px]">{option}{label === "Paper" && paperUpgradePrice(option, product.addons) > 0 && <span className="ml-2 text-[12px] text-mid">+ {rs(paperUpgradePrice(option, product.addons))}</span>}</span></label>)}</div></fieldset>)}
            <fieldset>
              <legend className={choiceLabel}>
                <span>Cover: </span>
                <span className="text-[13px] font-medium text-mid/70">
                  {COVER_LABEL[cover]}
                </span>
              </legend>
              <div className="grid grid-cols-2 gap-[6px]">
                {covers.map((c) => {
                  const next = layout[`${c}Price`] ?? product.prices[c] ?? price;
                  return (
                    <label key={c} className={`relative ${optionCard(cover === c)} flex-col gap-3 !px-3`}>
                      <input
                        type="radio"
                        name="cover"
                        value={c}
                        checked={cover === c}
                        onChange={() => {
                          setCover(c);
                          showAdded(next, c);
                        }}
                        className="sr-only"
                      />
                      <span>
                        <span className="block font-montreal text-[15px] font-medium text-[#111]">{COVER_LABEL[c]}</span>
                        <span className="mt-0.5 block font-glacial text-[15px] leading-snug font-normal text-mid">{COVER_NOTE[c]}</span>
                      </span>
                      <span className="shrink-0 text-right font-montreal text-[13px] font-normal text-[#111] tabular-nums">{rs(next)}</span>
                      {coin?.target === c && (
                        <span
                          key={coin.id}
                          className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-[12px] font-normal whitespace-nowrap text-[#111]"
                          style={{ animation: "coin-up 1.15s ease-out forwards" }}
                        >
                          +{rupees.format(coin.amount).replace(/\.00$/, "")} added
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {bindings.length > 0 && (
              <fieldset className="mt-6">
                <legend className={choiceLabel}>
                  <span>Binding:</span>
                  {bindingStep === "binding" && <span className="text-[13px] font-medium text-mid/70">
                    {bindingLabels[binding] || binding}
                  </span>}
                </legend>
                <div className="relative overflow-hidden">
                <div className={`grid grid-cols-2 gap-[6px] transition-all duration-300 ease-out ${bindingStep === "spiral-colour" ? "pointer-events-none absolute inset-0 -translate-x-3 opacity-0" : "translate-x-0 opacity-100"}`} aria-hidden={bindingStep !== "binding"}>
                  {bindings.map((b) => (
                    <div key={b} className="bg-white">
                    <label className={optionCard(binding === b)}>
                      <input
                        type="radio"
                        name="binding"
                        value={b}
                        checked={binding === b}
                        onChange={() => { setBinding(b); setBindingStep(b === "spiral" && spiralColours.length > 0 ? "spiral-colour" : "binding"); }}
                        className="sr-only"
                      />
                      <span className="flex min-w-0 flex-col gap-3">
                        <span className="relative block h-16 w-12 shrink-0 overflow-hidden bg-neutral-50">
                          <Image src={BIND_IMAGE[b] || BIND_IMAGE.hardbound} alt="" fill sizes="48px" className="object-cover" />
                        </span>
                        <span>
                        <span className="block font-montreal text-[15px] font-medium text-[#111]">{bindingLabels[b] || b}</span>
                        {BIND_NOTE[b] && <span className="mt-0.5 block font-glacial text-[15px] leading-snug font-normal text-mid">{BIND_NOTE[b]}</span>}
                        {Number(product.bindingOptions?.find((item) => item.value === b)?.surcharge) > 0 && <span className="mt-1 block font-montreal text-[13px] font-medium text-[#51483f]">+ LKR {Number(product.bindingOptions.find((item) => item.value === b).surcharge).toLocaleString("en-LK")}</span>}
                        </span>
                      </span>
                    </label>
                    <button type="button" onClick={() => setBindingPreview(b)} className="mx-3 my-3 text-left text-[12px] text-mid underline underline-offset-4 hover:text-neutral-900">
                      View {bindingLabels[b]?.toLowerCase() || b} image
                    </button>
                    </div>
                  ))}
                </div>
                <div className={`transition-all duration-300 ease-out ${bindingStep === "spiral-colour" ? "translate-x-0 opacity-100" : "pointer-events-none absolute inset-0 translate-x-3 opacity-0"}`} aria-hidden={bindingStep !== "spiral-colour"}>
                  <button type="button" onClick={() => setBindingStep("binding")} className="mb-3 text-[13px] text-mid underline underline-offset-4 hover:text-[#111]">Go Back</button>
                  <p className={`${choiceLabel} mb-3`}>Choose spiral colour <span className="text-[13px] font-medium text-mid/70 capitalize">{spiralColour}</span></p>
                <div className="grid grid-cols-2 gap-3">
                  {spiralColours.map((value) => {
                    const colourOption = spiralColourOptions.find((item) => item.value === value);
                    const label = colourOption?.label || value;
                    return (
                      <label key={value} className="cursor-pointer">
                        <input type="radio" name="spiral-colour" value={value} checked={spiralColour === value} onChange={() => setSpiralColour(value)} className="peer sr-only" />
                        <span className="block rounded-md bg-neutral-50 p-2 transition-colors hover:bg-[#f1eeea] peer-checked:bg-[#eae5df] peer-focus-visible:bg-[#e7e1da]">
                          <span className="relative block aspect-square overflow-hidden rounded-sm bg-neutral-50">
                            {value === "black" || value === "white" ? <Image src={`/images/products/bindings/${value}_spiral_closeup.png`} alt={`${label} spiral binding close-up`} fill sizes="(min-width: 1024px) 220px, 45vw" className="object-cover" /> : <span className="absolute inset-0 grid place-items-center text-sm text-neutral-500" style={{ backgroundColor: `${colourOption?.hex || "#ddd"}22` }}><span className="size-10 rounded-full border shadow-sm" style={{ backgroundColor: colourOption?.hex || "#ddd" }} /></span>}
                          </span>
                          <span className="block py-3 text-center font-montreal text-[15px] font-medium text-neutral-900">{label}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                </div>
                </div>
              </fieldset>
            )}

            {pages.length > 0 && (
              <fieldset className="mt-6">
                <legend className={choiceLabel}>
                  <span>Inner pages</span>
                  <span className="text-[13px] font-normal text-mid">
                    {pageLabel}
                  </span>
                </legend>
                <div className="grid gap-2">
                  {pages.map((p, index) => (
                    <label key={`${p.value || p.label}-${index}`} className={optionCard(innerPage === p.value)}>
                      <input
                        type="radio"
                        name="inner-pages"
                        value={p.value}
                        checked={innerPage === p.value}
                        onChange={() => {
                          setInnerPage(p.value);
                          setShown(1);
                        }}
                        className="sr-only"
                      />
                      <span>
                        <span className="block font-montreal text-[15px] font-medium text-[#111]">{p.label}</span>
                        {PAGE_NOTE[p.value] && <span className="mt-0.5 block font-glacial text-[15px] leading-snug font-normal text-mid">{PAGE_NOTE[p.value]}</span>}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {coverMode === "collection" && allowsColour && <fieldset className="mt-6">
              <legend className={choiceLabel}>
                <span>Cover colour</span>
                <span className="text-[13px] font-normal text-mid">
                  {colourName}
                </span>
              </legend>
              <div className="flex flex-wrap gap-3">
                {availableColours.map((c) => (
                  <label key={c.id} className="relative cursor-pointer">
                    <input
                      type="radio"
                      name="colour"
                      value={c.id}
                      checked={selectedColour?.id === c.id}
                      onChange={() => setColour(c.id)}
                      className="sr-only"
                    />
                    <span className="sr-only">{c.name}</span>
                    <span
                      aria-hidden="true"
                      className={`block size-8 rounded-full ${selectedColour?.id === c.id ? "ring-2 ring-[#111] ring-offset-2 ring-offset-bg" : ""}`}
                      style={{ background: c.hex }}
                    />
                  </label>
                ))}
              </div>
            </fieldset>}
            </div>
                  </div>
                </div>
              </div>
            </div>
            )}

            <div className={`mt-6 flex items-center gap-4 ${premiumProduct ? "hidden" : ""}`}>
              <span className="font-montreal text-[12px] font-normal text-mid">Quantity</span>
              <div className="flex h-8 w-32 rounded-none items-center justify-between border border-[#D6D2C4] text-[15px] font-normal text-head">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="grid size-11 place-items-center"
                >
                  −
                </button>
                <span aria-live="polite" className="tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(20, q + 1))}
                  className="grid size-11 place-items-center"
                >
                  +
                </button>
              </div>
            </div>
            {!premiumProduct && qty >= 10 && (
              <a href={waHref} className="mt-3 block text-[13px] font-normal text-[#111] underline">
                Buying 10 or more? Contact us for bulk pricing
              </a>
            )}

            <div ref={actionsRef} className={`mt-5 grid gap-2.5 ${premiumProduct ? "hidden" : ""}`}>
              {product.clientCatalogue && <p className="font-montreal text-[13px] leading-relaxed text-mid">Choose your options in the next step before adding or ordering.</p>}
              <div className="grid gap-2.5">
                <button
                  type="button"
                  disabled={uploadingDesign} onClick={product.clientCatalogue ? openCustomisation : addToCart}
                  className="flex min-h-12 w-full items-center justify-center rounded-full bg-neutral-900 px-3 font-montreal text-[14px] font-normal text-white transition-colors duration-300 hover:bg-neutral-700 disabled:opacity-50"
                >
                  Add to cart
                </button>
              </div>
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={product.clientCatalogue ? () => openCustomisation("whatsapp") : purchaseNow}
                  className={`${sideCta} rounded-full px-2`}
                >
                  <WhatsAppLogo />
                  <span>Order on WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={openCustomisation}
                  className={`${product.clientCatalogue ? "hidden" : sideCta} px-2`}
                >
                  <CustomiseMark />
                  <span>Customise this</span>
                </button>
              </div>
            </div>

            {/* Info band, like Aesop's promotion strip */}
            <div className={`mt-6 border-t border-neutral-200 py-5 text-[13px] leading-[1.7] font-normal text-mid ${premiumProduct ? "hidden" : ""}`}>
              <p>Delivery from <span className="font-montreal">{rs(DELIVERY_FROM)}</span>. {product.clientCatalogue ? "See your estimated delivery date at checkout." : `Processing: ${PROCESSING_TIME}.`}</p>
              <button
                type="button"
                onClick={() => setFeesOpen(true)}
                aria-haspopup="dialog"
                className="mt-1 text-[13px] font-normal text-head underline underline-offset-2"
              >
                Delivery fees
              </button>
            </div>
            <DeliveryFeesDialog open={feesOpen} onClose={() => setFeesOpen(false)} />

          </section>}
          {product.quoteOnly && (
            <section aria-label="Request a quote" className="order-3 min-w-0 border border-neutral-200 p-6 lg:self-start">
              <h2 className="font-montreal text-[20px] text-[#111]">Request a quote</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-neutral-700">Tell us what you have in mind, including your quantity and personalisation details. We’ll confirm pricing and production timing with you.</p>
              <a href={`https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(`Hello Colour Press, I would like a quote for ${product.name}.`)}`} target="_blank" rel="noopener noreferrer" className="mt-6 flex min-h-12 items-center justify-center bg-neutral-900 px-4 font-montreal text-[14px] text-white hover:bg-neutral-700">Enquire on WhatsApp</a>
              <a href={`mailto:${site.contact.email}?subject=${encodeURIComponent(`Quote request: ${product.name}`)}`} className="mt-3 flex min-h-12 items-center justify-center border border-neutral-300 px-4 font-montreal text-[14px] text-neutral-900 hover:bg-neutral-50">Enquire by email</a>
            </section>
          )}
        </div>

      </div>

      {!product.quoteOnly && <CustomisePanel
        product={product}
        qty={qty}
        pageChoiceFromShop={product.type === "notebook" && pages.some(page => page.value === initialPageChoice)}
        checkoutOnComplete={customiseIntent === "whatsapp"}
        onCheckout={(item) => {
          prepareBuyNow(item);
          router.push("/checkout?buy=1");
        }}
        selection={{ paper, finish, coverMode, solidColour: solid.value, solidColourLabel: solid.label, solidHex: solid.hex, coverId, colourId: selectedColour?.id || "", cover, binding, spiralColour, innerPage, layout: layout.value, layoutLabel: layout.label, price: bindingPrice, file: coverMode === "upload" ? ownDesign : "", ownDesignUrl: coverMode === "upload" ? ownDesignUrl : "" }}
        onSelect={(next) => {
          if (next.coverMode) { setCoverMode(next.coverMode); setShown(0); }
          if (Object.hasOwn(next, "file")) { setOwnDesign(next.file); setOwnDesignUrl(next.ownDesignUrl || ""); }
          if (next.coverId) setCoverId(next.coverId);
          // show the chosen cover in the main gallery
          if (next.coverId || next.binding) setShown(0);
          if (next.colourId) setColour(next.colourId);
          if (next.cover) setCover(next.cover);
          if (next.binding) setBinding(next.binding);
          if (next.spiralColour) setSpiralColour(next.spiralColour);
          if (next.paper) setPaper(next.paper);
          if (next.finish) setFinish(next.finish);
          if (next.solidColour) setSolidColour(next.solidColour);
        }}
        onPageChange={(value) => {
          setInnerPage(value);
          setShown(1);
        }}
      />}
      {bindingPreview && (
        <div role="dialog" aria-modal="true" aria-label={`${bindingLabels[bindingPreview]} image`} className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4" onClick={() => setBindingPreview("")}>
          <div className="relative w-full max-w-[600px] bg-[#f7f5f0] p-4 sm:p-6" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 className="font-montreal text-[17px]">{bindingLabels[bindingPreview]}</h2>
              <button type="button" autoFocus onClick={() => setBindingPreview("")} className="text-[14px] underline underline-offset-4">Close</button>
            </div>
            <div className="relative h-[min(70vh,650px)] w-full">
              <Image src={BIND_IMAGE[bindingPreview] || BIND_IMAGE.hardbound} alt={`${bindingLabels[bindingPreview]} example`} fill sizes="(max-width: 640px) 100vw, 600px" className="object-contain" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Magnifier for real photos: hover zooms ~2x around the cursor on mouse/pen pointers,
// a tap toggles zoom on touch. Motion is dropped for prefers-reduced-motion users.
function ZoomFrame({ children }) {
  const [zoom, setZoom] = useState({ on: false, x: 50, y: 50 });
  const point = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)),
      y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)),
    };
  };
  const hover = (e) => {
    if (e.pointerType !== "touch") setZoom({ on: true, ...point(e) });
  };
  return (
    <div
      className={`relative h-full w-full overflow-hidden ${zoom.on ? "cursor-zoom-out" : "cursor-zoom-in"}`}
      onPointerEnter={hover}
      onPointerMove={hover}
      onPointerLeave={(e) => {
        if (e.pointerType !== "touch") setZoom((z) => ({ ...z, on: false }));
      }}
      onPointerUp={(e) => {
        if (e.pointerType !== "touch") return;
        const p = point(e);
        setZoom((z) => ({ on: !z.on, ...p }));
      }}
    >
      <div
        className="absolute inset-0 grid place-items-center transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: zoom.on ? "scale(2)" : "scale(1)", transformOrigin: `${zoom.x}% ${zoom.y}%` }}
      >
        {children}
      </div>
    </div>
  );
}
