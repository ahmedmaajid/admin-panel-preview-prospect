import Image from "next/image";
import { privacyPage } from "@/data/privacy";
import { site } from "@/lib/site";
import { supportSchema } from "@/lib/support-seo";
import styles from "@/components/legal/EditorialPolicy.module.css";

const description = "How Colour Press uses your order details, personalisation information and browser storage, explained in plain English.";

export const metadata = {
  title: "Privacy policy",
  description,
  alternates: { canonical: "/privacy" },
  robots: { index: true, follow: true },
  openGraph: {
    title: `Privacy policy | ${site.shortName}`,
    description,
    url: "/privacy",
    type: "website",
    siteName: site.name,
    images: [{ url: site.ogImage }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Privacy policy | ${site.shortName}`,
    description,
    images: [site.ogImage],
  },
};

const sectionLabels = [
  "Information",
  "How we use it",
  "Sharing details",
  "Your browser",
  "Keeping details",
  "Your choices",
  "Contact",
];

export default function PrivacyPage() {
  const updated = privacyPage.meta.find((item) => item.label === "Last updated")?.value;
  const sectionCount = String(privacyPage.sections.length).padStart(2, "0");

  return (
    <main id="main" className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(supportSchema("/privacy", "Privacy policy", description)).replace(/</g, "\\u003c"),
        }}
      />

      <header className={`${styles.width} ${styles.mast}`}>
        <div className={styles.mastTop}>
          <p>Colour Press Stationery</p>
          <p>Last updated {updated}</p>
        </div>
        <h1>Privacy<br />policy</h1>
      </header>

      <section className={`${styles.width} ${styles.heroStory}`} aria-label="Your information">
        <div className={styles.heroStoryCopy}>
          <h2>How we look after the details you share with us.</h2>
          <p>{privacyPage.intro}</p>
        </div>
        <figure className={styles.cover}>
          <Image
            src="/images/home/hero.webp"
            alt="Colour Press notebook on soft fabric"
            fill
            priority
            sizes="(max-width: 860px) 100vw, 67vw"
          />
        </figure>
        <div className={styles.heroCaptions}>
          <p>What you share, why we need it, and the choices you have.</p>
          <p>Your details, treated with care.</p>
        </div>
      </section>

      <div className={`${styles.width} ${styles.read}`}>
        <aside className={styles.contents} aria-label="On this page">
          <h2>On this page</h2>
          <nav>
            <ol>
              {privacyPage.sections.map((section, index) => {
                const [, title] = section.title.split(" / ");
                return (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      {title}
                    </a>
                  </li>
                );
              })}
            </ol>
          </nav>
        </aside>

        <article className={styles.sections} aria-label="Privacy policy details">
          {privacyPage.sections.map((section, index) => {
            const [, title] = section.title.split(" / ");
            return (
              <section
                className={styles.section}
                id={section.id}
                aria-labelledby={`${section.id}-title`}
                key={section.id}
              >
                <div className={styles.sectionMeta}>
                  <span className={styles.sectionNumber}>{String(index + 1).padStart(2, "0")}</span>
                  <span className={styles.sectionLabel}>{sectionLabels[index]}</span>
                </div>
                <div className={styles.sectionCopy}>
                  <h2 id={`${section.id}-title`}>{title}</h2>
                  {section.body.map((paragraph, paragraphIndex) => (
                    <p key={paragraphIndex}>{paragraph}</p>
                  ))}
                </div>
              </section>
            );
          })}
        </article>
      </div>

      <section className={`${styles.width} ${styles.contact}`} aria-label="Privacy questions">
        <p>Still have a question?</p>
        <a href={`mailto:${site.contact.email}?subject=Privacy%20question`}>Let&apos;s talk about it</a>
      </section>
    </main>
  );
}