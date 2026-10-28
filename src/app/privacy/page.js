import Image from "next/image";
import { privacyPage } from "@/data/privacy";
import { site } from "@/lib/site";
import { supportSchema } from "@/lib/support-seo";
import styles from "@/components/legal/EditorialLegal.module.css";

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

export default function PrivacyPage() {
  const updated = privacyPage.meta.find((item) => item.label === "Last updated")?.value;

  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(supportSchema("/privacy", "Privacy policy", description)).replace(/</g, "\\u003c") }} />
      <header data-legal-hero className={styles.hero}>
        <div className={styles.heroTop}>
          <span>{privacyPage.code} / Colour Press</span>
          <span>Last updated {updated}</span>
        </div>
        <h1>PRIVACY <span>POLICY</span></h1>
        <div className={styles.heroBottom}>
          <p>How we look after the details you share with us.</p>
          <span>01 — 07</span>
        </div>
        <div className={styles.heroImage}>
          <Image src="/images/home/hero.webp" alt="Colour Press notebook on soft fabric" fill priority sizes="(max-width: 700px) 100vw, 34vw" />
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.introBlock}>
          <p className={styles.eyebrow}>Your information</p>
          <p className={styles.intro}>{privacyPage.intro}</p>
        </div>

        <div className={styles.policyGrid}>
          <aside className={styles.sidebar} aria-label="On this page">
            <p>On this page</p>
            <nav>
              {privacyPage.sections.map((section) => (
                <a href={`#${section.id}`} key={section.id}>{section.title}</a>
              ))}
            </nav>
          </aside>

          <article className={styles.sections} aria-label="Privacy policy details">
            {privacyPage.sections.map((section) => {
              const [number, title] = section.title.split(" / ");
              return (
                <section id={section.id} className={styles.section} aria-labelledby={`${section.id}-title`} key={section.id}>
                  <span className={styles.sectionNumber}>{number} / 07</span>
                  <div>
                    <h2 id={`${section.id}-title`}>{title}</h2>
                    {section.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                  </div>
                </section>
              );
            })}
          </article>
        </div>

        <div className={styles.contactBlock}>
          <p>Still have a question?</p>
          <a href={`mailto:${site.contact.email}?subject=Privacy%20question`}>Let’s talk about it <span aria-hidden="true">↗</span></a>
          <span>{site.contact.email}</span>
        </div>
      </div>
    </main>
  );
}
