"use client";

import { useEffect, useRef } from "react";
import { editorialMedia, videoDelivery } from "@/config/editorial-media";

export default function HeroVideo() {
  const video = useRef(null);

  useEffect(() => {
    const element = video.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;
    element.src = videoDelivery(editorialMedia.flatlay, 720);
    element.play().catch(() => {});
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !document.hidden) element.play().catch(() => {});
      else element.pause();
    });
    observer.observe(element);
    const visibility = () => {
      if (document.hidden) element.pause();
      else if (element.getBoundingClientRect().bottom > 0) element.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      element.pause();
    };
  }, []);

  return <video ref={video} muted loop playsInline preload="none" aria-hidden="true" className="absolute inset-0 size-full object-cover" />;
}
