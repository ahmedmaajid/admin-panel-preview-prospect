"use client";

import { useState } from "react";
import Image from "next/image";
import { makeIntro, services } from "@/data/corporate";
import { btn, wrap } from "./styles";

const fade = "transition-opacity duration-500 ease-smooth";

export default function WhatWeMake() {
  const [active, setActive] = useState(0);

  return (
    <section className="py-16 lg:py-[120px]" aria-labelledby="make-title">
      <div className={`${wrap} grid gap-10 lg:grid-cols-[1fr_.977fr] lg:gap-16`}>
        <div className="order-2 grid w-full grid-cols-[1fr_40px] gap-1 lg:grid-cols-[1fr_32px] lg:order-1 lg:w-full lg:max-w-[396px] lg:justify-self-center">
          <div className="relative aspect-[448/648] overflow-hidden" aria-live="polite">
            {services.map((s, i) => (
              <Image key={s.id} src={s.image} alt={i === active ? s.name : ""} fill sizes="(min-width:1024px) 360px, 90vw"
                className={`object-cover ${fade} ${i === active ? "opacity-100" : "opacity-0"}`} />
            ))}
          </div>
          <div className="flex flex-col justify-end gap-1">
            {services.map((s, i) => (
              <button key={s.id} type="button" aria-label={s.name} aria-pressed={i === active} onClick={() => setActive(i)}
                className={`relative h-14 w-10 overflow-hidden lg:h-[45px] lg:w-8 ${fade} ${i === active ? "opacity-100" : "opacity-30 hover:opacity-60"}`}>
                <Image src={s.image} alt="" fill sizes="40px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="order-1 flex flex-col lg:order-2 lg:justify-between">
          <div>
            <h2 id="make-title" className="font-montreal text-[13px] font-normal tracking-tight text-ink opacity-60">{makeIntro.title}</h2>
            <ul className="mt-6 lg:mt-10">
              {services.map((s, i) => {
                const on = i === active;
                return (
                  <li key={s.id}>
                    <button type="button" aria-pressed={on} onClick={() => setActive(i)} onMouseEnter={() => setActive(i)}
                      className={`relative block py-1 text-left font-montreal text-[30px] leading-[32px] font-normal text-ink transition-[opacity,padding] duration-500 ease-smooth lg:text-[40px] lg:leading-[44px] ${on ? "pl-10 opacity-100" : "opacity-50 hover:pl-2 hover:opacity-100"}`}>
                      <span aria-hidden="true" className={`absolute top-1/2 left-0 h-[3px] w-8 -translate-y-1/2 bg-ink transition-[translate,opacity] duration-500 ease-smooth ${on ? "translate-x-0 opacity-100 delay-200" : "-translate-x-3 opacity-0"}`} />
                      {s.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-8 grid lg:mt-12">
            {services.map((s, i) => (
              <div key={s.id} aria-hidden={i !== active} className={`[grid-area:1/1] ${fade} ${i === active ? "opacity-100" : "pointer-events-none opacity-0"}`}>
                <p className="max-w-[368px] text-[16px] leading-[21px] text-ink">{s.text}</p>
                <a href="#quote" tabIndex={i === active ? 0 : -1} className={`${btn} mt-5 font-montreal`}>{makeIntro.cta}</a>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
