import Preloader from "@/components/home/Preloader";
import Hero from "@/components/home/Hero";
// import About from "@/components/home/About";
import OurStory from "@/components/home/OurStory";
import InstaRow from "@/components/home/InstaRow";
import Marquee from "@/components/home/Marquee"; 
import Collection from "@/components/home/Collection";
import ShopMix from "@/components/home/ShopMix";
import CategoryShowcase from "@/components/home/CategoryShowcase";
import GiftBanner from "@/components/home/GiftBanner";
import TypeArt from "@/components/home/TypeArt";
import ScrollReveal from "@/components/ui/ScrollReveal";
import { homeJsonLd, homeMetadata } from "@/lib/home-seo";

export const metadata = homeMetadata;

export default function HomePage() {
  return (
    <>
      <Preloader />

      <main
        id="main"
        tabIndex={-1}
        className="font-glacial tracking-[-0.015em]"
      >
        <Hero />
        <Marquee />
        <CategoryShowcase />

        <Collection />
        <GiftBanner />
        <ShopMix />
        <OurStory />
        <InstaRow />
        {/* <About /> */}
        <TypeArt />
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
