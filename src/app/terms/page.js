import Image from "next/image";
import { termsPage } from "@/data/terms";
import { supportMetadata, supportSchema } from "@/lib/support-seo";
import { site } from "@/lib/site";
import styles from "@/components/legal/EditorialPolicy.module.css";

export const metadata = supportMetadata(
  "/terms",
  "Terms and conditions",
  "Read Colour Press terms for personalised stationery orders, pricing, payments, delivery, pickup and corporate orders in Sri Lanka.",
);

const sectionLabels = {
  about: "The basics",
  orders: "Placing an order",
  personalisation: "Your details",
  pricing: "Money",
  delivery: "Getting it to you",
  production: "Timing",
  "bulk-discounts": "Quantity",
  corporate: "For teams",
  refunds: "Policy",
  contact: "Get in touch",
};

const refundHeadings = new Set([
  "Cancellations",
  "Returns and Exchanges",
  "Refund Eligibility",
  "Refund Processing",
  "Customised Orders",
]);

function TermsParagraph({ paragraph }) {
  if (typeof paragraph !== "string") {
    return (
      <p>
        {paragraph.prefix}
        <a href={paragraph.href} target="_blank" rel="noopener noreferrer">
          {paragraph.linkLabel}
        </a>
        {paragraph.suffix}
      </p>
    );
  }

  const colon = paragraph.indexOf(":");
  const heading = colon > 0 ? paragraph.slice(0, colon) : "";
  if (refundHeadings.has(heading)) {
    return (
      <p>
        <strong>{heading}:</strong>{paragraph.slice(colon + 1)}
      </p>
    );
  }

  return <p>{paragraph}</p>;
}

export default function TermsPage() {
  const updated = termsPage.meta.find((item) => item.label === "Last updated")?.value;

  return (
    <main id="main" className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            supportSchema("/terms", "Terms and conditions", metadata.description),
          ).replace(/</g, "\\u003c"),
        }}
      />

      <header className={`${styles.width} ${styles.mast}`}>
        <div className={styles.mastTop}>
          <p>Colour Press Stationery</p>
          <p>Last updated {updated}</p>
        </div>
        <h1>Terms &amp;<br />conditions</h1>
      </header>

      <section className={`${styles.width} ${styles.heroStory}`} aria-label="Before you order">
        <div className={styles.heroStoryCopy}>
          <h2>The details behind every order.</h2>
          <p>{termsPage.intro}</p>
        </div>
        <figure className={styles.cover}>
          <Image
            src="/images/products/hd/hardcover-planner-mustard-pattern-styled.webp"
            alt="A Colour Press planner made to order"
            fill
            priority
            sizes="(max-width: 860px) 100vw, 67vw"
          />
        </figure>
        <div className={styles.heroCaptions}>
          <p>Ordering, personalisation, pricing and delivery.</p>
          <p>Made to order, personalised for you.</p>
        </div>
      </section>

      <div className={`${styles.width} ${styles.read}`}>
        <aside className={styles.contents} aria-label="On this page">
          <h2>On this page</h2>
          <nav>
            <ol>
              {termsPage.sections.map((section, index) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className={styles.sections} aria-label="Terms and conditions details">
          {termsPage.sections.map((section, index) => (
            <section
              className={styles.section}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              key={section.id}
            >
              <div className={styles.sectionMeta}>
                <span className={styles.sectionNumber}>{String(index + 1).padStart(2, "0")}</span>
                <span className={styles.sectionLabel}>{sectionLabels[section.id] || "Terms"}</span>
              </div>
              <div className={styles.sectionCopy}>
                <h2 id={`${section.id}-title`}>{section.title}</h2>
                {section.body.map((paragraph, paragraphIndex) => (
                  <TermsParagraph key={paragraphIndex} paragraph={paragraph} />
                ))}
              </div>
            </section>
          ))}
        </article>
      </div>

      <section className={`${styles.width} ${styles.contact}`} aria-label="Questions about these terms">
        <p>Still have a question?</p>
        <a href={`mailto:${site.contact.email}?subject=Terms%20question`}>Let&apos;s talk about it</a>
      </section>
    </main>
  );
}
