import Image from "next/image";
import Link from "next/link";
import { closing } from "@/data/about";
import styles from "@/app/about/AboutPage.module.css";

export default function AboutClosing() {
  return (
    <section className={styles.closing} aria-labelledby="about-closing-title">
      <div className={styles.closingImage}>
        <Image src={closing.image.src} alt={closing.image.alt} fill unoptimized sizes="(max-width: 700px) 100vw, 60vw" />
      </div>
      <div className={styles.closingHeading}>
        <h2 id="about-closing-title">{closing.title}</h2>
        <p>{closing.text}</p>
      </div>
      <div className={styles.closingBottom}>
        <p>{closing.tagline}</p>
        <Link href={closing.cta.href}>{closing.cta.label}<span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  );
}
