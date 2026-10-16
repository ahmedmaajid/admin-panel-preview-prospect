"use client";

import { useEffect, useId, useRef } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";

export default function AlertPopup({ open, title, message, tone = "success", actionLabel = "Okay", onClose }) {
  const buttonRef = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    buttonRef.current?.focus({ preventScroll: true });
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab") { event.preventDefault(); buttonRef.current?.focus(); }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  if (!open) return null;
  const isError = tone === "error";

  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/20 p-4 backdrop-blur-[2px] motion-reduce:animate-none animate-[admin-alert-backdrop_180ms_ease-out_both]" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="alertdialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-message`} className="w-full max-w-[330px] rounded-2xl bg-blue-50/95 p-4 text-center text-blue-950 backdrop-blur-xl motion-reduce:animate-none animate-[admin-alert-in_240ms_cubic-bezier(0.22,1,0.36,1)_both]">
      <div className={`mx-auto grid size-9 place-items-center rounded-full ${isError ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"}`}>{isError ? <CircleAlert size={19} /> : <CheckCircle2 size={19} />}</div>
      <h2 id={`${id}-title`} className="mt-3 font-medium">{title}</h2>
      <p id={`${id}-message`} className="mt-1 text-sm leading-5 text-blue-950/70">{message}</p>
      <button ref={buttonRef} type="button" onClick={onClose} className="mt-4 min-h-9 w-full rounded-xl bg-blue-600 px-4 text-sm text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">{actionLabel}</button>
    </section>
  </div>;
}
