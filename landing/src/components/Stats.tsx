export default function Stats() {
  return (
    <dl className="landing-stats" aria-label="Scale of news deserts in Brazil">
      <div className="landing-stat landing-animate" style={{ animationDelay: "220ms" }}>
        <dt className="landing-stat-value">2,504</dt>
        <dd className="landing-stat-label">news deserts</dd>
      </div>
      <div className="landing-stat-divider landing-animate" aria-hidden="true" style={{ animationDelay: "280ms" }} />
      <div className="landing-stat landing-animate" style={{ animationDelay: "340ms" }}>
        <dt className="landing-stat-value">20.7M</dt>
        <dd className="landing-stat-label">people affected</dd>
      </div>
    </dl>
  );
}
