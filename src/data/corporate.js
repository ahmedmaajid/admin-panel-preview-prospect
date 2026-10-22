// Copy for the /corporate page. Kept in one place so it can move to the admin panel later.
import { site } from "@/lib/site";

export const WHATSAPP_NUMBER = site.contact.whatsapp;
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;
export const WHATSAPP_DISPLAY = site.contact.phone;

export const hero = {
  label: "Corporate gifting",
  aside: "Made to order",
  title: "Thoughtful stationery for teams, events and the people you work with",
  lead: "Request a quote for bulk and branded orders",
  image: {
    // src: "/images/corporate/logo-printing.webp",
    src: "https://images.pexels.com/photos/5712455/pexels-photo-5712455.jpeg",
    alt: "Notebook with a foiled logo",
  },
};

export const facts = ["Logo foiling", "Bulk pricing", "Made to order"];

export const makeIntro = {
  title: "What we make",
  cta: "Request a quote",
};

export const services = [
  {
    id: "gifts",
    name: "Corporate gifts",
    note: "Client and staff sets",
    text: "Notebooks, pens and cards gathered into one considered set for clients and staff.",
    image: "/images/corporate/gift-packaging.webp",
  },
  {
    id: "events",
    name: "Events and weddings",
    note: "Guest books, favours",
    text: "Guest books, place cards and small favours made to match the day.",
    image: "/images/corporate/events-weddings.webp",
  },
  {
    id: "teams",
    name: "Teams and offices",
    note: "Onboarding kits",
    text: "Onboarding kits and desk stationery that feel like part of the team.",
    image: "/images/corporate/teams-offices.webp",
  },
  {
    id: "logo",
    name: "Logo printing",
    note: "Foil, deboss, print",
    text: "Your mark foiled, debossed or printed with care on every cover.",
    image: "/images/corporate/logo-printing.webp",
  },
  {
    id: "bulk",
    name: "Bulk orders",
    note: "From 25 pieces",
    text: "Fair pricing from 25 pieces, with the same finish on every one.",
    image: "/images/corporate/bulk-pricing.webp",
  },
];

export const customiseIntro = {
  title:
    "What you can customise, made to suit your team and the people you give to",
};

export const customise = [
  {
    title: "Cover colour",
    text: "Twelve house shades or your own, matched to your brand.",
    ratio: "348/340",
    image: "/images/products/hd/spiral-planners-flatlay-maroon-ivory-navy.webp",
  },
  {
    title: "Logo foiling",
    text: "Gold, silver, copper or blind, pressed by hand.",
    ratio: "348/437",
    image: "/images/products/hd/hardbound-planner-green-gold-foil.webp",
  },
  {
    title: "Paper and ruling",
    text: "Plain, lined, dotted or grid on soft, heavy paper.",
    ratio: "348/340",
    image: "/images/products/hd/hardbound-planner-green-flatlay.webp",
  },
  {
    title: "Personal names",
    text: "Each piece made for one person, name on the cover.",
    ratio: "348/437",
    image: "/images/products/hd/spiral-planners-ivory-maroon-foil-name.webp",
  },
  {
    title: "Inside pages",
    text: "Your calendar, values or map printed inside.",
    ratio: "348/340",
    image: "/images/products/hd/spiral-planner-ivory-monogram.webp",
  },
  {
    title: "Gift packaging",
    text: "Wrapped, boxed and carded, ready to hand over.",
    ratio: "348/437",
    image: "/images/products/hd/spiral-planners-trio-navy-ivory-maroon.webp",
  },
];

export const howIntro = {
  label: "How it works",
  title: "Four steps, start to finish",
  text: "From first message to delivery, usually in two to three weeks.",
};

export const steps = [
  {
    num: "01",
    title: "Enquire",
    image: "/images/corporate/how-it-works/enquiry.png",
    text: "Tell us quantity, product and date.",
    placeholder: "Enquiry",
    tone: "#EDE8DF",
  },
  {
    num: "02",
    title: "Proof",
    image: "/images/corporate/how-it-works/proof.png",
    text: "We send a digital proof within two days.",
    placeholder: "Proof",
    tone: "#E4DED3",
  },
  {
    num: "03",
    title: "Make",
    image: "/images/corporate/how-it-works/make.jpg",
    text: "Each piece is printed and bound by hand.",
    placeholder: "Studio",
    tone: "#DCD5C8",
  },
  {
    num: "04",
    title: "Deliver",
    image: "/images/corporate/how-it-works/packaging.jpg",
    text: "Packed, checked and sent to your door.",
    placeholder: "Delivery",
    tone: "#EDE8DF",
  },
];

export const quote = {
  label: "Enquiry",
  title: "Tell us what you need",
  text: "Share a few details and we will reply within one working day with pricing and a proof.",
  products: ["Notebooks", "Planners", "Diaries", "Gift sets", "Other"],
  whatsappLabel: "Ask via WhatsApp",
  whatsappText:
    "Hello Colour Press, I have a question about a corporate order.",
};
