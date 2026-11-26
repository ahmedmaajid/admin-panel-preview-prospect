// "use client";

// import Link from "next/link";
// import Image from "next/image";
// import { usePathname } from "next/navigation";
// import { useCallback, useEffect, useRef, useState } from "react";
// import MobileMenu from "./MobileMenu";
// import { OPEN_MENU_EVENT } from "./OpenMenuButton";
// import CartDrawer from "@/components/cart/CartDrawer";
// import SearchOverlay from "./SearchOverlay";
// import { OPEN_SEARCH_EVENT } from "./OpenSearchButton";
// import {
//   BagCount,
//   OPEN_BAG_EVENT,
//   openBag,
//   useBagBump,
// } from "@/components/cart/bag";
// import { mainNav, howToOrder, site } from "@/lib/site";

// // Fixed top bar. It stays hidden over the home hero, which has its own links,
// // then remains on screen for the rest of the page.
// export default function Navbar() {
//   const bagBump = useBagBump(); // replays the bag pop animation on every add
//   const pathname = usePathname();
//   const checkout = pathname.startsWith("/checkout");
//   const headerRef = useRef(null);
//   const menuOpenRef = useRef(false);

//   const [menuOpen, setMenuOpen] = useState(false);
//   const [ready, setReady] = useState(false); // true once we have measured the page
//   const [overHero, setOverHero] = useState(false);
//   const [scrolled, setScrolled] = useState(false);
//   const [away, setAway] = useState(false);
//   const lastY = useRef(0);
//   const [searchOpen, setSearchOpen] = useState(false);
//   const [shopOpen, setShopOpen] = useState(false);
//   const shopTimer = useRef(null);
//   const closeSearch = useCallback(() => setSearchOpen(false), []);
//   const showShop = () => {
//     clearTimeout(shopTimer.current);
//     setShopOpen(true);
//   };
//   const hideShop = () => {
//     shopTimer.current = setTimeout(() => setShopOpen(false), 140);
//   };
//   const topLinks = [
//     { label: "About", href: "/about" },
//     { label: "Corporate Gifting", href: "/corporate" },
//   ];

//   const openMenu = () => setMenuOpen(true);
//   const closeMenu = () => setMenuOpen(false);

//   // Scroll states
//   useEffect(() => {
//     const hero = document.querySelector("[data-hero], [data-legal-hero]");
//     let ticking = false;

//     const update = () => {
//       const y = window.scrollY;
//       const navHeight = headerRef.current?.offsetHeight ?? 0;
//       const over = hero ? y < hero.offsetHeight - navHeight : false;

//       setOverHero(over);
//       setScrolled(!over && y > 12);
//       const delta = y - lastY.current;
//       if (menuOpenRef.current || y < 8) setAway(false);
//       else if (delta > 4) setAway(true);
//       else if (delta < -1) setAway(false);
//       lastY.current = y;
//       ticking = false;
//     };

//     const onScroll = () => {
//       if (ticking) return;
//       ticking = true;
//       requestAnimationFrame(update);
//     };

//     const first = requestAnimationFrame(() => {
//       update();
//       setReady(true);
//     });
//     window.addEventListener("scroll", onScroll, { passive: true });
//     return () => {
//       cancelAnimationFrame(first);
//       window.removeEventListener("scroll", onScroll);
//     };
//   }, [pathname]);

//   // Let other components (e.g. the hero "Menu" button) open the menu
//   useEffect(() => {
//     const open = () => setMenuOpen(true);
//     const onBag = () => setMenuOpen(false);
//     const onSearch = () => {
//       setMenuOpen(false);
//       setSearchOpen(true);
//     };
//     window.addEventListener(OPEN_MENU_EVENT, open);
//     window.addEventListener(OPEN_BAG_EVENT, onBag);
//     window.addEventListener(OPEN_SEARCH_EVENT, onSearch);
//     return () => {
//       window.removeEventListener(OPEN_MENU_EVENT, open);
//       window.removeEventListener(OPEN_BAG_EVENT, onBag);
//       window.removeEventListener(OPEN_SEARCH_EVENT, onSearch);
//     };
//   }, []);

//   // While the menu is open: lock page scroll and close on Escape
//   useEffect(() => {
//     menuOpenRef.current = menuOpen;
//     document.documentElement.classList.toggle("menu-open", menuOpen);
//     if (!menuOpen) return;

//     const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
//     window.addEventListener("keydown", onKey);
//     return () => window.removeEventListener("keydown", onKey);
//   }, [menuOpen]);

//   // Pick the header look for the current state
//   let state = "";
//   if (menuOpen) state = "bg-transparent";
//   else if (overHero) state = "pointer-events-none invisible opacity-0";
//   else if (away && !searchOpen) state = `${scrolled ? "bg-[#f6f3ee]" : "bg-bg"} -translate-y-full`;
//   else if (scrolled) state = "bg-[#f6f3ee]";

//   return (
//     <>
//       {!checkout && <header
//         ref={headerRef}
//         data-nav=""
//         data-ready={ready ? "" : undefined}
//         className={`font-montreal fixed inset-x-0 top-0 z-50 grid h-11 grid-cols-[1fr_auto_1fr] items-center px-pad text-[14px] text-ink transition-[translate,background-color,box-shadow,opacity,visibility] duration-[550ms,300ms,450ms,350ms,350ms] ease-smooth lg:h-12 lg:grid-cols-[auto_1fr_auto] lg:gap-10 ${state}`}
//       >
//         {/* Menu / Close toggle (phones and tablets) */}
//         <button
//           type="button"
//           onClick={menuOpen ? closeMenu : openMenu}
//           aria-expanded={menuOpen}
//           aria-controls="menu"
//           aria-label={menuOpen ? "Close menu" : "Open menu"}
//           className="relative justify-self-start py-2.5 text-[14px] font-medium text-ink lg:hidden"
//         >
//           <span
//             className={`inline-block transition-[opacity,translate] duration-350 ease-smooth ${
//               menuOpen ? "-translate-y-1.5 opacity-0" : ""
//             }`}
//           >
//             Menu
//           </span>
//           <span
//             className={`absolute left-0 transition-[opacity,translate] duration-350 ease-smooth ${
//               menuOpen
//                 ? "translate-y-0 opacity-100"
//                 : "translate-y-1.5 opacity-0"
//             }`}
//           >
//             Close
//           </span>
//         </button>

//         <Link
//           href="/"
//           onClick={closeMenu}
//           aria-label="Colour Press home"
//           className="col-start-2 lg:col-start-1"
//         >
//           <Image
//             src={site.logo}
//             alt="Colour Press"
//             width={84}
//             height={65}
//             priority
//             className="h-7 w-auto"
//             style={{ height: 28, width: "auto" }}
//           />
//         </Link>

//         {/* Desktop links */}
//         <nav
//           aria-label="Primary"
//           className="hidden justify-center gap-[34px] text-[14px] font-normal text-ink lg:flex"
//         >
//           <Link
//             href="/shop"
//             className="relative py-3 font-medium"
//             aria-expanded={shopOpen}
//             onMouseEnter={showShop}
//             onMouseLeave={hideShop}
//             onFocus={showShop}
//           >
//             Shop
//           </Link>
//           {topLinks.map((item) => (
//             <Link key={item.label} href={item.href} className="py-3 font-medium" onMouseEnter={hideShop}>
//               {item.label}
//             </Link>
//           ))}
//         </nav>

//         <div className="-mr-[9px] flex items-center gap-0.5 justify-self-end text-ink">
//           <Link
//             href={howToOrder.href}
//             className="relative mr-3.5 hidden text-[14px] font-medium transition-colors duration-300 lg:inline"
//           >
//             {howToOrder.label}
//           </Link>
//           <button
//             type="button"
//             aria-label="Search"
//             aria-haspopup="dialog"
//             onClick={() => {
//               setMenuOpen(false);
//               setSearchOpen(true);
//             }}
//             className="relative inline-flex h-10 items-center gap-1.5 px-2 text-[14px] font-medium"
//           >
//             <span className="hidden lg:inline">Search</span>
//             <svg
//               viewBox="0 0 24 24"
//               className="block size-[22px]"
//               fill="none"
//               stroke="currentColor"
//               strokeWidth="1.5"
//               strokeLinecap="round"
//               strokeLinejoin="round"
//               aria-hidden="true"
//             >
//               <circle cx="11" cy="11" r="7" />
//               <path d="m20 20-3.5-3.5" />
//             </svg>
//           </button>
//           <button
//             type="button"
//             onClick={openBag}
//             aria-controls="cart"
//             className="relative inline-grid size-10 place-items-center rounded-full"
//           >
//             <span className="sr-only">Open bag, items:</span>
//             {/* Little dot drops into the bag, then the bag and badge pop */}
//             {bagBump > 0 && (
//               <span
//                 key={`drop-${bagBump}`}
//                 aria-hidden="true"
//                 className="bag-drop absolute top-0 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-foil"
//               />
//             )}
//             <svg
//               key={`bag-${bagBump}`}
//               viewBox="0 0 24 24"
//               className={`block size-[22px] ${bagBump > 0 ? "bag-pop" : ""}`}
//               fill="none"
//               stroke="currentColor"
//               strokeWidth="1.5"
//               strokeLinecap="round"
//               strokeLinejoin="round"
//               aria-hidden="true"
//             >
//               <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
//               <path d="M3 6h18" />
//               <path d="M16 10a4 4 0 0 1-8 0" />
//             </svg>
//             <span
//               key={`badge-${bagBump}`}
//               className={`absolute top-1 right-0.5 h-4 min-w-4 rounded-full ${bagBump > 0 ? "badge-pop bg-ink text-bg" : "bg-tint text-mid"} px-1 text-center text-[10.5px] leading-4 font-medium tabular-nums shadow-[0_0_0_2px_var(--color-bg)]`}
//             >
//               <BagCount />
//             </span>
//           </button>
//         </div>
//       </header>}

//       {!checkout && shopOpen && (
//         <div
//           className="fixed inset-x-0 top-12 z-40 hidden bg-bg px-pad pt-6 pb-8 lg:block"
//           onMouseEnter={showShop}
//           onMouseLeave={hideShop}
//         >
//           <div className="grid grid-cols-[minmax(160px,220px)_1fr] gap-6">
//             <nav aria-label="Shop" className="flex flex-col  text-[15px] font-normal text-ink">
//               {mainNav.map((item) => (
//                 <Link key={item.href} href={item.href} onClick={() => setShopOpen(false)}>
//                   {item.label}
//                 </Link>
//               ))}
//               <Link href="/shop" onClick={() => setShopOpen(false)} className="mt-3">
//                 Shop all
//               </Link>
//             </nav>
//             <div className="grid grid-cols-2 gap-3">
//               <Link href="/shop/planners" onClick={() => setShopOpen(false)} className="block">
//                 <span className="relative block aspect-[4/3] overflow-hidden bg-[#f3f1ec]">
//                   <Image src="/images/home/hero.webp" alt="" fill className="object-cover" sizes="40vw" />
//                 </span>
//                 <span className="mt-2 block text-[14px] font-normal">2027 Year Planners</span>
//               </Link>
//               <Link href="/about" onClick={() => setShopOpen(false)} className="block">
//                 <span className="relative block aspect-[4/3] overflow-hidden bg-[#f3f1ec]">
//                   <Image src="/images/home/gift-banner.jpg" alt="" fill className="object-cover" sizes="40vw" />
//                 </span>
//                 <span className="mt-2 block text-[14px] font-normal">About</span>
//               </Link>
//             </div>
//           </div>
//         </div>
//       )}

//       {!checkout && <MobileMenu key={menuOpen ? "open" : "closed"} open={menuOpen} onNavigate={closeMenu} />}
//       <CartDrawer />
//       {!checkout && <SearchOverlay open={searchOpen} onClose={closeSearch} />}
//     </>
//   );
// }
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import MobileMenu from "./MobileMenu";
import { OPEN_MENU_EVENT } from "./OpenMenuButton";
import CartDrawer from "@/components/cart/CartDrawer";
import SearchOverlay from "./SearchOverlay";
import { OPEN_SEARCH_EVENT } from "./OpenSearchButton";
import {
  BagCount,
  OPEN_BAG_EVENT,
  openBag,
  useBagBump,
} from "@/components/cart/bag";
import { howToOrder, site } from "@/lib/site";
import { useStorefrontCategories } from "@/lib/use-storefront-categories";
import { plannerImage } from "@/config/editorial-media";

// Fixed top bar. It stays hidden over the home hero, which has its own links,
// then remains on screen for the rest of the page.
export default function Navbar() {
  const mainNav = useStorefrontCategories();
  const bagBump = useBagBump(); // replays the bag pop animation on every add
  const pathname = usePathname();
  const checkout = pathname.startsWith("/checkout");
  const headerRef = useRef(null);
  const menuOpenRef = useRef(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [ready, setReady] = useState(false); // true once we have measured the page
  const [overHero, setOverHero] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [away, setAway] = useState(false);
  const lastY = useRef(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopPath, setShopPath] = useState(pathname);
  const shopTimer = useRef(null);
  if (shopPath !== pathname) {
    setShopPath(pathname);
    setShopOpen(false);
  }
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const showShop = () => {
    clearTimeout(shopTimer.current);
    setShopOpen(true);
  };
  const hideShop = () => {
    clearTimeout(shopTimer.current);
    shopTimer.current = setTimeout(() => setShopOpen(false), 140);
  };
  const topLinks = [
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
    { label: "Track order", href: "/track-order" },
  ];

  const openMenu = () => setMenuOpen(true);
  const closeMenu = () => setMenuOpen(false);

  // Scroll states
  useEffect(() => {
    const hero = document.querySelector("[data-hero], [data-legal-hero]");
    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      const navHeight = headerRef.current?.offsetHeight ?? 0;
      const over = hero ? y < hero.offsetHeight - navHeight : false;

      setOverHero(over);
      setScrolled(!over && y > 12);
      const delta = y - lastY.current;
      if (menuOpenRef.current || y < 8) setAway(false);
      else if (delta > 4) setAway(true);
      else if (delta < -1) setAway(false);
      lastY.current = y;
      ticking = false;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    const first = requestAnimationFrame(() => {
      update();
      setReady(true);
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  // Let other components (e.g. the hero "Menu" button) open the menu
  useEffect(() => {
    const open = () => setMenuOpen(true);
    const onBag = () => setMenuOpen(false);
    const onSearch = () => {
      setMenuOpen(false);
      setShopOpen(false);
      setSearchOpen(true);
    };
    window.addEventListener(OPEN_MENU_EVENT, open);
    window.addEventListener(OPEN_BAG_EVENT, onBag);
    window.addEventListener(OPEN_SEARCH_EVENT, onSearch);
    return () => {
      window.removeEventListener(OPEN_MENU_EVENT, open);
      window.removeEventListener(OPEN_BAG_EVENT, onBag);
      window.removeEventListener(OPEN_SEARCH_EVENT, onSearch);
    };
  }, []);

  // While the menu is open: lock page scroll and close on Escape
  useEffect(() => {
    menuOpenRef.current = menuOpen;
    document.documentElement.classList.toggle("menu-open", menuOpen);
    if (!menuOpen) return;

    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Close the mega menu on Escape
  useEffect(() => {
    if (!shopOpen) return;
    const onKey = (e) => e.key === "Escape" && setShopOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shopOpen]);

  const legalPage = pathname === "/privacy" || pathname === "/terms";
  const lightNav = (pathname === "/corporate" && overHero) || (legalPage && overHero && !menuOpen && !shopOpen);

  // Pick the header look for the current state
  let state = "";
  if (searchOpen) state = "pointer-events-none invisible opacity-0";
  else if (menuOpen) state = "bg-transparent";
  else if (legalPage) state = overHero && !shopOpen ? "bg-transparent backdrop-blur-sm" : "bg-white shadow-[inset_0_-1px_0_rgb(0_0_0/0.08)]";
  else if (pathname === "/faq") state = "bg-white shadow-[inset_0_-1px_0_rgb(0_0_0/0.08)]";
  else if (pathname === "/") state = "bg-white/60 backdrop-blur-md shadow-[inset_0_-1px_0_rgb(0_0_0/0.06)]";
  else if (overHero && pathname === "/corporate") state = "bg-transparent";
  else if (overHero) state = "pointer-events-none invisible opacity-0";
  else if (shopOpen) state = "bg-bg shadow-[inset_0_-1px_0_rgb(0_0_0/0.1)]";
  else if (away && !searchOpen) state = `${scrolled ? "bg-white" : "bg-bg"} -translate-y-full`;
  else if (scrolled) state = "bg-white";

  return (
    <>
      {!checkout && (
        <header
          ref={headerRef}
          inert={searchOpen}
          aria-hidden={searchOpen || undefined}
          data-nav=""
          data-ready={ready ? "" : undefined}
          className={`font-glacial tracking-[-0.015em] fixed inset-x-0 top-0 z-50 grid h-11 grid-cols-[1fr_auto_1fr] items-center px-pad text-[14px] transition-[translate,background-color,box-shadow,opacity,visibility] duration-[550ms,300ms,450ms,350ms,350ms] ease-smooth lg:h-16 lg:grid-cols-[1fr_auto_1fr] ${lightNav ? "text-white" : "text-ink"} ${state}`}
        >
          {/* Menu / Close toggle (phones and tablets) */}
          <button
            type="button"
            onClick={menuOpen ? closeMenu : openMenu}
            aria-expanded={menuOpen}
            aria-controls="menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="relative justify-self-start py-2.5 text-[16px] font-medium lg:hidden"
          >
            <span
              className={`inline-block transition-[opacity,translate] duration-350 ease-smooth ${
                menuOpen ? "-translate-y-1.5 opacity-0" : ""
              }`}
            >
              Menu
            </span>
            <span
              className={`absolute left-0 transition-[opacity,translate] duration-350 ease-smooth ${
                menuOpen
                  ? "translate-y-0 opacity-100"
                  : "translate-y-1.5 opacity-0"
              }`}
            >
              Close
            </span>
          </button>

          <Link
            href="/"
            onClick={closeMenu}
            aria-label="Colour Press home"
            className="col-start-2 justify-self-center lg:col-start-2 lg:row-start-1"
          >
            <Image
              src={site.logo}
              alt="Colour Press"
              width={84}
              height={65}
              priority
              className={`h-7 w-auto lg:h-10 ${lightNav ? "brightness-0 invert" : ""}`}
            />
          </Link>

          {/* Desktop links */}
          <nav
            aria-label="Primary"
            className={`hidden gap-7 text-[16px] leading-[19px] font-medium lg:col-start-1 lg:row-start-1 lg:flex lg:justify-self-start ${lightNav ? "text-white" : "text-ink"}`}
          >
            <Link href="/shop" className="py-3 font-medium">
              Shop all
            </Link>
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={shopOpen}
              aria-controls="nav-categories"
              onMouseEnter={showShop}
              onMouseLeave={hideShop}
              onFocus={showShop}
              onClick={() => (shopOpen ? setShopOpen(false) : showShop())}
              className="flex cursor-default items-center gap-1.5 py-3 font-medium"
            >
              Categories
              <svg
                viewBox="0 0 16 16"
                className={`size-3.5 transition-transform duration-300 ${shopOpen ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
            {topLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="py-3 font-medium"
                onMouseEnter={hideShop}
                onFocus={hideShop}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={`-mr-[9px] flex items-center gap-2 justify-self-end lg:col-start-3 lg:row-start-1 ${lightNav ? "text-white" : "text-ink"}`}>
            <Link
              href={howToOrder.href}
              onMouseEnter={hideShop}
              className="relative mr-2 hidden text-[16px] leading-[19px] font-medium transition-colors duration-300 lg:inline"
            >
              {howToOrder.label}
            </Link>
            <button
              type="button"
              aria-label="Search"
              aria-haspopup="dialog"
              onClick={() => {
                setMenuOpen(false);
                setShopOpen(false);
                setSearchOpen(true);
              }}
              className="relative inline-flex h-10 items-center gap-1.5 px-2 text-[14px] leading-[17px] font-medium lg:text-[16px] lg:leading-[19px]"
            >
              <span className="hidden lg:inline">Search</span>
              <svg
                viewBox="0 0 24 24"
                className="block size-[22px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={openBag}
              aria-controls="cart"
              className="relative inline-grid size-10 place-items-center rounded-full"
            >
              <span className="sr-only">Open bag, items:</span>
              {/* Little dot drops into the bag, then the bag and badge pop */}
              {bagBump > 0 && (
                <span
                  key={`drop-${bagBump}`}
                  aria-hidden="true"
                  className="bag-drop absolute top-0 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-foil"
                />
              )}
              <svg
                key={`bag-${bagBump}`}
                viewBox="0 0 24 24"
                className={`block size-[22px] ${bagBump > 0 ? "bag-pop" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                <path d="M3 6h18" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span
                key={`badge-${bagBump}`}
                className={`absolute top-1 right-0.5 h-4 min-w-4 rounded-full ${bagBump > 0 ? "badge-pop bg-brand-pink text-white" : "bg-tint text-mid"} px-1 text-center text-[10.5px] leading-4 font-medium tabular-nums shadow-[0_0_0_2px_var(--color-bg)]`}
              >
                <BagCount />
              </span>
            </button>
          </div>
        </header>
      )}

      {!checkout && shopOpen && !overHero && !menuOpen && (
        <div
          id="nav-categories"
          className="fixed inset-x-0 top-16 z-40 hidden bg-bg px-pad pt-6 pb-8 lg:block"
          onMouseEnter={showShop}
          onMouseLeave={hideShop}
        >
          <div className="grid grid-cols-[minmax(160px,220px)_1fr] gap-6">
            <nav aria-label="Categories" className="flex flex-col gap-2 font-glacial text-[17px] font-normal tracking-[-0.015em] text-ink">
              {mainNav.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setShopOpen(false)}>
                  {item.label}
                </Link>
              ))}
              <Link href="/shop" onClick={() => setShopOpen(false)} className="mt-3">
                Shop all
              </Link>
            </nav>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/shop/planners" onClick={() => setShopOpen(false)} className="block">
                <span className="relative block aspect-[4/3] overflow-hidden bg-[#f3f1ec]">
                  <Image src={plannerImage(900)} alt="2027 printed on a floral Colour Press year planner" fill unoptimized className="object-cover object-[center_35%]" sizes="40vw" />
                </span>
                <span className="mt-2 block text-[16px] font-normal">2027 Year Planners</span>
              </Link>
              <Link href="/about" onClick={() => setShopOpen(false)} className="block">
                <span className="relative block aspect-[4/3] overflow-hidden bg-[#f3f1ec]">
                  <Image src="/images/home/gift-banner.jpg" alt="" fill className="object-cover" sizes="40vw" />
                </span>
                <span className="mt-2 block text-[16px] font-normal">About</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {!checkout && (
        <MobileMenu
          open={menuOpen}
          onNavigate={closeMenu}
        />
      )}
      <CartDrawer />
      {!checkout && <SearchOverlay open={searchOpen} onClose={closeSearch} />}
    </>
  );
}
