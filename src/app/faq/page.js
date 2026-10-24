import FaqView from "@/components/faq/FaqView";
import { faqGroups } from "@/data/faq";
import { supportMetadata, supportSchema } from "@/lib/support-seo";

const description = "Answers to Colour Press questions about personalised planners and notebooks, cover designs, ordering, payments, delivery, pickup and corporate gifts in Sri Lanka.";
export const metadata = supportMetadata("/faq", "FAQ: Ordering, Personalisation & Delivery", description);

export default function FaqPage() {
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(supportSchema("/faq", "Frequently asked questions", description, faqGroups.flatMap(group => group.items))).replace(/</g, "\\u003c") }} /><FaqView /></>;
}
