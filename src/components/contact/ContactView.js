"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Plus, Mail, MessageCircle, Camera } from "lucide-react";
import { Reveal } from "@/components/legal/LegalPage";
import { contact } from "@/data/contact";
import styles from "./ContactView.module.css";

const methodIcons = { "WhatsApp orders": MessageCircle, Email: Mail, Instagram: Camera };
const methodActions = { "WhatsApp orders": "Message us", Email: "Write to us", Instagram: "Visit Instagram" };

export default function ContactView() {
  const [open, setOpen] = useState(-1);
  const railRef = useRef(null);
  const trackRef = useRef(null);
  const counterRef = useRef(null);
  const { heading, intro, blocks, faqTitle, faqs, faqLink } = contact;

  useEffect(() => {
    const rail = railRef.current;
    const track = trackRef.current;
    const media = window.matchMedia("(max-width: 699px) and (prefers-reduced-motion: no-preference)");
    let travel = 0;
    let frame = 0;
    const scrollRatio = 0.65;

    const update = () => {
      frame = 0;
      if (!media.matches) return;
      const top = parseFloat(getComputedStyle(rail).getPropertyValue("--pin-top")) || 0;
      const distance = Math.min(travel, Math.max(0, (top - rail.getBoundingClientRect().top) / scrollRatio));
      track.style.transform = `translate3d(${-distance}px, 0, 0)`;
      const progress = travel > 0 ? distance / travel : 0;
      counterRef.current.textContent = `${Math.round(progress * (track.children.length - 1)) + 1} / ${track.children.length}`;
    };
    const measure = () => {
      if (!media.matches) {
        delete rail.dataset.pinned;
        rail.style.removeProperty("height");
        track.style.removeProperty("transform");
        return;
      }
      rail.dataset.pinned = "true";
      travel = Math.max(0, track.scrollWidth - track.clientWidth);
      rail.style.height = `${rail.firstElementChild.offsetHeight + travel * scrollRatio}px`;
      update();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Keep keyboard-focused links visible within the pinned sequence.
    const onFocus = (event) => {
      if (!media.matches || !event.target.matches("a")) return;
      const top = parseFloat(getComputedStyle(rail).getPropertyValue("--pin-top")) || 0;
      const distance = Math.min(travel, Math.max(0, event.target.closest("[data-contact-method]")?.offsetLeft - 7 || 0));
      window.scrollTo({ top: window.scrollY + rail.getBoundingClientRect().top - top + distance * scrollRatio, behavior: "instant" });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    media.addEventListener("change", measure);
    track.addEventListener("focusin", onFocus);
    measure();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      media.removeEventListener("change", measure);
      track.removeEventListener("focusin", onFocus);
      delete rail.dataset.pinned;
      rail.style.removeProperty("height");
      track.style.removeProperty("transform");
    };
  }, []);

  return (
    <main id="main" className={styles.page}>
      <header className={styles.hero}>
        <Reveal>
          <h1 id="contact-title">{heading}</h1>
          <p className={styles.subtitle}>A little help, a new idea, or something personal.</p>
        </Reveal>
      </header>
      <div className={styles.container}>
        <section className={styles.overview} aria-label="A note from Colour Press">
          <Reveal>
            <p className={styles.intro}>{intro}</p>
          </Reveal>
        </section>

        <section ref={railRef} className={styles.contactRail} aria-label="Ways to get in touch">
          <div className={styles.railSticky}>
          <div className={styles.railHeading}><h2>Choose how to reach us</h2><span ref={counterRef} aria-hidden="true">1 / 3</span></div>
          <div className={styles.railWindow}>
          <div ref={trackRef} className={styles.methods}>
            {blocks.filter((block) => block.href).map((block) => {
              const Icon = methodIcons[block.title];
              return (
                <div className={styles.method} data-contact-method key={block.title}>
                  <h3>{block.title}</h3>
                  <p className={styles.methodValue}>{block.lines[0]}</p>
                  <p className={styles.methodNote}>{block.lines[1] || (block.title === "Email" ? "For enquiries and order details" : "Our covers, collections and latest work")}</p>
                  <a className={styles.methodAction} href={block.href}
                    target={block.href.startsWith("http") ? "_blank" : undefined}
                    rel={block.href.startsWith("http") ? "noopener noreferrer" : undefined}>
                    <Icon size={16} strokeWidth={1.5} aria-hidden="true" />{methodActions[block.title]}<ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </div>
              );
            })}
          </div>
          </div>
          <p className={styles.railHint}>Scroll to explore our contact options <span aria-hidden="true">→</span></p>
          </div>
        </section>

        <Reveal className={styles.editorialImage}>
          <Image src="/images/products/hd/spiral-planner-ivory-cream-linen.webp"
            alt="Personalised ivory spiral planner on linen" fill sizes="(max-width: 699px) calc(100vw - 48px), 440px" />
        </Reveal>

        <section className={styles.orderSection} aria-labelledby="order-details-title">
          <Reveal><h2 id="order-details-title">Before you order</h2></Reveal>
          <div className={styles.orderDetails}>
          {blocks.filter((block) => !block.href).map((block) => (
            <Reveal className={styles.infoCard} key={block.title}>
              <h3>{block.title}</h3>
              <p className={styles.value}>{block.lines[0]}</p>
              {block.lines.slice(1).map((line) => <p className={styles.detail} key={line}>{line}</p>)}
            </Reveal>
          ))}
          </div>
        </section>

        <section className={styles.faqSection} aria-labelledby="faq-title">
          <Reveal className={styles.faqIntro}>
            <h2 id="faq-title">{faqTitle}</h2>
            <p>A few things you might like to know before ordering.</p>
          </Reveal>
          <Reveal className={styles.questions}>
            {faqs.map((item, index) => (
              <div className={styles.faq} data-open={open === index} key={item.q}>
                <h3><button type="button" aria-expanded={open === index} aria-controls={`contact-faq-${index}`}
                  id={`contact-question-${index}`} onClick={() => setOpen(open === index ? -1 : index)}>
                  <span>{item.q}</span><Plus className={styles.faqIcon} size={17} strokeWidth={1.5} aria-hidden="true" />
                </button></h3>
                <div className={styles.answer} id={`contact-faq-${index}`} role="region"
                  aria-labelledby={`contact-question-${index}`} aria-hidden={open !== index} inert={open !== index}>
                  <div><p>{item.a}</p></div>
                </div>
              </div>
            ))}
          </Reveal>
          <Reveal className={styles.faqMore}><Link className={styles.textLink} href={faqLink.href}>{faqLink.label}<ArrowUpRight size={15} aria-hidden="true" /></Link></Reveal>
        </section>
      </div>
    </main>
  );
}
