import LegalPage from "@/components/legal/LegalPage";
import { termsPage } from "@/data/terms";

export const metadata = {
  title: "Terms and conditions",
  description: "How ordering, personalisation, pricing, delivery, pickup and corporate orders work at Colour Press.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalPage data={termsPage} />;
}
