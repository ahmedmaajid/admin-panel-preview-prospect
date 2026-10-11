import Link from "next/link";
import { mainNav, howToOrder } from "@/lib/site";
import { openBag } from "@/components/cart/bag";

const items = [...mainNav, howToOrder];

// Full-screen menu used on phones and tablets. Opened by the Navbar.
export default function MobileMenu({ open, onNavigate }) {
  const openBagAndClose = () => {
    onNavigate();
    openBag();
  };

  return (
    <div
      id="menu"
      inert={!open}
      className={`fixed inset-0 z-40 flex flex-col justify-between bg-bg px-pad pt-[112px] pb-10 transition-[opacity,visibility] duration-500 ease-smooth ${
        open ? "visible opacity-100" : "invisible opacity-0"
      }`}
    >
      <nav aria-label="Mobile" className="flex flex-col gap-1.5">
        {items.map((item, i) => (
          <Link
            key={item.href + item.label}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-start gap-3.5 text-[34px] leading-[1.25] font-normal tracking-[-0.03em] transition-[opacity,translate] duration-[500ms,700ms] ease-expo ${
              open ? "translate-y-0 opacity-100" : "translate-y-[18px] opacity-0"
            }`}
            style={{ transitionDelay: open ? `${i * 0.04}s` : "0s" }}
          >
            <span className="mt-[11px] min-w-[18px] text-[12px] leading-none tracking-normal text-subtle tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span>{item.menuLabel ?? item.label}</span>
          </Link>
        ))}
        {/* Search Link */}
        <button
          type="button"
          onClick={() => { onNavigate(); window.dispatchEvent(new CustomEvent("open-search")); }}
          className={`flex items-start gap-3.5 text-[34px] leading-[1.25] font-normal tracking-[-0.03em] transition-[opacity,translate] duration-[500ms,700ms] ease-expo ${
            open ? "translate-y-0 opacity-100" : "translate-y-[18px] opacity-0"
          }`}
          style={{ transitionDelay: open ? `${items.length * 0.04}s` : "0s" }}
        >
          <span className="mt-[11px] min-w-[18px] text-[12px] leading-none tracking-normal text-subtle tabular-nums">
            {String(items.length + 1).padStart(2, "0")}
          </span>
          <span>Search</span>
        </button>
        {/* Bag Link */}
        <button
          type="button"
          onClick={openBagAndClose}
          className={`flex items-start gap-3.5 text-[34px] leading-[1.25] font-normal tracking-[-0.03em] transition-[opacity,translate] duration-[500ms,700ms] ease-expo ${
            open ? "translate-y-0 opacity-100" : "translate-y-[18px] opacity-0"
          }`}
          style={{ transitionDelay: open ? `${(items.length + 1) * 0.04}s` : "0s" }}
        >
          <span className="mt-[11px] min-w-[18px] text-[12px] leading-none tracking-normal text-subtle tabular-nums">
            {String(items.length + 2).padStart(2, "0")}
          </span>
          <span>Bag</span>
        </button>
      </nav>
      <p className="text-[15px] text-mid">Order on WhatsApp or pay by card.</p>
    </div>
  );
}
