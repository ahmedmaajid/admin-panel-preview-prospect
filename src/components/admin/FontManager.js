"use client";

import { useEffect, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { useFontFaces } from "@/lib/use-personalisation-fonts";
import { fontFileError } from "@/config/fonts";
import { Upload, Trash2 } from "lucide-react";

const input =
  "w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50";
const baseControl =
  "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-sm px-3 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40";
const control = `${baseControl} text-neutral-800 enabled:hover:bg-neutral-100 focus-visible:outline-blue-500`;
const button = `${baseControl} bg-blue-600 text-white enabled:hover:bg-blue-500 enabled:active:bg-blue-700 focus-visible:outline-blue-600`;

export default function FontManager() {
  const [fonts, setFonts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState("Made for your kind of year");
  const [size, setSize] = useState(36);
  const [name, setName] = useState("");
  const [order, setOrder] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [deleting, setDeleting] = useState("");
  const fileInput = useRef(null);
  const ready = useFontFaces(fonts);

  useEffect(() => {
    let alive = true;
    adminFetch("/api/admin/fonts")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        if (alive) setFonts(data.fonts);
      })
      .catch((error) => {
        if (alive) setError(error.message || "Unable to load fonts.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [retry]);

  useEffect(() => {
    if (!file) return;
    let alive = true;
    let face;
    const url = URL.createObjectURL(file);
    const family = `cp-upload-${Date.now()}`;
    Promise.resolve()
      .then(() => {
        face = new FontFace(family, `url(${JSON.stringify(url)})`);
        return face.load();
      })
      .then((loaded) => {
        if (alive) {
          document.fonts.add(loaded);
          setPreview(family);
        }
      })
      .catch(() => {
        if (alive) {
          setFile(null);
          setError(
            "This file could not be loaded as a font. Choose a different file.",
          );
        }
      });
    return () => {
      alive = false;
      URL.revokeObjectURL(url);
      if (face) document.fonts.delete(face);
    };
  }, [file]);

  async function selectFile(event) {
    const selected = event.target.files?.[0];
    event.target.value = "";
    setFile(null);
    setPreview("");
    setError("");
    if (!selected) return;
    if (selected.size > 5 * 1024 * 1024)
      return setError("Choose a font file up to 5 MB.");
    const error = fontFileError(
      new Uint8Array(await selected.arrayBuffer()),
      selected.name,
    );
    if (error) return setError(error);
    setFile(selected);
  }

  async function save(event) {
    event.preventDefault();
    if (!file || !preview) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const body = new FormData();
      body.set("name", name);
      body.set("order", String(order === "" ? fonts.length + 1 : order));
      body.set("file", file);
      const response = await adminFetch("/api/admin/fonts", {
        method: "POST",
        body,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setFonts(data.fonts);
      setFile(null);
      setPreview("");
      setName("");
      setOrder("");
      setMessage("Font added. It is now available for new personalisations.");
    } catch (error) {
      setError(error.message || "Unable to save font.");
    } finally {
      setBusy(false);
    }
  }

  async function update(font, change) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await adminFetch("/api/admin/fonts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: font.id,
          isActive: font.isActive,
          order: font.order,
          ...change,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setFonts(data.fonts);
      setMessage(
        change.order !== undefined && change.order !== font.order
          ? "Font positions swapped."
          : "Font settings saved. Existing order records are preserved.",
      );
    } catch (error) {
      setError(error.message || "Unable to update font.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(font) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await adminFetch("/api/admin/fonts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: font.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setFonts(data.fonts);
      setDeleting("");
      setMessage(
        `${font.name} removed. Existing order font files are preserved.`,
      );
    } catch (error) {
      setError(error.message || "Unable to delete font.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-1 grid gap-1 font-montreal text-sm">
      <section className="bg-white p-4">
        <h2 className="font-medium">Personalisation fonts</h2>
        <p className="mt-1 max-w-2xl text-sm text-neutral-500">
          Manage the lettering customers can choose. Moving to an occupied
          position swaps the two fonts. Font files used by existing orders are
          retained.
        </p>
      </section>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 bg-white p-4"
        >
          <p className="text-red-700">{error}</p>
          <button
            type="button"
            className={control}
            onClick={() => {
              setLoading(true);
              setError("");
              setRetry((value) => value + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}
      {message && (
        <p role="status" className="bg-white px-4 py-3 text-neutral-600">
          {message}
        </p>
      )}
      <section className="grid gap-4 bg-white p-4 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-end">
        <label className="min-w-0">
          Preview text
          <input
            className={`${input} mt-1`}
            maxLength={160}
            value={sample}
            onChange={(event) => setSample(event.target.value)}
            placeholder="Type something to compare fonts"
          />
        </label>
        <label className="grid gap-2 text-neutral-500">
          Text size · {size}px
          <input
            type="range"
            min="18"
            max="64"
            value={size}
            onChange={(event) => setSize(Number(event.target.value))}
            className="w-full accent-neutral-800"
          />
        </label>
      </section>
      <div className="grid gap-2 bg-neutral-100 pb-2">
        <div className="flex items-center justify-between gap-4 rounded-sm bg-white px-4 py-3">
          <h2 className="font-medium">Font library</h2>
          <p className="text-xs text-neutral-500">
            {fonts.filter((font) => font.isActive).length} active ·{" "}
            {fonts.length} fonts
          </p>
        </div>
        {loading ? (
          <p role="status" className="bg-white p-4 text-neutral-500">
            Loading fonts…
          </p>
        ) : !fonts.length ? (
          <p className="bg-white p-4 text-neutral-500">
            No fonts yet. Upload your first font below.
          </p>
        ) : (
          fonts.map((font) => (
            <section
              key={font.id}
              className="min-w-0 rounded-sm bg-white p-4 ring-1 ring-inset ring-neutral-200/60"
            >
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0">
                  <h3 className="break-words font-semibold">{font.name}</h3>
                  <p className="mt-1 text-xs text-neutral-500">
                    {font.builtin ? "Included" : "Uploaded"} ·{" "}
                    {font.isActive ? "Active" : "Inactive"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <label className="mr-2 flex items-center gap-2 text-xs text-neutral-500">
                    Order
                    <input
                      aria-label={`Display order for ${font.name}`}
                      type="number"
                      min="1"
                      max={fonts.length}
                      step="1"
                      disabled={busy}
                      className={`${input} min-h-8 w-16 px-2 py-1 text-xs tabular-nums`}
                      defaultValue={font.order}
                      key={`${font.id}-${font.order}`}
                      onBlur={(event) => {
                        const order = Number(event.target.value);
                        if (
                          !event.target.value ||
                          !Number.isInteger(order) ||
                          order < 1 ||
                          order > fonts.length
                        ) {
                          event.target.value = String(font.order);
                          setError(
                            `Choose a position from 1 to ${fonts.length}.`,
                          );
                        } else if (order !== font.order)
                          update(font, { order });
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={busy}
                    className={control}
                    onClick={() => update(font, { isActive: !font.isActive })}
                  >
                    {font.isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={
                      deleting === font.id
                        ? `Confirm deletion of ${font.name}`
                        : `Delete ${font.name}`
                    }
                    onClick={() =>
                      deleting === font.id ? remove(font) : setDeleting(font.id)
                    }
                    className={`${baseControl} ${deleting === font.id ? "bg-red-600 text-white enabled:hover:bg-red-700 focus-visible:outline-red-600" : "text-neutral-500 enabled:hover:bg-neutral-100 enabled:hover:text-red-700 focus-visible:outline-blue-500"}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    {deleting === font.id ? "Confirm" : "Delete"}
                  </button>
                  {deleting === font.id && (
                    <button
                      type="button"
                      disabled={busy}
                      className={control}
                      onClick={() => setDeleting("")}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
              {deleting === font.id && (
                <p role="status" className="mt-3 text-xs text-neutral-500">
                  Remove this font from the library? Existing orders keep their
                  font file.
                </p>
              )}
              {ready[font.id] === "ready" ? (
                <p
                  className="mt-4 break-words leading-snug"
                  style={{ fontFamily: font.css, fontSize: size }}
                >
                  {sample || "Aa Bb Cc 123"}
                </p>
              ) : (
                <p role="status" className="mt-4 text-neutral-500">
                  {ready[font.id] === "error"
                    ? "Preview unavailable. Reload to retry."
                    : "Loading preview…"}
                </p>
              )}
              {font.fileUrl && (
                <a
                  href={font.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-xs text-neutral-500 underline underline-offset-4"
                >
                  Production file ↗
                </a>
              )}
            </section>
          ))
        )}
      </div>
      <form onSubmit={save} className="grid gap-4 bg-white p-4">
        <div>
          <h2 className="font-medium">Add a font</h2>
          <p className="mt-1 text-neutral-500">
            Upload the exact font and weight used for production.
          </p>
        </div>
        <fieldset disabled={busy} className="grid gap-4 disabled:opacity-60">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
            <label>
              Font name
              <input
                required
                maxLength={80}
                className={`${input} mt-1`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Inter Regular"
              />
            </label>
            <label>
              Display order
              <input
                required
                type="number"
                min="1"
                max={fonts.length + 1}
                step="1"
                className={`${input} mt-1`}
                value={order === "" ? fonts.length + 1 : order}
                onChange={(event) => setOrder(event.target.value)}
              />
            </label>
          </div>
          <div>
            <p className="mb-2">Font file</p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={`${control} bg-neutral-100`}
                onClick={() => fileInput.current?.click()}
              >
                <Upload size={14} aria-hidden="true" />
                {file ? "Change font file" : "Choose font file"}
              </button>
              <span className="min-w-0 break-all text-xs text-neutral-500">
                {file?.name || "No file selected"}
              </span>
            </div>
            <input
              ref={fileInput}
              type="file"
              aria-label="Upload font file"
              accept=".otf,.ttf,.woff,.woff2"
              className="hidden"
              onChange={selectFile}
            />
            <p className="mt-2 text-xs text-neutral-500">
              OTF, TTF, WOFF or WOFF2 · Up to 5 MB.
            </p>
          </div>
          {file && (
            <div className="min-w-0 rounded-sm bg-neutral-50 p-4">
              <p className="mb-3 text-xs text-neutral-500">New font preview</p>
              <p
                className="break-words leading-snug"
                style={{ fontFamily: preview || "inherit", fontSize: size }}
              >
                {preview ? sample || "Aa Bb Cc 123" : "Loading preview…"}
              </p>
            </div>
          )}
          <p className="text-xs text-neutral-500">
            Use fonts licensed for website previews and personalised products.
          </p>
          <button
            type="submit"
            className={`${button} justify-self-start`}
            disabled={!file || !preview || busy}
          >
            {busy ? "Saving…" : "Add font"}
          </button>
        </fieldset>
      </form>
    </div>
  );
}
