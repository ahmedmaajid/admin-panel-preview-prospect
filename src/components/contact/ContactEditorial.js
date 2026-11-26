"use client";
import { plannerImage } from "@/config/editorial-media";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { contact } from "@/data/contact";
import styles from "./ContactEditorial.module.css";

export default function ContactEditorial() {
  const [open, setOpen] = useState(0);
  const { intro, blocks, faqs, faqLink, closing } = contact;
  const methods = blocks.filter((block) => block.href);
  const details = blocks.filter((block) => !block.href);

  return (
    <main id="main" className={styles.page}>
      <div className={styles.canvas}>
        <section className={styles.editorial} aria-labelledby="contact-heading">
          <div className={styles.titleRow}>
            <h1 id="contact-heading">CONTACT US</h1>
          </div>

          <div className={styles.photo}>
            <Image
              src={plannerImage(900)}
              alt="A floral 2027 Colour Press planner with a pen on a wooden table"
              fill
              unoptimized
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 800px) 100vw, 43vw"
            />
          </div>

          <div className={styles.leftColumn}>
            <div className={styles.introRow}>
              <p className={styles.lead}>Questions, ideas, or something personal? We’d love to hear from you.</p>
              <p className={styles.intro}>{intro}</p>
            </div>

            <div className={styles.contactGrid} aria-label="Contact details">
              <div className={styles.methods}>
                {methods.map((block) => (
                  <section className={styles.contactGroup} key={block.title}>
                    <h2>{block.title}</h2>
                    <a href={block.href} target={block.href.startsWith("http") ? "_blank" : undefined} rel={block.href.startsWith("http") ? "noopener noreferrer" : undefined}>
                      {block.lines[0]} <ArrowUpRight size={16} strokeWidth={1.4} aria-hidden="true" />
                    </a>
                    {block.lines[1] && <p>{block.lines[1]}</p>}
                  </section>
                ))}
              </div>
              <div className={styles.details}>
                {details.map((block) => (
                  <section className={styles.contactGroup} key={block.title}>
                    <h2>{block.title}</h2>
                    {block.lines.map((line) => <p key={line}>{line}</p>)}
                  </section>
                ))}
              </div>
            </div>

            <section className={styles.faq} aria-labelledby="faq-heading">
              <h2 id="faq-heading">Frequently asked<br />questions</h2>
              <div className={styles.faqList}>
                {faqs.map((item, index) => (
                  <div className={styles.faqItem} key={item.q} data-open={open === index}>
                    <h3>
                      <button type="button" id={`contact-faq-question-${index}`} aria-expanded={open === index} aria-controls={`contact-faq-answer-${index}`} onClick={() => setOpen(open === index ? -1 : index)}>
                        <span>{item.q}</span><Plus size={18} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </h3>
                    <div className={styles.faqAnswer} id={`contact-faq-answer-${index}`} role="region" aria-labelledby={`contact-faq-question-${index}`} aria-hidden={open !== index} inert={open !== index}>
                      <div><p>{item.a}</p></div>
                    </div>
                  </div>
                ))}
              </div>
              <Link className={styles.moreLink} href={faqLink.href}>{faqLink.label}<ArrowUpRight size={16} strokeWidth={1.4} aria-hidden="true" /></Link>
            </section>
          </div>
        </section>

        <section className={styles.closing} aria-label="Start your order">
          <p>Something made just for you.</p>
          <a href={closing.href} target="_blank" rel="noopener noreferrer">{closing.text}<ArrowUpRight size={26} strokeWidth={1.3} aria-hidden="true" /></a>
        </section>
      </div>
    </main>
  );
}
