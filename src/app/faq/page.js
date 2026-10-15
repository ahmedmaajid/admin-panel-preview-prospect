import { Instrument_Serif } from "next/font/google";
import FaqView from "@/components/faq/FaqView";

// Upright Instrument Serif for the FAQ heading only (font-instrument).
const instrument = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], display: "swap", variable: "--font-instrument-normal" });

export const metadata = {
  title: "Questions, answered",
  description: "How ordering, personalisation, delivery, pickup and corporate orders work at Colour Press.",
};

export default function FaqPage() {
  return (
    <div className={instrument.variable}>
      <FaqView />
    </div>
  );
}