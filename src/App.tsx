const features = [
  { number: "01", title: "Know your syllabus", description: "A clear, structured view of the official GATE CSE syllabus." },
  { number: "02", title: "Plan your preparation", description: "Turn your available study time into manageable daily tasks." },
  { number: "03", title: "Track real progress", description: "See what you have learned, what needs work, and what comes next." },
];

export default function App() {
  return (
    <main className="page-shell">
      <nav className="topbar" aria-label="Main navigation">
        <a className="brand" href="/" aria-label="Gate Companion home">
          <span className="brand-mark">G</span>
          <span>GATE<span className="brand-light">COMPANION</span></span>
        </a>
        <span className="topbar-note">BUILT FOR THE LONG GAME</span>
      </nav>

      <section className="hero">
        <div className="eyebrow"><span className="status-dot" /> YOUR PREPARATION, WITH DIRECTION</div>
        <h1>Make every<br /><span>study session count.</span></h1>
        <p className="hero-copy">
          A focused preparation companion for GATE CSE aspirants.
          Understand your syllabus, plan your time, and keep moving forward.
        </p>
        <div className="hero-actions">
          <a className="primary-link" href="#foundation">Explore the foundation <span aria-hidden="true">↗</span></a>
          <span className="hero-caption">MILESTONE 01 · THE FOUNDATION</span>
        </div>
        <div className="hero-orbit orbit-one" />
        <div className="hero-orbit orbit-two" />
        <div className="hero-symbol" aria-hidden="true">G</div>
      </section>

      <section className="foundation" id="foundation">
        <div className="section-heading">
          <div>
            <div className="eyebrow">THE FIRST BUILD</div>
            <h2>A stronger way to prepare.</h2>
          </div>
          <p>Not another pile of resources.<br />A system that helps you decide what to do next.</p>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.number}>
              <span className="feature-number">{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer">
        <span>GATE COMPANION</span>
        <span>PREPARATION IS A PROCESS. MAKE IT COUNT.</span>
      </footer>
    </main>
  );
}