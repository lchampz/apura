export default function Header() {
  return (
    <header className="landing-header">
      <a href="./" className="landing-logo" aria-current="page">
        APURA
      </a>
      <nav className="landing-nav" aria-label="Site navigation">
        <a href="../index.html">Edition</a>
        <a href="../embed.html">Embed</a>
      </nav>
    </header>
  );
}
