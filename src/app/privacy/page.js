import LegalPage from "@/components/legal/LegalPage";
import { privacyPage } from "@/data/privacy";
import { site } from "@/lib/site";
import { supportSchema } from "@/lib/support-seo";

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
  return (
    <main id="main" className="pt-11 lg:pt-16 [&_h2]:text-ink/60">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(supportSchema("/privacy", "Privacy policy", description)).replace(/</g, "\\u003c") }} />
      <header className="relative flex min-h-[188px] items-end justify-center bg-black px-6 pb-16 pt-12 text-center text-white md:min-h-[300px] md:pb-20 md:pt-20">
        <h1 className="font-serif text-[36px] leading-[40px] font-normal tracking-[-0.02em] text-white italic md:text-[56px] md:leading-[60px]">Privacy policy</h1>
      </header>
      <LegalPage data={privacyPage} hideHeader />
    </main>
  );
}
