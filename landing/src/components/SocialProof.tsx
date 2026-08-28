const PARTNERS = [
  { label: "Querido Diário", sub: "Open Knowledge Brasil" },
  { label: "CC-BY", sub: "Open data" },
  { label: "Verified excerpts", sub: "PDF-linked" },
] as const;

export default function SocialProof() {
  return (
    <aside className="landing-social" aria-label="Data sources and trust signals">
      <p className="landing-social-label">Built on open civic data</p>
      <ul className="landing-social-list">
        {PARTNERS.map((p, i) => (
          <li
            key={p.label}
            className="landing-social-item"
            style={{ animationDelay: `${480 + i * 90}ms` }}
          >
            <span className="landing-social-name">{p.label}</span>
            <span className="landing-social-sub">{p.sub}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
