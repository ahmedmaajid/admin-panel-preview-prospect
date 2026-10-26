import CorporateHero from "@/components/corporate/CorporateHero";
import WhatWeMake from "@/components/corporate/WhatWeMake";
import HowItWorks from "@/components/corporate/HowItWorks";
import QuoteForm from "@/components/corporate/QuoteForm";
import s from "./CorporatePage.module.css";
import { supportMetadata, supportSchema } from "@/lib/support-seo";

export const metadata = {
  ...supportMetadata("/corporate", "Branded Notebooks & Corporate Gifts in Sri Lanka", "Custom notebooks, planners and gift sets for teams, clients and events in Sri Lanka. Add your logo or names, choose the packaging and request a bulk quote from Colour Press."),
  title: { absolute: "Branded Notebooks & Corporate Gifts in Sri Lanka | Colour Press" },
};

export default function CorporatePage() {
  return (
    <main id="main" className={s.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(supportSchema("/corporate", "Branded Notebooks & Corporate Gifts in Sri Lanka", metadata.description)).replace(/</g, "\\u003c") }} />
      <CorporateHero />
      <WhatWeMake />
      <div className={s.customisationNote}>
        <p>Made yours</p>
        <span>Choose your cover, add your logo or names, and select the inside pages and packaging.</span>
      </div>
      <HowItWorks />
      <QuoteForm />
    </main>
  );
}
