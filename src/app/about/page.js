import Image from "next/image";
import AboutSlider from "@/components/about/AboutSlider";
import AboutClosing from "@/components/about/AboutClosing";
import { aboutMeta, opening } from "@/data/about";
import { supportMetadata, supportSchema } from "@/lib/support-seo";
import styles from "./AboutPage.module.css";

export const metadata = supportMetadata("/about", "About Colour Press", aboutMeta.description);

const steps = [
  ["1. Choose a format", "A daily or weekly planner, a dated diary or a notebook."],
  ["2. Build it", "Pick a cover, a binding and the pages that suit your pen."],
  ["3. Make it yours", "Add your name, or send your own design."],
  ["4. We make it", "Personalised pieces take 7 to 10 working days."],
];

const products = [
  ["2027 Year Planners", "Including the Premium Collection, made around your year."],
  ["Notebooks", "For notes, ideas and everyday lists."],
  ["Personalised stationery", "Finished with your name."],
  ["Gift sets", "Stationery put together for giving."],
  ["Corporate gifting", "Stationery for teams and clients."],
];

const contact = [
  ["Email", <a key="e" href="mailto:shop.colourpress@gmail.com">shop.colourpress@gmail.com</a>],
  ["Phone", <a key="p" href="tel:+94778773907">+94 77 877 3907</a>],
];

const heroShots = [
  ["/images/about-hero/hero-1.jpg", "2027 planner with pen", "2027 Year Planners", "01"],
  ["/images/about-hero/hero-2.jpg", "Notebook with floral cover", "Notebooks", "02"],
  ["/images/about-hero/hero-3.jpg", "Floral notebooks", "Floral covers", "03"],
  ["/images/about-hero/hero-4.jpg", "2027 planners", "Personalised planning", "04"],
];

function Ruled({ title, rows }) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      <ul className={styles.body}>
        {rows.map(([name, text]) => (
          <li key={name}><h3>{name}</h3><p>{text}</p></li>
        ))}
      </ul>
    </section>
  );
}

export default function AboutPage() {
  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(supportSchema("/about", "About Colour Press", metadata.description)).replace(/</g, "\\u003c") }} />
      <header className={styles.hero}>
        <div className={styles.strip}><span>Made to order</span><span>Printed and bound by hand</span><span>2027 collection</span></div>
        <h1>About Colour Press</h1>
        <p id="about-opening" className={styles.intro}>{opening[0]}</p>
        <div className={styles.shots}>
          {heroShots.map(([src, alt, label, number]) => (
            <figure className={styles.shot} key={src}>
              <div className={styles.shotImage}><Image src={src} alt={alt} fill sizes="(max-width: 700px) 50vw, 25vw" priority /></div>
              <figcaption><span>{label}</span><span>{number}</span></figcaption>
            </figure>
          ))}
        </div>
      </header>

      <section className={styles.approach} aria-labelledby="about-approach-title">
        <p className={styles.label}>Our approach</p>
        <h2 id="about-approach-title">Your style. Your layout. Your kind of planning.</h2>
        <div className={styles.approachCols}>
          <p className={styles.lead}>At Colour Press, we bring together a diverse world of designs, flexible layouts and personalisation options to suit your style and the way you work.</p>
          <p>Our planners and notebooks help you stay organised, boost productivity and turn everyday plans into meaningful progress. Made to order and finished with care, each piece is designed to make planning feel personal.</p>
        </div>
        <p className={`${styles.label} ${styles.next}`}>Make it yours</p>
        <p className={styles.say}>Choose a daily or weekly planner, a dated diary or a notebook, then pick a cover, a binding and the pages that suit your pen.</p>
        <p className={styles.approachOutro}>Or send your own design, and we will make it into a book that is yours alone.</p>
      </section>

      <AboutSlider />

      <Ruled title="How yours is made" rows={steps} />
      <Ruled title="What we make" rows={products} />
      <Ruled title="Talk to us" rows={contact} />

      <AboutClosing />
    </main>
  );
}
