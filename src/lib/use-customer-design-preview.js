"use client";

import { useEffect, useState } from "react";
import { customerDesignFile } from "./customer-design-upload";

export function useCustomerDesignPreview(url, name) {
  const [result, setResult] = useState({ url: "", image: "", message: "" });
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    let imageUrl = "";
    let task;
    const controller = new AbortController();
    async function render() {
      try {
        let file = customerDesignFile(url);
        if (!file) {
          const response = await fetch("/api/uploads/customer-design/preview", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url }), signal: controller.signal,
          });
          if (!response.ok) throw new Error("Preview unavailable");
          file = await response.blob();
        }
        const preview = await renderCustomerDesign(file, name, (loadingTask) => { task = loadingTask; });
        imageUrl = URL.createObjectURL(preview);
        if (cancelled) URL.revokeObjectURL(imageUrl);
        else setResult({ url, image: imageUrl, message: "" });
      } catch {
        if (!cancelled) setResult({ url, image: "", message: "Your file is saved, but its preview could not be displayed. Try another PDF or PNG if you need to check the mockup." });
      }
    }
    render();
    return () => { cancelled = true; controller.abort(); void task?.destroy(); if (imageUrl) URL.revokeObjectURL(imageUrl); };
  }, [url, name]);
  return !url ? { image: "", message: "" } : result.url === url ? result : { image: "", message: "Preparing your cover preview…" };
}

// Render only page one for the visual mockup; never replace the print original.
export async function renderCustomerDesign(file, name, onTask = () => {}) {
  if (!/\.pdf$/i.test(name)) return file;
  const pdfjs = await import("pdfjs-dist/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
  onTask(task);
  try {
    const pdf = await task.promise;
    const page = await pdf.getPage(1);
    const original = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(2, 1400 / Math.max(original.width, original.height)) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Preview unavailable");
    return blob;
  } finally { await task.destroy(); }
}
