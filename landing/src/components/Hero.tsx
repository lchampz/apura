export default function Hero() {
  return (
    <>
      <p className="landing-eyebrow landing-animate" style={{ animationDelay: "80ms" }}>
        Civic gazette monitor · Brazil
      </p>
      <h1
        id="landing-headline"
        className="landing-headline landing-animate"
        style={{ animationDelay: "140ms" }}
      >
        The reporter for cities with <em>no reporters</em>
      </h1>
      <p className="landing-deck landing-animate" style={{ animationDelay: "200ms" }}>
        Apura reads chaotic PDF gazettes from municipalities nobody covers,
        extracts verifiable acts, and publishes bulletins — each headline tied
        to a literal excerpt and the original document.
      </p>
    </>
  );
}
