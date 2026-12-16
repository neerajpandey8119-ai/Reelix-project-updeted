const FEATURES = [
  {
    label: "Mobile editor",
    title: "Built for real edits",
    body: "Import clips, trim and reorder on a timeline, add text and music, then export in high quality. The Android dev build is the working product today.",
  },
  {
    label: "Creator workflow",
    title: "Fast, thumb-first",
    body: "A dark, high-contrast interface designed for small screens and quick social-video turnaround, with drafts saved on device.",
  },
  {
    label: "Phase 1",
    title: "Web + accounts next",
    body: "This site will grow into the marketing home, account area, admin panel, and support hub alongside the mobile app.",
  },
] as const;

export default function HomePage() {
  return (
    <main>
      <nav className="nav">
        <div className="brand">
          <div className="mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" role="img">
              <path d="M8 5.5v13l11-6.5L8 5.5z" />
            </svg>
          </div>
          <span>Reelix</span>
        </div>
        <div className="pill">Phase 1 web shell</div>
      </nav>

      <section className="hero">
        <div>
          <p className="eyebrow">Video editing, made simple</p>
          <h1>
            Make reels that
            <span className="accent"> feel finished.</span>
          </h1>
          <p className="lead">
            Reelix is a mobile-first video editor for creators. Cut clips, add text and
            music, and export polished videos — without a desktop timeline.
          </p>
        </div>

        <aside className="hero-card">
          <h2>Project status</h2>
          <p>
            The mobile editor (Phase 0, Steps 0–6) is complete. This page is the
            starting point for the Phase 1 web experience (marketing, accounts, admin).
          </p>
          <div className="status">
            <span className="dot" aria-hidden="true" />
            Mobile demo build ready
          </div>
        </aside>
      </section>

      <section className="grid" aria-label="Highlights">
        {FEATURES.map((feature) => (
          <article className="card" key={feature.title}>
            <p className="label">{feature.label}</p>
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </article>
        ))}
      </section>

      <p className="note">
        <strong>Looking for the editor?</strong> The working editor is the Android dev
        build (React Native / Expo). It uses native media modules, so it runs on
        Android/iOS — not in the browser. This Chrome page is the web-site shell.
      </p>

      <footer className="footer">
        <span>© {new Date().getFullYear()} Reelix</span>
        <span>Web shell · Next.js</span>
      </footer>
    </main>
  );
}
