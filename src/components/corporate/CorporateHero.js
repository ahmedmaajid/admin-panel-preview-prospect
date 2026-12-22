import Image from "next/image";
import { hero } from "@/data/corporate";
import s from "@/app/corporate/CorporatePage.module.css";

export default function CorporateHero() {
  return (
    <header className={s.hero}>
      <div className={s.heroInner}>
        <div className={s.folio}><span>Colour Press / Made to order</span></div>
        <h1 className={s.heroTitle}>Corporate gifting</h1>
        <div className={s.heroArtwork}>
          <Image
            src="/images/corporate/corporate-hero-1.png"
            alt="Five models carrying Colour Press notebooks"
            fill
            priority
            sizes="(min-width: 900px) 760px, 100vw"
          />
        </div>
        <div className={s.heroDeck}>
          <h2>Made for your people</h2>
          <p>{hero.title}</p>
          <a href="#quote" className={s.heroAction}>Request a quote <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </header>
  );
}
