import Image from "next/image";
import { media } from "@/data/about";
import styles from "@/app/about/AboutPage.module.css";

export default function AboutMedia() {
  return (
    <section className={styles.media} aria-label="Our approach">
      <div className={styles.mediaPhoto}>
        <Image src={media.image.src} alt={media.image.alt} fill unoptimized sizes="(max-width: 900px) 100vw, 54vw" />
      </div>
      <div className={styles.mediaCopy}>
        {media.text.map((t) => <p key={t}>{t}</p>)}
      </div>
    </section>
  );
}
