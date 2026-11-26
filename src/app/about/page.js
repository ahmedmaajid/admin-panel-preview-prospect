import { editorialMedia, plannerImage, videoPoster } from "@/config/editorial-media";
import Image from "next/image";
import AboutText from "@/components/about/AboutText";
import AboutMedia from "@/components/about/AboutMedia";
import AboutSlider from "@/components/about/AboutSlider";
import AboutClosing from "@/components/about/AboutClosing";
import { aboutMeta, opening, second } from "@/data/about";
import { supportMetadata, supportSchema } from "@/lib/support-seo";
import styles from "./AboutPage.module.css";

export const metadata = supportMetadata("/about", "About Colour Press", aboutMeta.description);

export default function AboutPage() {
  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(supportSchema("/about", "About Colour Press", metadata.description)).replace(/</g, "\\u003c") }} />
      <header className={styles.hero}>
        <div className={styles.collage} aria-hidden="true">
          <div><Image src={videoPoster(editorialMedia.flatlay, 900)} alt="" fill unoptimized loading="eager" sizes="25vw" /></div>
          <div><Image src={videoPoster(editorialMedia.book, 900)} alt="" fill unoptimized loading="eager" sizes="25vw" /></div>
          <div><Image src={videoPoster(editorialMedia.collection, 900)} alt="" fill unoptimized loading="eager" sizes="25vw" /></div>
          <div><Image src={plannerImage(900)} alt="" fill unoptimized loading="eager" sizes="25vw" /></div>
        </div>
        <div className={styles.heroCopy}>
          <h1>ABOUT <span>COLOUR PRESS</span></h1>
          <p id="about-opening">{opening[0]}</p>
        </div>
      </header>
      <AboutMedia />
      <AboutText lines={second} id="about-second" />
      <AboutSlider />
      <AboutClosing />
    </main>
  );
}
