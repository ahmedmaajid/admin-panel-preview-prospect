import Image from "next/image";
import { hero } from "@/data/corporate";
import s from "@/app/corporate/CorporatePage.module.css";

export default function CorporateHero() {
  return (
    <header className={s.hero}>
      <div className={s.heroStage}>
        <p className={s.heroKicker}>Colour Press / Made to order</p>
        <h1>Corporate gifting</h1>
        <div className={s.heroArtwork}>
          <Image
            src="/images/corporate/corporate-hero-1.png"
            alt="Five models carrying Colour Press notebooks"
            fill
            priority
            sizes="(min-width: 900px) 100vw, 120vw"
          />
        </div>
        <div className={s.heroDetails}>
          <a href="#quote" className={s.heroAction}>
            Request a quote <span aria-hidden="true">↗</span>
          </a>
          <div className={s.heroStatement}>
            <h2>Made for your people</h2>
            <p>{hero.title}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
