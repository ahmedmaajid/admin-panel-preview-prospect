import { MessageSquareText, PackagePlus, Gift } from "lucide-react";

const money = value => `LKR ${Number(value || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;

export function OrderNote({ title = "Customer note", children, gift = false }) {
  const Icon = gift ? Gift : MessageSquareText;
  return <section className="rounded-sm border border-neutral-200/70 bg-neutral-50 p-3 sm:p-4">
    <h4 className="flex items-center gap-2 text-sm font-medium text-neutral-900"><Icon size={16} aria-hidden="true" className="shrink-0" />{title}</h4>
    <p className="mt-2 whitespace-pre-wrap break-words text-sm font-medium leading-relaxed text-neutral-800">{children}</p>
  </section>;
}

export function OrderAddons({ addons, title = "Item add-ons" }) {
  if (!addons?.length) return null;
  return <section className="rounded-sm border border-neutral-200/70 bg-neutral-50 p-3 sm:p-4">
    <h4 className="flex items-center gap-2 text-sm font-medium text-neutral-900"><PackagePlus size={16} aria-hidden="true" className="shrink-0" />{title}</h4>
    <ul className="mt-2 divide-y divide-neutral-200/70">{addons.map((addon, index) => <li key={`${addon.name}-${index}`} className="flex items-start justify-between gap-3 py-2 text-sm last:pb-0"><span className="min-w-0 break-words font-medium text-neutral-800">{addon.name}</span><span className="shrink-0 tabular-nums text-neutral-900">{money(addon.price)}</span></li>)}</ul>
  </section>;
}

export function OrderAttentionSummary({ order }) {
  const notes = [order.customer?.note, ...(order.items || []).map(item => item.note)].filter(Boolean);
  const addons = [...new Set([...(order.orderAddOns || []), ...(order.items || []).flatMap(item => item.addOns || [])].map(addon => addon.name))];
  if (!notes.length && !addons.length && !order.isGift && !order.giftMessage && !order.inventoryReview) return null;
  return <div className="mt-3 grid gap-2 sm:grid-cols-2">
    {order.inventoryReview && <p role="alert" className="rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 sm:col-span-2">Stock needs checking before fulfilment. {order.inventoryReviewReason}</p>}
    {notes.length > 0 && <div className="min-w-0 rounded-sm border border-neutral-200/70 bg-neutral-50 px-3 py-2.5"><p className="flex items-center gap-2 text-xs font-medium text-neutral-900"><MessageSquareText size={14} aria-hidden="true" />Customer instructions{notes.length > 1 ? ` · ${notes.length} notes` : ""}</p><p className="mt-1 line-clamp-2 break-words text-sm text-neutral-700">{notes[0]}</p></div>}
    {addons.length > 0 && <div className="min-w-0 rounded-sm border border-neutral-200/70 bg-neutral-50 px-3 py-2.5"><p className="flex items-center gap-2 text-xs font-medium text-neutral-900"><PackagePlus size={14} aria-hidden="true" />Add-ons included</p><p className="mt-1 line-clamp-2 break-words text-sm text-neutral-700">{addons.join(" · ")}</p></div>}
    {(order.isGift || order.giftMessage) && <div className="flex items-center gap-2 rounded-sm border border-neutral-200/70 bg-neutral-50 px-3 py-2.5 text-xs font-medium text-neutral-900"><Gift size={14} aria-hidden="true" />Gift order{order.giftMessage ? " · message included" : ""}</div>}
  </div>;
}
