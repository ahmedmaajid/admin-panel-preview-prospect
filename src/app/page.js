import Preloader from "@/components/home/Preloader";
import Hero from "@/components/home/Hero";
import About from "@/components/home/About";
import OurStory from "@/components/home/OurStory";
import InstaRow from "@/components/home/InstaRow";
import Marquee from "@/components/home/Marquee"; 
import BrandType from "@/components/home/BrandType";
import Collection from "@/components/home/Collection";
import ShopMix from "@/components/home/ShopMix";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import GiftBanner from "@/components/home/GiftBanner";
import Customise from "@/components/home/Customise";
import TypeArt from "@/components/home/TypeArt";
import ScrollReveal from "@/components/ui/ScrollReveal";
import { homeJsonLd } from "@/lib/jsonLd";

// Home uses the default title from layout.js; only the canonical URL is added here.
export const metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <Preloader />

      <main id="main" className="font-glacial tracking-[-0.015em]">
        <Hero />
        <Marquee />
        {/* <BrandType /> */}
        <Collection />
        <CategoryShowcase />
        <GiftBanner />
        <ShopMix />
        {/* <Customise /> */}
        <OurStory />
        <InstaRow />
        <About />
        <TypeArt />
        {/* Next sections (categories, details, personalise...) go here */}
      </main>

      <ScrollReveal />

      {/* Structured data for search engines */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd()).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
