"use client";

import { useEffect, useRef, useState } from "react";
import { editorialMedia, videoDelivery } from "@/config/editorial-media";

export default function HeroVideo() {
  const video = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = video.current;
    if (!element) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = navigator.connection?.saveData === true;
    let isVisible = false;
    let hasSource = false;
    const playWhenAllowed = () => {
      if (!isVisible || document.hidden || motion.matches || saveData) {
        element.pause();
        return;
      }
      if (!hasSource) {
        element.src = videoDelivery(editorialMedia.flatlay, 720, "auto:eco");
        element.load();
        hasSource = true;
      }
      element.play().catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      playWhenAllowed();
    }, { threshold: 0.01 });
    observer.observe(element);
    const visibility = () => playWhenAllowed();
    const motionChange = () => playWhenAllowed();
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", motionChange);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", motionChange);
      element.pause();
    };
  }, []);

  if (failed) return null;

  return (
    <video
      ref={video}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      onError={() => setFailed(true)}
      className="absolute inset-0 size-full object-cover"
    />
  );
}
