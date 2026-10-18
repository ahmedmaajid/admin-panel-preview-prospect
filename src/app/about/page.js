import AboutText from "@/components/about/AboutText";
import AboutMedia from "@/components/about/AboutMedia";
import AboutSlider from "@/components/about/AboutSlider";
import AboutClosing from "@/components/about/AboutClosing";
import { aboutMeta, opening, second } from "@/data/about";

export const metadata = aboutMeta;

export default function AboutPage() {
  return (
    <main id="main" className="font-glacial tracking-[-0.015em] text-ink">
      <h1 className="sr-only font-serif italic">About Colour Press</h1>
      <AboutText lines={opening} id="about-opening" />
      <AboutMedia />
      <AboutText lines={second} id="about-second" />
      <AboutSlider />
      <AboutClosing />
    </main>
  );
}
