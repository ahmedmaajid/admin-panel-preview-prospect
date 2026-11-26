"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { editorialMedia, videoDelivery, videoPoster } from "@/config/editorial-media";
import VideoPlayButton from "./VideoPlayButton";

export default function GiftVideo() {
  const ref = useRef(null);
  const [requested, setRequested] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || !requested) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.2 });
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, [requested]);

  const poster = videoPoster(editorialMedia.book);

  return (
    <>
      {!requested && (
        <>
          <Image
            src={poster}
            alt=""
            fill
            sizes="(min-width: 440px) 440px, 100vw"
            className="object-cover"
          />
          <VideoPlayButton
            label="hands opening a floral Colour Press book"
            animatedRing
            onClick={() => {
              setFailed(false);
              setRequested(true);
            }}
          />
          {failed && <span role="status" className="absolute right-3 bottom-3 left-3 z-[6] rounded bg-black/65 px-3 py-2 text-left font-glacial text-sm text-white">Video could not load. The preview image is still available.</span>}
        </>
      )}
      {requested && (
        <video
          ref={ref}
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          poster={poster}
          aria-label="Hands opening a floral Colour Press book"
          onError={() => {
            setFailed(true);
            setRequested(false);
          }}
          className="absolute inset-0 size-full object-cover"
        >
          <source src={videoDelivery(editorialMedia.book)} />
        </video>
      )}
    </>
  );
}
