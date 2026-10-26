// Previous contact layout retained in ContactView.js for easy comparison/restoration.
// import ContactView from "@/components/contact/ContactView";
import ContactEditorial from "@/components/contact/ContactEditorial";
import { supportMetadata, supportSchema } from "@/lib/support-seo";

export const metadata = supportMetadata("/contact", "Contact us", "Contact Colour Press about personalised planners, notebooks, corporate orders or pickup in Sri Lanka. Reach us by WhatsApp or email.");

export default function ContactPage() {
  // return <ContactView />;
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(supportSchema("/contact", "Contact Colour Press", metadata.description)).replace(/</g, "\\u003c") }} />
    <ContactEditorial />
  </>;
}
