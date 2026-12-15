"use client";

import { useEffect, useState } from "react";
import AdminSidebar from "./AdminSidebar";
import AddProduct from "./AddProduct";
import CategoryManager from "./CategoryManager";
import ProductList from "./ProductList";
import AddOnManager from "./AddOnManager";
import CoverDesignManager from "./CoverDesignManager";
import { adminFetch } from "@/lib/admin-fetch";
import OrderManager from "./OrderManager";
import AdminSettings from "./AdminSettings";
import DeliveryManager from "./DeliveryManager";
import FontManager from "./FontManager";
import CouponManager from "./CouponManager";
import BindingPriceManager from "./BindingPriceManager";
import CoverColourManager from "./CoverColourManager";
import InventoryManager from "./InventoryManager";

const statusClasses = { new: "bg-[#eaf4ff] text-[#0071e3]", inproduction: "bg-[#fff5d9] text-[#906300]", ready: "bg-[#e8f7ed] text-[#278242]", pending: "bg-[#fff5d9] text-[#906300]", processing: "bg-[#eaf4ff] text-[#0071e3]", confirmed: "bg-[#e8f7ed] text-[#278242]", shipped: "bg-[#edf5ee] text-[#4d5b4e]", delivered: "bg-[#edf5ee] text-[#4d5b4e]", cancelled: "bg-[#fff0ee] text-[#a0332b]" };

function Stat({ label, value, detail }) {
  return <article className="rounded-sm bg-white p-4"><p className="m-0 text-sm text-[#6e6e73]">{label}</p><strong className="mt-2 mb-1 block text-[19px] font-medium tracking-[-0.04em]">{value}</strong><span className="text-sm text-[#86868b]">{detail}</span></article>;
}

export default function AdminPortal() {
  const [active, setActive] = useState("Overview");
  const [visited, setVisited] = useState(() => new Set(["Overview"]));
  const [editId, setEditId] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [dashboardUpdatedAt, setDashboardUpdatedAt] = useState(null);

  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [refreshingDashboard, setRefreshingDashboard] = useState(false);

  function navigate(value) {
    setActive(value);
    setVisited(current => current.has(value) ? current : new Set(current).add(value));
  }

  useEffect(() => {
    let current = true;
    adminFetch("/api/admin/dashboard").then(async (response) => ({ response, data: await response.json() })).then(({ response, data }) => { if (!response.ok) throw new Error(data.message || "Unable to load dashboard."); if (current) { setDashboard(data); setDashboardUpdatedAt(new Date()); setError(""); } }).catch(() => { if (current) setError("Unable to load dashboard. Please retry."); }).finally(() => { if (current) setRefreshingDashboard(false); });
    return () => { current = false; };
  }, [retry]);

  function sectionContent(section) {
    if (section === "Overview") return <Overview dashboard={dashboard} updatedAt={dashboardUpdatedAt} error={error} refreshing={refreshingDashboard} onRefresh={() => { setError(""); setRefreshingDashboard(true); setRetry(value => value + 1); }} onOrders={() => navigate("Orders")} />;
    if (section === "Orders") return <OrderManager />;
    if (section === "Fonts") return <FontManager />;
    if (section === "Delivery & Pre-orders") return <DeliveryManager />;
    if (section === "Settings") return <AdminSettings />;
    if (section === "Coupons") return <CouponManager />;
    if (section === "Price Management") return <BindingPriceManager />;
    if (section === "Product Colour Options") return <CoverColourManager />;
    if (section === "Add Product") return <AddProduct />;
    if (section === "Edit Product") return <AddProduct key={editId} editId={editId} onDone={() => { setEditId(null); navigate("Product List"); }} />;
    if (section === "Category") return <CategoryManager />;
    if (section === "Cover Designs") return <CoverDesignManager />;
    if (section === "Product List") return <ProductList onEdit={(id) => { setEditId(id); navigate("Edit Product"); }} />;
    if (section === "Inventory") return <InventoryManager />;
    if (section === "Add-ons") return <AddOnManager />;
    return <ComingSoon section={section} />;
  }

  return (
    <main id="main" className="min-h-svh bg-neutral-50 font-montreal text-[#1d1d1f] md:grid md:grid-cols-[230px_minmax(0,1fr)] md:gap-1">
      <AdminSidebar active={active} onSelect={navigate} />

      <section className="min-w-0 p-1 md:p-2">
        <header className="flex items-center justify-between rounded-sm bg-white px-4 py-3"><div><p className="mb-1 text-sm text-[#86868b]">Admin</p><h1 className="m-0 text-[22px] font-medium tracking-[-0.04em]">{active}</h1></div><span className="grid size-[26px] place-items-center rounded-full bg-[#1d1d1f] text-sm font-medium text-white md:hidden">CP</span></header>
        {[...visited].map(section => {
          const formPage = section === "Add Product" || section === "Edit Product" || section === "Settings";
          if (formPage && section !== active) return null;
          return <div key={section} hidden={section !== active}>{sectionContent(section)}</div>;
        })}
      </section>
    </main>
  );
}

function Overview({ dashboard, updatedAt, error, refreshing, onRefresh, onOrders }) {
  if (error && !dashboard) return <div className="mt-1 bg-white p-5"><p role="alert">{error}</p><button onClick={onRefresh} className="mt-3 underline">Retry</button></div>;
  if (!dashboard) return <p role="status" className="mt-1 bg-white p-5">Loading dashboard…</p>;
  return <div className="mt-1 grid gap-1">
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-white p-4"><div><h2 className="m-0 text-base font-medium tracking-[-0.03em]">Welcome back.</h2><p className="mt-1 text-sm text-[#6e6e73]">A quick view of Colour Press today.{updatedAt && <span className="ml-2 text-xs">Last updated {updatedAt.toLocaleTimeString("en-LK")}</span>}</p>{error && <p role="alert" className="mt-1 text-sm text-red-700">{error} Showing the last loaded data.</p>}</div><div className="flex gap-2"><button type="button" disabled={refreshing} onClick={onRefresh} className="min-h-8 rounded-sm bg-neutral-100 px-3 text-sm hover:bg-[#f0f0f2] disabled:opacity-50">{refreshing ? "Refreshing…" : "Refresh"}</button><button type="button" onClick={onOrders} className="min-h-8 rounded-sm bg-neutral-100 px-3 text-sm hover:bg-[#f0f0f2]">View orders</button></div></section>
    <section className="grid gap-1 md:grid-cols-3" aria-label="Store statistics">{dashboard.stats.map((stat) => <Stat key={stat.label} {...stat} />)}</section>
    <section className="min-w-0 rounded-sm bg-white p-4"><div className="flex items-start justify-between gap-5"><div><h2 className="m-0 text-base font-medium tracking-[-0.03em]">Recent orders</h2><p className="mt-1 text-sm text-[#6e6e73]">Orders that need your attention.</p></div><button type="button" onClick={onOrders} className="min-h-8 rounded-sm bg-[#fafafa] px-2.5 text-sm hover:bg-[#f0f0f2]">See all</button></div><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[650px] border-collapse text-left"><thead><tr className="text-sm text-[#86868b]"><th className="px-[7px] pb-2 text-left font-normal">Order</th><th className="px-[7px] pb-2 text-left font-normal">Customer</th><th className="px-[7px] pb-2 text-left font-normal">Item</th><th className="px-[7px] pb-2 text-left font-normal">Status</th><th className="px-[7px] pb-2 text-left font-normal">Total</th></tr></thead><tbody>{!dashboard.orders.length && <tr><td colSpan={5} className="py-6 text-neutral-500">No orders yet.</td></tr>}{dashboard.orders.map((order) => <tr key={order.id} className="border-t border-[#f1f1f3] text-sm text-[#3a3a3c]"><td className="px-[7px] py-[11px] font-medium text-[#1d1d1f]">{order.id}</td><td className="px-[7px] py-[11px]">{order.customer}</td><td className="px-[7px] py-[11px]">{order.item}</td><td className="px-[7px] py-[11px]"><span className={`inline-block px-1.5 py-[3px] text-sm ${statusClasses[order.status.replaceAll(" ", "").toLowerCase()] || statusClasses.pending}`}>{order.status}</span></td><td className="px-[7px] py-[11px] text-[#1d1d1f]">{order.total}</td></tr>)}</tbody></table></div></section>
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-white p-4"><div><h2 className="m-0 text-base font-medium tracking-[-0.03em]">Fulfilment</h2><p className="mt-1 text-sm text-[#6e6e73]">{dashboard.fulfilment.detail}</p></div><button type="button" onClick={onOrders} className="min-h-8 rounded-sm bg-white px-2.5 text-sm hover:bg-[#f0f0f2]">Open {dashboard.fulfilment.count} orders</button></section>
  </div>;
}

function ComingSoon({ section }) {
  return <section className="mt-1 grid min-h-[300px] place-content-center rounded-sm bg-white p-4 text-center"><p className="mb-2 text-sm text-[#86868b]">{section}</p><h2 className="m-0 text-base font-medium tracking-[-0.03em]">{section} management is ready for its data.</h2><span className="mt-2 text-sm text-[#86868b]">We will connect this view when the admin APIs are in place.</span></section>;
}
