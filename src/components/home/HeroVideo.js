"use client";

import { useEffect, useRef } from "react";

const source = "https://videos.pexels.com/video-files/7260651/7260651-hd_1920_1080_24fps.mp4";

export default function HeroVideo() {
  const video = useRef(null);

  useEffect(() => {
    const element = video.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;
    element.src = source;
    element.play().catch(() => {});
  }, []);

  return <video ref={video} muted loop playsInline preload="none" aria-hidden="true" className="absolute inset-0 size-full object-cover" />;
}
