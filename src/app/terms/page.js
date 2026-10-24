import LegalPage from "@/components/legal/LegalPage";
import { termsPage } from "@/data/terms";
import { supportMetadata, supportSchema } from "@/lib/support-seo";

export const metadata = supportMetadata("/terms", "Terms and conditions", "Read Colour Press terms for personalised stationery orders, pricing, payments, delivery, pickup and corporate orders in Sri Lanka.");

export default function TermsPage() {
  return (
    <main id="main" className="pt-11 lg:pt-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(supportSchema("/terms", "Terms and conditions", metadata.description)).replace(/</g, "\\u003c") }} />
      <header className="relative flex min-h-[188px] items-end justify-center bg-black px-6 pb-16 pt-12 text-center text-white md:min-h-[300px] md:pb-20 md:pt-20">
        <h1 className="font-serif text-[36px] leading-[40px] font-normal tracking-[-0.02em] text-white italic md:text-[56px] md:leading-[60px]">Terms and conditions</h1>
      </header>
      <LegalPage data={termsPage} hideHeader />
    </main>
  );
}
