import { howIntro, steps } from "@/data/corporate";
import s from "@/app/corporate/CorporatePage.module.css";

export default function HowItWorks() {
  return <section className={s.process} aria-labelledby="how-title">
    <div className={s.processIntro}><h2 id="how-title">{howIntro.label}</h2><p>{howIntro.text}</p></div>
    <ol className={s.steps}>{steps.map((step) => <li key={step.num}><span>Step {step.num}</span><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
  </section>;
}
