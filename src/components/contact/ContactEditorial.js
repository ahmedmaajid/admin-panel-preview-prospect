"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { contact } from "@/data/contact";
import styles from "./ContactEditorial.module.css";

const rowOrder = ["WhatsApp orders", "Email", "Instagram", "Pickup", "Making time"];

export default function ContactEditorial() {
  const [open, setOpen] = useState(0);
  const rows = rowOrder
    .map((title) => contact.blocks.find((block) => block.title === title))
    .filter(Boolean);

  return (
    <main id="main" className={styles.page}>
      <section className={styles.hero} aria-labelledby="contact-heading">
        <div className={styles.titleFrame}>
          <h1 id="contact-heading">Contact us</h1>
        </div>
        <div className={styles.heroContent}>
          <p className={styles.lead}>Questions, ideas, or something personal? We&apos;d love to hear from you.</p>
          <p className={styles.intro}>{contact.intro}</p>
          <figure className={styles.heroPhoto}>
            <Image
              src="/images/contact/contact-planner.jpg"
              alt="A floral 2027 planner with a silver pen resting on top"
              fill
              sizes="(max-width: 700px) 100vw, (max-width: 1050px) 40vw, 32vw"
              className={styles.photoImage}
              priority
            />
          </figure>
        </div>
      </section>

      <section className={styles.contactSection} aria-label="Contact details">
        <ol className={styles.contactList}>
          {rows.map((block, index) => (
            <li className={styles.contactRow} key={block.title}>
              <span className={styles.rowNumber}>{String(index + 1).padStart(2, "0")}.</span>
              <h2 className={styles.rowTitle}>{block.title}</h2>
              <div className={styles.rowContent}>
                {block.href ? (
                  <a
                    className={styles.rowLink}
                    href={block.href}
                    target={block.href.startsWith("http") ? "_blank" : undefined}
                    rel={block.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  >
                    <span className={styles.rowLinkText}>{block.lines[0]}</span>
                    <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.3} />
                  </a>
                ) : (
                  <p className={styles.rowValue}>{block.lines[0]}</p>
                )}
                {block.lines.slice(1).map((line) => (
                  <p className={styles.rowNote} key={line}>{line}</p>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.faqSection} aria-labelledby="faq-heading">
        <h2 className={styles.faqHeading} id="faq-heading">Frequently asked questions</h2>
        <ol className={styles.faqList}>
          {contact.faqs.map((item, index) => (
            <li className={styles.faqItem} key={item.q} data-open={open === index}>
              <h3>
                <button
                  className={styles.faqButton}
                  type="button"
                  id={`contact-faq-question-${index}`}
                  aria-expanded={open === index}
                  aria-controls={`contact-faq-answer-${index}`}
                  onClick={() => setOpen(open === index ? -1 : index)}
                >
                  <span className={styles.faqNumber}>{String(index + 1).padStart(2, "0")}.</span>
                  <span className={styles.faqQuestion}>{item.q}</span>
                  <Plus className={styles.faqIcon} size={18} strokeWidth={1.4} aria-hidden="true" />
                </button>
              </h3>
              <div
                className={styles.faqAnswer}
                id={`contact-faq-answer-${index}`}
                role="region"
                aria-labelledby={`contact-faq-question-${index}`}
                aria-hidden={open !== index}
                inert={open !== index}
              >
                <p>{item.a}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link className={styles.allFaqs} href={contact.faqLink.href}>
          {contact.faqLink.label}<ArrowUpRight size={15} strokeWidth={1.3} aria-hidden="true" />
        </Link>
      </section>

      <section className={styles.cta} aria-label="Start your order">
        <p>Something made just for you.</p>
        <a href={contact.closing.href} target="_blank" rel="noopener noreferrer">
          {contact.closing.text}<ArrowUpRight size={36} strokeWidth={1.2} aria-hidden="true" />
        </a>
      </section>
    </main>
  );
}
