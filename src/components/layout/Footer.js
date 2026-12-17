"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";
import { useStorefrontCategories } from "@/lib/use-storefront-categories";

const label = "mb-5 text-[12px] font-medium uppercase tracking-[0.04em] text-neutral-400";
const link = "inline-block py-2 text-[14px] leading-relaxed text-white underline decoration-white/50 underline-offset-4 transition-colors hover:text-neutral-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
const help = [{ label: "Contact us", href: "/contact" }, { label: "FAQs & how to order", href: "/faq" }, { label: "Track your order", href: "/track-order" }];
const company = [{ label: "About Colour Press", href: "/about" }, { label: "Corporate gifting", href: "/corporate" }, { label: "Privacy policy", href: "/privacy" }, { label: "Terms and conditions", href: "/terms" }];

function LinkGroup({ title, links }) {
  return <nav aria-label={title}><h2 className={label}>{title}</h2><ul className="space-y-2">{links.map(item => <li key={item.href}><Link href={item.href} className={link}>{item.label}</Link></li>)}</ul></nav>;
}

export default function Footer() {
  const mainNav = useStorefrontCategories();
  const pathname = usePathname();
  if (pathname.startsWith("/checkout")) return null;
  return (
    <footer className="bg-black px-6 pb-8 pt-14 font-montreal text-white sm:px-10 lg:px-16 lg:pt-20">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid grid-cols-1 gap-10 min-[400px]:grid-cols-2 lg:grid-cols-[1fr_1fr_1.65fr] lg:gap-16">
          <LinkGroup title="May we help you?" links={help} />
          <LinkGroup title="The company" links={company} />
          <div className="min-w-0 space-y-10 min-[400px]:col-span-2 lg:col-span-1">
            <section aria-labelledby="footer-contact">
              <h2 id="footer-contact" className={label}>Get in touch</h2>
              <p className="mb-5 max-w-md text-[14px] leading-6 text-neutral-300">A question about your planner, personalisation or an order? We&apos;re here to help.</p>
              <a href={`mailto:${site.contact.email}`} className="flex min-h-12 items-center justify-between gap-4 border-b border-neutral-600 py-3 text-[15px] transition-colors hover:border-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"><span className="break-all">{site.contact.email}</span><span aria-hidden="true">↗</span></a>
              {site.contact.phone && <a href={`tel:${site.contact.phone.replace(/[^\d+]/g, "")}`} className={link}>{site.contact.phone}</a>}
              {site.contact.address && <p className="mt-4 whitespace-pre-line text-[14px] leading-6 text-neutral-300">{site.contact.address}</p>}
            </section>
            <section aria-labelledby="footer-follow">
              <h2 id="footer-follow" className={label}>Follow Colour Press</h2>
              <p className="mb-3 text-[14px] leading-6 text-neutral-300">Explore our covers, new collections and everyday inspiration.</p>
              <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" className={link}>Instagram <span aria-hidden="true" className="ml-2">↗</span></a>
            </section>
          </div>
        </div>
        <nav aria-label="Shop collections" className="mt-12 border-t border-neutral-800 pt-8 lg:mt-16">
          <h2 className={label}>Our collections</h2>
          <ul className="flex flex-wrap gap-x-8 gap-y-1">{mainNav.map(item => <li key={item.href}><Link href={item.href} className={link}>{item.label}</Link></li>)}</ul>
        </nav>
        <div className="mt-10 flex flex-col gap-4 border-t border-neutral-800 pt-6 text-[12px] leading-5 text-neutral-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {site.name}. All rights reserved.</p>
          <a href="https://www.instagram.com/framewallio" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Site by Framewall Designs</a>
        </div>
      </div>
    </footer>
  );
}
