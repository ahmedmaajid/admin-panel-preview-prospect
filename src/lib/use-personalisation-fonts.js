"use client";

import { useEffect, useState } from "react";

const fontLoads = new Map();
export function loadPersonalisationFont(font) {
  if (!font.fileUrl) return Promise.resolve();
  const family = `cp-${font.id}`;
  if (!fontLoads.has(family)) {
    const face = new FontFace(family, `url(${JSON.stringify(font.fileUrl)})`);
    fontLoads.set(family, face.load().then(loaded => { document.fonts.add(loaded); }).catch(error => { fontLoads.delete(family); throw error; }));
  }
  return fontLoads.get(family);
}

export function useFontFaces(fonts) {
  const [ready, setReady] = useState({});
  useEffect(() => {
    let alive = true;
    fonts.forEach(font => {
      loadPersonalisationFont(font).then(() => { if (alive) setReady(old => ({ ...old, [font.id]: "ready" })); })
        .catch(() => { if (alive) setReady(old => ({ ...old, [font.id]: "error" })); });
    });
    return () => { alive = false; };
  }, [fonts]);
  return ready;
}

export function usePersonalisationFonts(open, allowedIds = []) {
  const [fonts, setFonts] = useState([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) { setWasOpen(open); setLoaded(false); setError(""); }
  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetch("/api/fonts", { cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.fonts)) throw new Error();
      if (alive) { setFonts(allowedIds.length ? data.fonts.filter((font) => allowedIds.includes(font.id)) : data.fonts); setLoaded(true); }
    }).catch(() => { if (alive) setError("Unable to load fonts. Close and reopen customisation to retry."); });
    return () => { alive = false; };
  }, [open, allowedIds]);
  const ready = useFontFaces(fonts);
  return { fonts, ready, error, loaded };
}
