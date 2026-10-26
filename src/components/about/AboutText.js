import styles from "@/app/about/AboutPage.module.css";

export default function AboutText({ lines, id }) {
  return (
    <section aria-labelledby={id} className={styles.statement}>
      <div>
        {lines.map((l, i) => (
          <p key={l} id={i ? undefined : id}>{l}</p>
        ))}
      </div>
    </section>
  );
}
