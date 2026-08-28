import Header from "./components/Header";
import Hero from "./components/Hero";
import Stats from "./components/Stats";
import CTAs from "./components/CTAs";
import LiveTicker from "./components/LiveTicker";
import SocialProof from "./components/SocialProof";
import Proof from "./components/Proof";
import Footer from "./components/Footer";

export default function App() {
  return (
    <div className="landing">
      <div className="grain" aria-hidden="true" />
      <Header />
      <main className="landing-main">
        <section className="landing-hero" aria-labelledby="landing-headline">
          <Hero />
          <Stats />
          <CTAs />
          <SocialProof />
        </section>
        <LiveTicker />
      </main>
      <Proof />
      <Footer />
    </div>
  );
}
