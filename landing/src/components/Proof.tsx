const STEPS = [
  {
    num: "01",
    title: "Read",
    text: "PDFs from the official gazette API, no custom crawler.",
  },
  {
    num: "02",
    title: "Verify",
    text: "Literal excerpts checked against the source before publish.",
  },
  {
    num: "03",
    title: "Share",
    text: "WhatsApp-ready bulletins for observatories and local councils.",
  },
] as const;

export default function Proof() {
  return (
    <section className="landing-proof" aria-label="How it works">
      {STEPS.map((step, i) => (
        <div
          key={step.num}
          className="landing-proof-item"
          style={{ animationDelay: `${i * 120}ms` }}
        >
          <span className="landing-proof-num">{step.num}</span>
          <p>
            <strong>{step.title}</strong> — {step.text}
          </p>
        </div>
      ))}
    </section>
  );
}
