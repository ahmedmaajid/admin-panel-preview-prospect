import LegalPage from "@/components/legal/LegalPage";
import { privacyPage } from "@/data/privacy";
import { site } from "@/lib/site";

const description = "How Colour Press uses your order details, personalisation information and browser storage, explained in plain English.";

export const metadata = {
  title: "Privacy policy",
  description,
  alternates: { canonical: "/privacy" },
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
    <main id="main" className="[&_h2]:text-ink/60">
      <LegalPage data={privacyPage} />
    </main>
  );
}
