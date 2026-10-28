import Image from "next/image";
import { termsPage } from "@/data/terms";
import { supportMetadata, supportSchema } from "@/lib/support-seo";
import { site } from "@/lib/site";
import styles from "@/components/legal/EditorialLegal.module.css";

export const metadata = supportMetadata("/terms", "Terms and conditions", "Read Colour Press terms for personalised stationery orders, pricing, payments, delivery, pickup and corporate orders in Sri Lanka.");

export default function TermsPage() {
  const updated = termsPage.meta.find((item) => item.label === "Last updated")?.value;
  const sectionCount = String(termsPage.sections.length).padStart(2, "0");

  return (
    <main id="main" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(supportSchema("/terms", "Terms and conditions", metadata.description)).replace(/</g, "\\u003c") }} />
      <header data-legal-hero className={styles.hero}>
        <div className={styles.heroTop}>
          <span>{termsPage.code} / Colour Press</span>
          <span>Last updated {updated}</span>
        </div>
        <h1>TERMS &amp; <span>CONDITIONS</span></h1>
        <div className={styles.heroBottom}>
          <p>The details behind every order.</p>
          <span>01 — {sectionCount}</span>
        </div>
        <div className={styles.heroImage}>
          <Image src="/images/products/hd/hardcover-planner-mustard-pattern-styled.webp" alt="Personalised Colour Press planner on soft fabric" fill priority sizes="(max-width: 700px) 100vw, 34vw" />
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.introBlock}>
          <p className={styles.eyebrow}>Before you order</p>
          <p className={styles.intro}>{termsPage.intro}</p>
        </div>

        <div className={styles.policyGrid}>
          <aside className={styles.sidebar} aria-label="On this page">
            <p>On this page</p>
            <nav>
              {termsPage.sections.map((section, index) => (
                <a href={`#${section.id}`} key={section.id}>{String(index + 1).padStart(2, "0")} / {section.title}</a>
              ))}
            </nav>
          </aside>

          <article className={styles.sections} aria-label="Terms and conditions details">
            {termsPage.sections.map((section, index) => (
              <section id={section.id} className={styles.section} aria-labelledby={`${section.id}-title`} key={section.id}>
                <span className={styles.sectionNumber}>{String(index + 1).padStart(2, "0")} / {sectionCount}</span>
                <div>
                  <h2 id={`${section.id}-title`}>{section.title}</h2>
                  {section.body.map((paragraph, paragraphIndex) => (
                    <p key={paragraphIndex}>
                      {typeof paragraph === "string" ? paragraph : (
                        <>{paragraph.prefix}<a className={styles.inlineLink} href={paragraph.href} target="_blank" rel="noopener noreferrer">{paragraph.linkLabel}</a>{paragraph.suffix}</>
                      )}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </article>
        </div>

        <div className={styles.contactBlock}>
          <p>Still have a question?</p>
          <a href={`mailto:${site.contact.email}?subject=Terms%20question`}>Let’s talk about it <span aria-hidden="true">↗</span></a>
          <span>{site.contact.email}</span>
        </div>
      </div>
    </main>
  );
}
