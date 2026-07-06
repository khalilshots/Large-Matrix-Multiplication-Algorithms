import { DOI_URL, REPO_URL } from '../data.js'
import HeroPreview from '../components/HeroPreview.jsx'

export default function Overview({ goTo }) {
  return (
    <>
      <section className="hero">
        <div className="hero-grid">
          <div>
            <span className="eyebrow">
              Published research · ACM ICACS 2023
            </span>
            <h1>
              Large Matrix Multiplication Algorithms: Analysis and Comparison
            </h1>
            <p>
              A parallel implementation of Strassen&rsquo;s algorithm,
              benchmarked across matrix sizes and CPU core counts, published
              at ACM ICACS 2023 (Larissa, Greece) — then extended with a
              machine-learning layer that predicts runtime from problem size
              and parallelism.
            </p>
            <div className="badge-row">
              <span className="badge neutral">Python · NumPy</span>
              <span className="badge neutral">scikit-learn</span>
              <span className="badge neutral">React · Vite</span>
            </div>
            <div className="hero-cta">
              <button
                type="button"
                className="run-btn"
                onClick={() => goTo('simulate')}
              >
                ▶ Watch it run
              </button>
              <a href={DOI_URL} target="_blank" rel="noreferrer">
                Read the paper ↗
              </a>
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>

      <div className="stat-row">
        <div className="stat-tile">
          <div className="stat-label">Best parallel speedup</div>
          <div className="stat-value">4.6×</div>
          <div className="stat-note">1000×1000, 6 cores vs 1 core</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Asymptotic complexity</div>
          <div className="stat-value">O(n^2.807)</div>
          <div className="stat-note">Strassen vs O(n³) naive</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Benchmark runs</div>
          <div className="stat-value">48</div>
          <div className="stat-note">4 sizes × 12 core counts</div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">ML models compared</div>
          <div className="stat-value">3</div>
          <div className="stat-note">RF · GBM · Linear Regression</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card prose">
          <h2>The paper</h2>
          <p className="card-sub">Peer-reviewed publication</p>
          <p>
            <strong>
              &ldquo;Large Matrix Multiplication Algorithms: Analysis and
              Comparison&rdquo;
            </strong>{' '}
            analyzes how Strassen&rsquo;s divide-and-conquer algorithm behaves
            when its seven recursive submatrix products are dispatched across
            CPU cores, and quantifies the runtime/memory trade-off on matrices
            up to 4000×4000.
          </p>
          <p>
            Mouhah, K. et&nbsp;al. Proceedings of ICACS 2023, ACM. DOI:{' '}
            <a href={DOI_URL} target="_blank" rel="noreferrer">
              10.1145/3631908.3631910
            </a>
          </p>
        </div>

        <div className="card prose">
          <h2>What&rsquo;s in this showcase</h2>
          <p className="card-sub">Three layers of work</p>
          <ul>
            <li>
              <strong>Algorithm</strong> — the parallel Strassen implementation
              and why it beats naive multiplication.
            </li>
            <li>
              <strong>Simulation</strong> — watch any size × core
              configuration execute, replayed against its real measured
              runtime.
            </li>
            <li>
              <strong>Benchmarks</strong> — interactive charts of the
              paper&rsquo;s runtime and memory measurements.
            </li>
            <li>
              <strong>Machine learning</strong> — a post-publication extension:
              three regression models trained to predict runtime, with honest
              evaluation and error analysis.
            </li>
          </ul>
          <p>
            All source code, data, the paper PDF, and the trained model
            checkpoint live in{' '}
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              the GitHub repository
            </a>
            .
          </p>
        </div>
      </div>

      <div className="card prose">
        <h2>Key result</h2>
        <p className="card-sub">Parallelism pays — up to a point</p>
        <p>
          Distributing Strassen&rsquo;s seven recursive products across cores
          cuts runtime by roughly <strong>4–4.6×</strong> at every matrix size
          tested. But the gains saturate fast: most of the speedup arrives by 2
          cores, and beyond ~6 cores thread overhead starts to
          <em> increase</em> runtime on large matrices — a textbook
          Amdahl&rsquo;s-law curve, measured on real hardware. Memory grows
          with core count too, reaching ~1&nbsp;GB at 4000×4000.{' '}
          <a href="#benchmarks" onClick={(e) => { e.preventDefault(); goTo('benchmarks') }}>
            See the benchmark charts →
          </a>
        </p>
      </div>
    </>
  )
}
