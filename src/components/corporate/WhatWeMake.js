import Image from "next/image";
import { makeIntro, services } from "@/data/corporate";
import s from "@/app/corporate/CorporatePage.module.css";

const assets = {
  gifts: "corporate-gifts.png",
  events: "evens-and-weddings.png",
  teams: "teams-and-offices.png",
  logo: "logo-printing.png",
};

export default function WhatWeMake() {
  return (
    <section className={s.make} aria-labelledby="make-title">
      <div className={s.sectionIntro}>
        <p className={s.eyebrow}>Made for every occasion</p>
        <h2 id="make-title">{makeIntro.title}</h2>
        <p>Thoughtful stationery for clients, teams, events and everything in between.</p>
      </div>

      <div className={s.makeRows}>
        {services.slice(0, 4).map((item, index) => (
          <details className={s.makeRow} key={item.id}>
            <summary className={s.makeRowHeader}>
              <span className={s.makeNumber}>{String(index + 1).padStart(2, "0")}</span>
              <span className={s.makeRowName}>{item.name}</span>
              <span className={s.makeRowDescription}>{item.text}</span>
              <span className={s.makeRowMark} aria-hidden="true">+</span>
            </summary>
            <div className={s.makeRowPanel}>
              <p className={s.makeRowNote}>{item.note}</p>
              <div className={s.makePhoto}>
                <Image src={`/images/corporate/what-we-make/${assets[item.id]}`} alt="" fill sizes="(min-width: 800px) 30vw, 90vw" />
              </div>
            </div>
          </details>
        ))}
      </div>

      <a href="#quote" className={s.makeCta}>{makeIntro.cta} <span aria-hidden="true">↗</span></a>
    </section>
  );
}
