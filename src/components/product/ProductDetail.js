"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import BookPreview from "@/components/home/BookPreview";
import CustomPreview from "@/components/product/CustomPreview";
import { orderText } from "@/lib/orderText";
import { addToBag, openBag, prepareBuyNow } from "@/components/cart/bag";
import CustomisePanel from "@/components/product/CustomisePanel";
import DeliveryFeesDialog, { DELIVERY_FROM } from "@/components/product/DeliveryFeesDialog";
import { ADD_ONS, BINDINGS, FOIL_COLOURS, PROCESSING_TIME, SPIRAL_COLOURS } from "@/config/pricing";
import { site } from "@/lib/site";
import { uploadCustomerDesign } from "@/lib/customer-design-upload";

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
const BIND_LABEL = { hardbound: "Hardbound", spiral: "Spiral bound" };
const BIND_NOTE = {
  hardbound: "Sewn into the cover, so the book stays in one piece.",
  spiral: "Opens flat, and the pages turn on a wire.",
};
const BIND_IMAGE = {
  hardbound: "/images/products/bindings/blank-hardbound-cover.jpeg",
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
const foiling = ADD_ONS.find((a) => a.slug === "custom-foiling");

const optionCard = (on) =>
  `flex cursor-pointer items-start justify-between gap-4 border px-3.5 py-3 transition-colors duration-300 ${
    on ? "border-[#111] bg-[#F7F5F0]" : "border-[#E4E0D6] bg-white hover:border-[#b9b3a6]"
  }`;
const choiceLabel =
  "mb-3 flex w-full items-baseline gap-1 text-[14px] font-normal text-[#111]";
const sideCta =
  "flex h-8 w-full items-center rounded-full justify-center gap-2 border border-[#D6D2C4] px-3 font-glacial text-[14px] font-normal tracking-[-0.015em] whitespace-nowrap text-head transition-colors duration-300 hover:bg-[#F4EFE6]";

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
export default function ProductDetail({ product, breadcrumb, children }) {
  const router = useRouter();
  const covers = product.coverTypes?.length
    ? product.coverTypes
    : ["hardcover"];
  const coverDesigns = product.covers ?? [];
  const bindings = [
    ...new Set(
      (product.bindings?.length ? product.bindings : BINDINGS.map((b) => b.value)).map((b) =>
        typeof b === "string" ? b : b.binding ?? b.id,
      ),
    ),
  ].sort((a, b) => (a === "hardbound" ? -1 : b === "hardbound" ? 1 : 0));
  const pages = product.innerPages ?? [];
  const layouts = product.layouts?.length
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
  const [coverId, setCoverId] = useState(coverDesigns[0]?.id ?? "");
  const [binding, setBinding] = useState(
    bindings.includes("hardbound") ? "hardbound" : bindings[0],
  );
  const spiralColours = product.spiralColours?.length ? product.spiralColours : SPIRAL_COLOURS.map((item) => item.value);
  const [spiralColour, setSpiralColour] = useState(spiralColours.includes("black") ? "black" : spiralColours[0]);
  const [innerPage, setInnerPage] = useState(pages[0]?.value ?? "");
  const [layoutValue, setLayoutValue] = useState(layouts[0].value);
  const colourList = product.colours?.length ? product.colours : [];
  const [colour, setColour] = useState(colourList[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const [shown, setShown] = useState(0);
  const [showAllCovers, setShowAllCovers] = useState(false);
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
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [showVariantsCoach, setShowVariantsCoach] = useState(true);
  const variantsCoachRef = useRef(null);
  const [barOn, setBarOn] = useState(false);
  const ctaRef = useRef(null);

  useEffect(() => {
    const hint = variantsCoachRef.current;
    if (!showVariantsCoach || !hint) return;
    let timer;
    // Give visitors ten seconds from when the hint first enters view.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      timer = window.setTimeout(() => setShowVariantsCoach(false), 10000);
      observer.disconnect();
    });
    observer.observe(hint);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [showVariantsCoach]);

  const openVariants = () => {
    setVariantsOpen((open) => !open);
    setShowVariantsCoach(false);
  };

  // Sticky bar appears once the main CTA block has scrolled up out of view
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) =>
      setBarOn(!e.isIntersecting && e.boundingClientRect.top < 0),
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const layout = layouts.find((l) => l.value === layoutValue) ?? layouts[0];
  // TODO: confirm binding prices with the client. Hardbound and spiral bound currently cost the same.
  const bindingPrice =
    layout[`${cover}Price`] ??
    product.prices[cover] ??
    product.prices.hardcover;
  const chosenCover =
    coverDesigns.find((c) => c.id === coverId) ?? coverDesigns[0];
  const selectedPage = pages.find((p) => p.value === innerPage);
  const price = bindingPrice + (ownDesignUrl ? product.ownDesignPrice || 0 : chosenCover?.price || 0) + (selectedPage?.priceAdd || selectedPage?.price || 0);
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
    ownDesign ? `Own design: ${ownDesign}` : chosenCover?.name,
    COVER_LABEL[cover],
    BIND_LABEL[binding] || binding,
    binding === "spiral" ? `${spiralColour} spiral` : null,
    pageLabel,
    colourName,
  ]
    .filter(Boolean)
    .join(", ");
  const line = product.description || product.shortDescription;

  const lineItem = () => ({
    key: `${product.slug}-${layout.value}-${ownDesignUrl || ownDesign || chosenCover?.id || "cover"}-${cover}-${binding}-${binding === "spiral" ? spiralColour : ""}-${innerPage || "pages"}-${selectedColour?.id || ""}`,
    title: product.name,
    opts,
    price,
    img: chosenCover?.image ?? product.images?.[0]?.url,
    config: {
      sku: product.sku || product.slug,
      layout: layout.value,
      layoutLabel: layout.label,
      coverId: chosenCover?.id || "",
      coverType: cover,
      cover: ownDesign || chosenCover?.name || "",
      bindingId: `${cover}-${binding}`,
      binding: `${COVER_LABEL[cover]} ${BIND_LABEL[binding] || binding}`,
      spiralColour: binding === "spiral" ? spiralColour : "",
      pageId: innerPage || "",
      pages: pageLabel || "",
      colour: colourName,
      file: ownDesign || "",
      ownDesignUrl,
    },
    // Checkout uses this display snapshot to let customers revise Mongo-backed
    // products after Purchase now. The order API always re-prices from MongoDB.
    checkoutProduct: {
      slug: product.slug,
      sku: product.sku || product.slug,
      name: product.name,
      type: product.type,
      allowOwnDesign: product.allowOwnDesign !== false,
      ownDesignPrice: product.ownDesignPrice || 0,
      personalisationPrice: product.personalisationPrice || 0,
      covers: product.covers || [],
      colours: product.colours || [],
      bindings: product.bindings || [],
      pages: product.pages || [],
      addons: product.addons || [],
      images: product.images || [],
      preview: product.preview || null,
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
      setDesignUploadError(error instanceof Error ? error.message : "The PDF could not be uploaded.");
    } finally {
      setUploadingDesign(false);
      input.value = "";
    }
  };
  const addToCart = () => {
    if (uploadingDesign) return;
    const item = lineItem();
    for (let i = 0; i < qty; i++) addToBag(item);
    openBag();
  };
  // This product only. The saved bag is not changed.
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
    cover: ownDesign || chosenCover?.name,
    binding: `${COVER_LABEL[cover] || cover} ${BIND_LABEL[binding] || binding}${binding === "spiral" ? `, ${spiralColour} wire` : ""}`,
    colour: colourName,
    pages: pageLabel,
    personalisation: custom?.personalisation || "None",
    addons: custom?.addons || "None",
    total: (price + (custom?.extras || 0)) * qty,
  });
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}`;

  // Gallery: live cover, inside view, then catalogue images
  const preview = {
    colour: selectedColour?.hex || colour,
    design: chosenCover?.id || product.design,
    layoutLabel: layout.label,
    cover,
    binding,
    spiralColour,
  };
  const spiral = String(binding || "").toLowerCase().includes("spiral");
  const coverPhoto = chosenCover && spiral
    ? {
        // a flat photo can't show the binding, so draw it on the board with the coil
        key: `design-${chosenCover.id}-spiral`,
        label: chosenCover.name,
        render: () => <CustomPreview designImage={chosenCover.image} binding={binding} spiralColour={spiralColour} bare />,
      }
    : chosenCover
    ? {
        key: `design-${chosenCover.id}`,
        zoom: true,
        label: chosenCover.name,
        render: (cls, big) => (
          <Image
            src={chosenCover.image}
            alt={chosenCover.name}
            fill
            priority={big}
            sizes={big ? "(min-width: 1000px) 62vw, 100vw" : "80px"}
            className="object-contain object-center"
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
      key: "inside",
      label: "Inside pages",
      render: (cls) => (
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
            src={img.url}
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
    chosenCover?.name,
    BIND_LABEL[binding] || binding,
    binding === "spiral" ? `${spiralColour} wire` : null,
    pageLabel,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      {/* Aesop-style sticky product bar */}
      <div
        aria-hidden={!barOn}
        inert={!barOn}
        className={`fixed inset-x-0 top-0 z-[60] border-b border-[#D6D2C4] bg-[#FFFEF2] transition-[translate,opacity] duration-500 ease-smooth ${
          barOn
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-full opacity-0"
        }`}
      >
        <div className="mx-auto flex h-[64px] max-w-[1280px] items-center gap-3 px-3 sm:h-[76px] sm:gap-5 md:px-[calc(var(--spacing-inset)+var(--spacing-fp))]">
          <span className="relative grid size-10 shrink-0 place-items-center sm:size-12">
            <BookPreview {...preview} className="w-[80%]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-normal text-head sm:text-[16px]">
              {product.name}
            </p>
            {barLine && (
              <p className="truncate text-[13px] font-normal text-mid">
                {barLine}
              </p>
            )}
          </div>
          {covers.length > 1 && (
            <label className="relative hidden shrink-0 sm:block">
              <span className="absolute -top-2 left-3 bg-[#FFFEF2] px-1 text-[12px] leading-4 font-normal text-mid">
                Cover
              </span>
              <select
                value={cover}
                onChange={(e) => setCover(e.target.value)}
                className="h-12 w-[200px] rounded-none border border-[#BDB6A6] bg-transparent px-3 text-[15px] font-normal text-head lg:w-[220px]"
              >
                {covers.map((c) => (
                  <option key={c} value={c}>
                    {COVER_LABEL[c]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            onClick={purchaseNow}
            className="inline-flex h-10 shrink-0 items-center gap-2 bg-brand-navy px-3 text-[13px] font-medium whitespace-nowrap text-cream tabular-nums transition-opacity duration-300 hover:opacity-90 sm:h-11 sm:px-4 sm:text-[14px]"
          >
            <span className="hidden sm:inline">{rs(price)} </span>Purchase now
            <CardBadges id="bar-cards" className="hidden sm:inline-flex" />
          </button>
        </div>
      </div>

      {breadcrumb && <div className="mb-8">{breadcrumb}</div>}
      <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.85fr)] lg:items-start lg:gap-x-12 xl:gap-x-16">
        {/* Title and options share one column so the choices sit under the price */}
        <div className="contents lg:col-start-2 lg:flex lg:min-w-0 lg:flex-col">
          <div className="order-1 min-w-0 lg:order-none">
            <h1
              id="product-title"
              className="font-montreal text-[30px] leading-[1] font-normal tracking-[-0.015em]"
              style={{ color: "#333333" }}
            >
              {product.name}
            </h1>
            <p
              className="mt-1 font-montreal text-[24px] font-normal lg:mt-2"
              style={{ color: "#333333" }}
              aria-live="polite"
            >
              {rs(price)}
            </p>
            {line && (
              <div className="mt-4 max-w-[34rem] space-y-3 text-[13px] sm:text-[14px] font-sans leading-[1.7] font-normal text-mid">
                {line.split(/\n\n+/).map((paragraph) => (
                  <p key={paragraph.slice(0, 32)}>{paragraph}</p>
                ))}
              </div>
            )}
          </div>

          {/* Options and CTAs */}
          <section
            aria-label="Choose your options"
            className="order-3 mt-8 min-w-0 lg:order-none lg:mt-8"
          >
            <div className="border-y border-[#E4E0D6]">
              <button
                type="button"
                aria-expanded={variantsOpen}
                aria-controls="product-variants"
                onClick={openVariants}
                className={`group relative flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors duration-300 motion-reduce:transition-none ${variantsOpen ? "" : "animate-[variant-attention_3s_ease-in-out_2] motion-reduce:animate-none"}`}
              >
                <span className="min-w-0">
                  <span className="block text-[15px] font-normal text-[#111]">Choose variants</span>
                  <span className="mt-1 block truncate text-[13px] font-normal text-mid">
                    {[layouts.length > 1 ? layout.label : null, chosenCover?.name, COVER_LABEL[cover], BIND_LABEL[binding] || binding, pageLabel, colourName].filter(Boolean).join(", ")}
                  </span>
                </span>
                <span aria-hidden="true" className={`inline-block text-[20px] leading-none text-mid transition-transform duration-500 ease-smooth group-hover:text-brand-teal-dark ${variantsOpen ? "rotate-45" : "animate-[variant-nudge_2.6s_ease-in-out_3] motion-reduce:animate-none"}`}>+</span>
                {showVariantsCoach && !variantsOpen && (
                  <span ref={variantsCoachRef} className="pointer-events-none absolute bottom-full right-0 z-10 mb-2 inline-flex max-w-full items-center gap-2 rounded-sm bg-black px-3 py-2 font-montreal text-[12px] leading-snug text-white animate-[coach-in_450ms_ease-out_both] motion-reduce:animate-none">
                    <span aria-hidden="true" className="text-[19px] leading-none animate-[coach-bounce_1.5s_ease-in-out_infinite] motion-reduce:animate-none">👇🏼</span>
                    Click to choose options
                  </span>
                )}
              </button>
              <div
                id="product-variants"
                className={`grid transition-[grid-template-rows,opacity] duration-500 ease-smooth ${variantsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
              >
                <div className="overflow-hidden">
                  <div className="flex flex-col gap-6 pt-1 pb-5">
            {layouts.length > 1 && (
              <fieldset>
                <legend className={choiceLabel}>Layout</legend>
                <div className="grid gap-2">
                  {layouts.map((l) => (
                    <label key={l.value} className={optionCard(layoutValue === l.value)}>
                      <input type="radio" name="layout" value={l.value} checked={layoutValue === l.value} onChange={() => setLayoutValue(l.value)} className="sr-only" />
                      <span>
                        <span className="block text-[15px] font-normal text-[#111]">{l.label}</span>
                        {LAYOUT_NOTE[l.value] && <span className="mt-0.5 block text-[12px] leading-snug font-normal text-mid">{LAYOUT_NOTE[l.value]}</span>}
                      </span>
                      <span className="shrink-0 text-right text-[13px] font-normal text-[#111] tabular-nums">{rs(l[`${cover}Price`] ?? l.hardcoverPrice)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {coverDesigns.length > 0 && (
              <fieldset className="mb-6">
                <legend className={choiceLabel}>
                  <span>Cover design</span>
                  <span className="text-[13px] font-normal text-mid">
                    {chosenCover?.name}
                  </span>
                </legend>
                <div
                  className="flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label="Cover design"
                >
                  {coverDesigns.slice(0, showAllCovers ? undefined : 8).map((c) => {
                    const on = chosenCover?.id === c.id;
                    return (
                      <label
                        key={c.id}
                        className={`w-[88px] cursor-pointer border bg-[#F7F5F0] p-1.5 ${on ? "border-[#111]" : "border-[#E4E0D6]"}`}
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
                            src={c.image}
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
                {coverDesigns.length > 8 && (
                  <button type="button" onClick={() => setShowAllCovers((value) => !value)} className="mt-3 text-[13px] underline underline-offset-4 hover:text-brand-teal-dark">
                    {showAllCovers ? "Show fewer designs" : `Show all ${coverDesigns.length} designs`}
                  </button>
                )}
              </fieldset>
            )}

            {product.allowOwnDesign !== false && <fieldset className="mb-6">
              <legend className={choiceLabel}>Use your own cover</legend>
              <p className="mt-1 text-[12px] font-normal leading-snug text-mid">Upload a print-ready PDF, up to 10 MB.{product.ownDesignPrice > 0 ? ` ${rs(product.ownDesignPrice)} per book.` : ""}</p>
              <label className={`mt-2 inline-flex ${uploadingDesign ? "cursor-wait opacity-60" : "cursor-pointer"} border-b border-[#111] pb-0.5 text-[13px] font-normal text-[#111]`}>
                {uploadingDesign ? "Uploading your PDF…" : ownDesign ? "Replace your design" : "Upload your design"}
                <input type="file" accept="application/pdf,.pdf" disabled={uploadingDesign} className="sr-only" onChange={uploadOwnDesign} />
              </label>
              {designUploadError && <p role="alert" className="mt-2 text-[12px] text-[#a33]">{designUploadError}</p>}
              {ownDesign && <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-mid"><span className="break-all">{ownDesign} · uploaded</span><button type="button" onClick={() => { setOwnDesign(""); setOwnDesignUrl(""); }} className="underline underline-offset-2">Remove</button></div>}
            </fieldset>}

            <fieldset>
              <legend className={choiceLabel}>
                <span>Cover: </span>
                <span className="text-[13px] font-medium text-mid/70">
                  {COVER_LABEL[cover]}
                </span>
              </legend>
              <div className="grid gap-2">
                {covers.map((c) => {
                  const next = layout[`${c}Price`] ?? product.prices[c] ?? price;
                  return (
                    <label key={c} className={`relative ${optionCard(cover === c)}`}>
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
                        <span className="block text-[15px] font-normal text-[#111]">{COVER_LABEL[c]}</span>
                        <span className="mt-0.5 block text-[12px] leading-snug font-normal text-mid">{COVER_NOTE[c]}</span>
                      </span>
                      <span className="shrink-0 text-right text-[13px] font-normal text-[#111] tabular-nums">{rs(next)}</span>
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
                  <span className="text-[13px] font-medium text-mid/70">
                    {BIND_LABEL[binding] || binding}
                  </span>
                </legend>
                <div className="grid gap-2">
                  {bindings.map((b) => (
                    <div key={b} className="border border-[#E4E0D6] bg-white">
                    <label className={`${optionCard(binding === b)} border-0`}>
                      <input
                        type="radio"
                        name="binding"
                        value={b}
                        checked={binding === b}
                        onChange={() => setBinding(b)}
                        className="sr-only"
                      />
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="relative block h-16 w-12 shrink-0 overflow-hidden bg-[#f3f1ec]">
                          <Image src={BIND_IMAGE[b]} alt="" fill sizes="48px" className="object-cover" />
                        </span>
                        <span>
                        <span className="block text-[15px] font-normal text-[#111]">{BIND_LABEL[b] || b}</span>
                        {BIND_NOTE[b] && <span className="mt-0.5 block text-[12px] leading-snug font-normal text-mid">{BIND_NOTE[b]}</span>}
                        </span>
                      </span>
                    </label>
                    <button type="button" onClick={() => setBindingPreview(b)} className="ml-[4.25rem] mb-3 text-left text-[12px] text-[#111] underline underline-offset-4 hover:text-brand-teal-dark">
                      View {BIND_LABEL[b]?.toLowerCase() || b} image
                    </button>
                    </div>
                  ))}
                </div>
              </fieldset>
            )}

            {binding === "spiral" && spiralColours.length > 0 && (
              <fieldset className="mt-6">
                <legend className={choiceLabel}>
                  <span>Spiral colour:</span>
                  <span className="text-[13px] font-medium text-mid/70 capitalize">{spiralColour}</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {spiralColours.map((value) => {
                    const label = SPIRAL_COLOURS.find((item) => item.value === value)?.label || value;
                    return <label key={value} className="cursor-pointer"><input type="radio" name="spiral-colour" value={value} checked={spiralColour === value} onChange={() => setSpiralColour(value)} className="peer sr-only" /><span className="inline-flex h-9 items-center gap-2 rounded-full border border-[#E4E0D6] bg-white px-3 text-[13px] capitalize transition-colors peer-checked:border-[#111] peer-checked:bg-[#F7F5F0] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#111]"><span aria-hidden="true" className={`size-3 rounded-full border ${value === "white" ? "border-neutral-300 bg-white" : "border-black bg-black"}`} />{label}</span></label>;
                  })}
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
                  {pages.map((p) => (
                    <label key={p.value} className={optionCard(innerPage === p.value)}>
                      <input
                        type="radio"
                        name="inner-pages"
                        value={p.value}
                        checked={innerPage === p.value}
                        onChange={() => setInnerPage(p.value)}
                        className="sr-only"
                      />
                      <span>
                        <span className="block text-[15px] font-normal text-[#111]">{p.label}</span>
                        {PAGE_NOTE[p.value] && <span className="mt-0.5 block text-[12px] leading-snug font-normal text-mid">{PAGE_NOTE[p.value]}</span>}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {allowsColour && <fieldset className="mt-6">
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

            <div className="mt-6 flex items-center gap-4">
              <span className="text-[12px] font-normal text-mid">Quantity</span>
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
            {qty >= 10 && (
              <a href={waHref} className="mt-3 block text-[13px] font-normal text-[#111] underline">
                Buying 10 or more? Contact us for bulk pricing
              </a>
            )}

            <div ref={ctaRef} className="mt-5 grid gap-2.5">
              <button
                type="button"
                onClick={addToCart}
                disabled={uploadingDesign}
                className="flex h-9 w-full items-center justify-center rounded-full bg-brand-navy px-3 font-glacial text-[13px] font-normal tracking-[-0.015em] text-cream transition-opacity duration-300 hover:opacity-90"
              >
                Add to cart
              </button>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${sideCta} px-2`}
                >
                  <WhatsAppLogo />
                  <span>Order on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const url = new URL(window.location.href);
                    if (url.searchParams.get("customise") !== "1") {
                      url.searchParams.set("customise", "1");
                      window.history.pushState(null, "", url);
                    }
                    window.dispatchEvent(new Event("customise:open"));
                  }}
                  className={`${sideCta} px-2`}
                >
                  <CustomiseMark />
                  <span>Customise this</span>
                </button>
              </div>
            </div>

            {/* Info band, like Aesop's promotion strip */}
            <div className="mt-3 bg-[#EBE8DC] px-4 py-3 text-[13px] leading-[1.5] font-normal text-head">
              <p>Delivery from {rs(DELIVERY_FROM)}. Processing: {PROCESSING_TIME}.</p>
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

            {/* Detail row with a small image, like Aesop's sample service row */}
            <div className="mt-8 flex gap-4">
              <span className="relative block size-14 shrink-0 bg-[#F4F1E8]">
                <Image
                  src="/images/categories/personalised.webp"
                  alt=""
                  fill
                  sizes="56px"
                  className="object-contain p-1.5"
                />
              </span>
              <div>
                <p className="text-[14px] font-medium text-head">
                  Your name in foil
                </p>
                <p className="mt-1 text-[13px] leading-[1.55] font-normal text-mid">
                  {FOIL_COLOURS.join(", ")} foil
                  {foiling ? `, ${rs(foiling.price)}` : ""}. Add it when you
                  customise.
                </p>
              </div>
            </div>
          </section>
        </div>

        <section
          aria-label={`${product.name} images`}
          className="order-2 mt-8 flex min-w-0 flex-col lg:sticky lg:top-[max(5.5rem,calc(50vh-340px))] lg:order-none lg:col-start-1 lg:row-start-1 lg:mt-0 lg:self-start"
        >
          <div className="relative mx-auto h-[min(68vh,520px)] w-full max-w-[380px]">
            <div className="absolute inset-0 grid place-items-center">
              {current.zoom ? (
                <ZoomFrame key={current.key}>{current.render("h-[92%] w-auto", true)}</ZoomFrame>
              ) : (
                current.render("h-[92%] w-auto", true)
              )}
            </div>
          </div>
          <div
            className="mt-3 flex gap-3 overflow-x-auto py-1 [scrollbar-width:none] w-full items-center justify-center"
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
                className={`relative grid size-[104px] shrink-0 place-items-center overflow-hidden border-2 bg-[#F3EFE6] transition-[background-color,border-color] duration-300 ease-smooth sm:size-[120px] ${
                  i === shown
                    ? "border-head bg-[#EBE6DC]"
                    : "border-transparent hover:border-[#D6D2C4] hover:bg-[#E8E2D6]"
                }`}
              >
                {g.render("w-[70%]", false)}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Tabbed details, full width under a hairline */}
      <div className="mt-[clamp(56px,7vw,96px)] -mx-3 border-t border-[#D6D2C4] px-3 pt-[clamp(32px,4vw,56px)] md:mx-[calc((var(--spacing-inset)+var(--spacing-fp))*-1)] md:px-[calc(var(--spacing-inset)+var(--spacing-fp))]">
        {children}
      </div>
      <CustomisePanel
        product={product}
        qty={qty}
        selection={{ coverId, colourId: selectedColour?.id || "", cover, binding, spiralColour, innerPage, layout: layout.value, layoutLabel: layout.label, price: bindingPrice, file: ownDesign, ownDesignUrl }}
        onSelect={(next) => {
          if (Object.hasOwn(next, "file")) { setOwnDesign(next.file); setOwnDesignUrl(next.ownDesignUrl || ""); }
          if (next.coverId) setCoverId(next.coverId);
          // show the chosen cover in the main gallery
          if (next.coverId || next.binding) setShown(0);
          if (next.colourId) setColour(next.colourId);
          if (next.cover) setCover(next.cover);
          if (next.binding) setBinding(next.binding);
        }}
        onPageChange={setInnerPage}
      />
      {bindingPreview && (
        <div role="dialog" aria-modal="true" aria-label={`${BIND_LABEL[bindingPreview]} image`} className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4" onClick={() => setBindingPreview("")}>
          <div className="relative w-full max-w-[600px] bg-[#f7f5f0] p-4 sm:p-6" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 className="font-montreal text-[17px]">{BIND_LABEL[bindingPreview]}</h2>
              <button type="button" autoFocus onClick={() => setBindingPreview("")} className="text-[14px] underline underline-offset-4">Close</button>
            </div>
            <div className="relative h-[min(70vh,650px)] w-full">
              <Image src={BIND_IMAGE[bindingPreview]} alt={`${BIND_LABEL[bindingPreview]} example`} fill sizes="(max-width: 640px) 100vw, 600px" className="object-contain" />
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
