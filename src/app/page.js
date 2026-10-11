import Preloader from "@/components/home/Preloader";
import Hero from "@/components/home/Hero";
import About from "@/components/home/About";
import Marquee from "@/components/home/Marquee";
import Collection from "@/components/home/Collection";
import Categories from "@/components/home/Categories";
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

      <main id="main">
        <Hero />
        <Marquee />
        <Collection />
        <About />
        <Categories />
        <Customise />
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
