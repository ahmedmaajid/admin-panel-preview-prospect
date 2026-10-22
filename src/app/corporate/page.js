import CorporateHero from "@/components/corporate/CorporateHero";
import WhatWeMake from "@/components/corporate/WhatWeMake";
import Customise from "@/components/corporate/Customise";
import HowItWorks from "@/components/corporate/HowItWorks";
import QuoteForm from "@/components/corporate/QuoteForm";

export const metadata = {
  title: { absolute: "Corporate gifting | Colour Press" },
  description:
    "Notebooks, planners and desk stationery finished with your logo, made to order for teams, clients and events.",
};

export default function CorporatePage() {
  return (
    <main id="main" className="font-sans text-[13px] font-normal leading-[1.55] tracking-[-0.01em] text-ink">
      <CorporateHero />
      <WhatWeMake />
      <Customise />
      <HowItWorks />
      <QuoteForm />
    </main>
  );
}
