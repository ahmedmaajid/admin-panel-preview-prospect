"use client";

import { useEffect, useRef } from "react";
import { editorialMedia, videoDelivery, videoPoster } from "@/config/editorial-media";

export default function GiftVideo() {
  const ref = useRef(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!video.src) video.src = videoDelivery(editorialMedia.book, 900);
        video.play().catch(() => {});
      } else video.pause();
    }, { threshold: 0.2 });
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, []);
  return <video ref={ref} muted loop playsInline preload="none" poster={videoPoster(editorialMedia.book, 900)} aria-label="Hands opening a floral Colour Press book" className="absolute inset-0 size-full object-cover" />;
}
