"use client";

import { useCallback, useEffect, useId, useReducer, useRef } from "react";
import { initialMagnifierState, magnifierGeometry, magnifierState } from "@/lib/mockup-magnifier";

export default function MockupMagnifier({ children }) {
  const surface = useRef(null);
  const lens = useRef(null);
  const position = useRef({ x: 0.5, y: 0.5 });
  const helpId = useId();
  const surfaceId = useId();
  const [state, dispatch] = useReducer(magnifierState, initialMagnifierState);
  const visible = state.enabled && (state.hovering || state.manual);

  const move = useCallback((x, y) => {
    const element = surface.current;
    if (!element || !lens.current) return;
    const { width, height } = element.getBoundingClientRect();
    const geometry = magnifierGeometry({ width, height, lensSize: lens.current.offsetWidth, x, y });
    if (!geometry) return;
    position.current = { x: geometry.x, y: geometry.y };
    element.style.setProperty("--lens-x", `${geometry.left}px`);
    element.style.setProperty("--lens-y", `${geometry.top}px`);
    element.style.setProperty("--art-width", `${width}px`);
    element.style.setProperty("--art-height", `${height}px`);
    element.style.setProperty("--art-x", `${geometry.artX}px`);
    element.style.setProperty("--art-y", `${geometry.artY}px`);
  }, []);

  useEffect(() => {
    const element = surface.current;
    const resize = new ResizeObserver(() => {
      const { width, height } = element.getBoundingClientRect();
      move(position.current.x * width, position.current.y * height);
    });
    resize.observe(element);
    return () => resize.disconnect();
  }, [move]);
  function point(event) {
    const rect = surface.current.getBoundingClientRect();
    move(event.clientX - rect.left, event.clientY - rect.top);
  }
  function hover(event) {
    if (!state.enabled) return;
    if (event.pointerType === "touch") {
      if (event.buttons) { point(event); dispatch("manual"); }
      return;
    }
    point(event);
    dispatch("hover");
  }
  function toggle() {
    const {width,height} = surface.current.getBoundingClientRect();
    move(position.current.x * width, position.current.y * height);
    dispatch("toggle");
    if (!state.enabled) surface.current.focus({ preventScroll: true });
  }
  function key(event) {
    if (event.key === "Escape" && visible) {
      event.preventDefault(); event.stopPropagation(); dispatch("disable"); return;
    }
    const directions = { ArrowLeft: [-0.05,0], ArrowRight: [0.05,0], ArrowUp: [0,-0.05], ArrowDown: [0,0.05] };
    if (!state.enabled || !directions[event.key]) return;
    event.preventDefault();
    const {width,height} = surface.current.getBoundingClientRect();
    move((position.current.x + directions[event.key][0]) * width, (position.current.y + directions[event.key][1]) * height);
    dispatch("manual");
  }
  return <div>
    <div ref={surface} id={surfaceId} tabIndex={0} role="region" aria-label="Personalised cover magnifier" aria-describedby={helpId}
      onKeyDown={key} onPointerEnter={hover} onPointerMove={hover} onPointerLeave={event => dispatch(event.pointerType === "touch" ? "leave" : "mouse-leave")}
      onPointerCancel={() => dispatch("leave")} onPointerDown={event => { if (state.enabled && event.pointerType === "touch") { point(event); dispatch("manual"); } }}
      className={`relative h-[min(72svh,680px)] min-h-80 overflow-hidden rounded-sm bg-[#f3f1ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${visible ? "cursor-none" : state.enabled ? "cursor-zoom-in" : "cursor-auto"}`}>
      <div className="absolute inset-4 sm:inset-6">{children}</div>
      <div ref={lens} aria-hidden="true" className={`pointer-events-none absolute left-[var(--lens-x,50%)] top-[var(--lens-y,50%)] size-40 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-2 border-white/90 bg-[#f3f1ec] ring-1 ring-neutral-400/60 sm:size-48 ${visible ? "visible" : "invisible"}`}>
        <div className="absolute left-0 top-0 h-[var(--art-height)] w-[var(--art-width)] origin-top-left" style={{ transform: "translate(var(--art-x), var(--art-y)) scale(2.5)" }}>
          <div className="absolute inset-4 sm:inset-6">{children}</div>
        </div>
      </div>
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p id={helpId} className="text-xs leading-relaxed text-neutral-500">{state.enabled ? "Hover or tap the cover to magnify. Use arrow keys when the preview is focused. Press Escape to turn off magnification." : "Magnifier off. Turn it on to inspect the cover details."}</p>
      <button type="button" aria-pressed={state.enabled} aria-controls={surfaceId} onClick={toggle} className="shrink-0 rounded-sm border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-blue-600">{state.enabled ? "Turn off magnifier" : "Turn on magnifier"}</button>
    </div>
  </div>;
}
