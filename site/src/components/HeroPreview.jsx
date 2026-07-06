// Decorative, ambient preview of the Simulation tab's core-lane view.
// Pure CSS looping animation — no JS timers, no state, near-zero cost.
const LANES = [0, 1, 2, 3]

export default function HeroPreview() {
  return (
    <div className="hero-preview" aria-hidden="true">
      <span className="hero-preview-label">Live in the Simulation tab</span>
      <div className="hero-preview-lanes">
        {LANES.map((i) => (
          <div className="hero-preview-lane" key={i}>
            <span className="hero-preview-core">core {i + 1}</span>
            <div className="hero-preview-track">
              <div
                className="hero-preview-bar"
                style={{ animationDelay: `${i * 0.18}s` }}
              />
            </div>
          </div>
        ))}
      </div>
      <span className="hero-preview-caption">
        4000×4000 · 4 cores · 4.2× measured speedup
      </span>
    </div>
  )
}
