"use client";

import { useState } from "react";
import Link from "next/link";
import { LayoutDashboard, ClipboardList, ShoppingBag, Settings, ChevronsUpDown, ChevronDown, Menu, X, Store, LogOut, Type, Truck, TicketPercent } from "lucide-react";

const primary = [
  { label: "Dashboard", value: "Overview", icon: LayoutDashboard },
  { label: "Orders", value: "Orders", icon: ClipboardList },
  { label: "Delivery & Pre-orders", value: "Delivery & Pre-orders", icon: Truck },
  { label: "Fonts", value: "Fonts", icon: Type },
  { label: "Coupons", value: "Coupons", icon: TicketPercent },
];
const products = ["Product List", "Inventory", "Category", "Cover Designs", "Product Colour Options", "Add Product", "Price Management", "Add-ons"];
const row = "flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-sm px-2.5 py-1.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 motion-reduce:transition-none";

export default function AdminSidebar({ active, onSelect }) {
  const [productsOpen, setProductsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  async function logout() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      window.location.replace("/admin/login");
    } catch {
      setLogoutError("Unable to log out. Please try again.");
      setLoggingOut(false);
    }
  }
  const productActive = active === "Products" || active === "Edit Product" || products.includes(active);

  function select(value) {
    onSelect(value);
    setMobileOpen(false);
  }

  function item({ label, value, icon: Icon }) {
    const selected = active === value;
    return <button key={value} type="button" onClick={() => select(value)} aria-current={selected ? "page" : undefined} className={`${row} ${selected ? "bg-neutral-200/70 font-medium text-neutral-950" : "text-neutral-600 hover:bg-neutral-200/40 hover:text-neutral-950"}`}>
      <Icon size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
      <span>{label}</span>
    </button>;
  }

  return (
    <aside className="sticky top-0 z-20 flex flex-col bg-neutral-50 p-3 font-montreal text-sm md:h-svh md:self-start md:overflow-y-auto">
      <div className="flex items-center gap-2">
        <details className="group min-w-0 flex-1">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-sm bg-white p-2 focus-visible:outline-2 focus-visible:outline-blue-500 [&::-webkit-details-marker]:hidden">
            <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-blue-50 font-medium text-blue-700" aria-hidden="true">CP</span>
            <span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-medium text-neutral-900">Colour Press</span><span className="mt-0.5 block text-neutral-500">Administrator</span></span>
            <ChevronsUpDown size={14} strokeWidth={1.5} aria-hidden="true" className="text-neutral-500" />
          </summary>
          <Link href="/" className={`${row} mt-1 bg-white text-neutral-600 hover:bg-neutral-100`}><Store size={16} strokeWidth={1.5} aria-hidden="true" />View storefront</Link>
        </details>
        <button type="button" onClick={() => setMobileOpen(!mobileOpen)} aria-expanded={mobileOpen} aria-controls="admin-sidebar-nav" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} className="grid size-10 shrink-0 place-items-center rounded-sm text-neutral-600 hover:bg-neutral-200/50 focus-visible:outline-2 focus-visible:outline-blue-500 md:hidden">
          {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
      </div>

      <nav id="admin-sidebar-nav" aria-label="Admin navigation" className={`${mobileOpen ? "flex" : "hidden"} mt-3 max-h-[70svh] flex-col overflow-y-auto md:flex md:max-h-none md:flex-1 md:overflow-visible`}>
        <div className="mb-2 h-px shrink-0 bg-neutral-200/60" />
        <div className="grid gap-1">
          {primary.map(item)}
          <div>
            <button type="button" aria-expanded={productsOpen} aria-controls="admin-product-nav" onClick={() => setProductsOpen(!productsOpen)} className={`${row} ${productActive ? "bg-neutral-200/70 font-medium text-neutral-950" : "text-neutral-600 hover:bg-neutral-200/40"}`}>
              <ShoppingBag size={16} strokeWidth={1.5} aria-hidden="true" /><span className="flex-1">Products</span><ChevronDown size={14} aria-hidden="true" className={`transition-transform motion-reduce:transition-none ${productsOpen ? "rotate-180" : ""}`} />
            </button>
            {productsOpen && <ul id="admin-product-nav" className="my-2 ml-[18px] border-l border-neutral-300">
              {products.map((label) => <li key={label} className="relative pl-3 before:absolute before:top-1/2 before:left-0 before:h-px before:w-2 before:bg-neutral-300">
                <button type="button" onClick={() => select(label)} aria-current={active === label ? "page" : undefined} className={`my-0.5 w-full cursor-pointer rounded-sm px-1.5 py-1 text-left text-sm transition-colors hover:bg-neutral-200/50 focus-visible:outline-2 focus-visible:outline-blue-500 motion-reduce:transition-none ${active === label ? "bg-neutral-200/70 font-medium text-neutral-950" : "text-neutral-500"}`}>{label}</button>
              </li>)}
            </ul>}
          </div>
        </div>
        <div className="space-y-2 pt-6 md:mt-auto">
          <button type="button" onClick={logout} disabled={loggingOut} className={`${row} bg-red-600 font-medium text-white hover:bg-red-700 focus-visible:outline-red-600 disabled:cursor-wait disabled:opacity-60`}><LogOut size={16} strokeWidth={1.5} aria-hidden="true" />{loggingOut ? "Logging out…" : "Log out"}</button>
          {logoutError && <p role="alert" className="text-xs text-red-700">{logoutError}</p>}
          {item({ label: "Settings", value: "Settings", icon: Settings })}
        </div>
      </nav>
    </aside>
  );
}
