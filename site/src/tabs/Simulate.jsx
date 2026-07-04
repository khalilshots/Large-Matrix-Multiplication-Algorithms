import { useEffect, useMemo, useRef, useState } from 'react'
import { BENCHMARKS, SIZES } from '../data.js'

// Strassen's seven products exactly as implemented in mainex2.py.
const TASKS = [
  { id: 'P₁', formula: '(A₁₁+A₂₂)(B₁₁+B₂₂)' },
  { id: 'P₂', formula: '(A₂₁+A₂₂)B₁₁' },
  { id: 'P₃', formula: 'A₁₁(B₁₂−B₂₂)' },
  { id: 'P₄', formula: '(A₁₁−A₂₁)(B₁₁+B₁₂)' },
  { id: 'P₅', formula: '(A₁₁+A₁₂)B₂₂' },
  { id: 'P₆', formula: '(A₂₁−A₁₁)(B₁₁+B₁₂)' },
  { id: 'P₇', formula: '(A₁₂−A₂₂)(B₂₁+B₂₂)' },
]

const C_QUADS = [
  { id: 'C₁₁', formula: 'P₁+P₄−P₅+P₇' },
  { id: 'C₁₂', formula: 'P₃+P₅' },
  { id: 'C₂₁', formula: 'P₂+P₄' },
  { id: 'C₂₂', formula: 'P₁+P₃−P₂+P₆' },
]

// Timeline phases, as fractions of total progress.
const SPLIT_END = 0.14
const COMPUTE_END = 0.9

const clamp01 = (v) => Math.max(0, Math.min(1, v))

// Greedy round-robin of the 7 top-level products onto the available cores.
// With fewer than 7 cores the tasks queue into waves; with more than 7,
// the extra cores have nothing to do — Strassen's top level only exposes
// 7-way parallelism.
function buildSchedule(cores) {
  const active = Math.min(cores, 7)
  const waves = Math.ceil(7 / active)
  const waveDur = (COMPUTE_END - SPLIT_END) / waves
  return {
    active,
    waves,
    tasks: TASKS.map((t, i) => ({
      ...t,
      lane: i % active,
      start: SPLIT_END + Math.floor(i / active) * waveDur,
      end: SPLIT_END + (Math.floor(i / active) + 1) * waveDur,
    })),
  }
}

function Quad({ name }) {
  return <div className="sim-quad">{name}</div>
}

export default function Simulate() {
  const [size, setSize] = useState(2000)
  const [cores, setCores] = useState(4)
  const [progress, setProgress] = useState(0)
  const [runId, setRunId] = useState(0)
  const rafRef = useRef(0)

  const run = BENCHMARKS.find((r) => r.size === size && r.cores === cores)
  const baseline = BENCHMARKS.find(
    (r) => r.size === size && r.cores === 1,
  ).cpu
  const speedup = baseline / run.cpu
  const { active, waves, tasks } = useMemo(
    () => buildSchedule(cores),
    [cores],
  )
  const idleCores = Math.max(0, cores - 7)

  // Wall-clock animation length: a base plus a share proportional to how
  // slow this config is relative to its own 1-core baseline, so adding
  // cores visibly shortens the run.
  const durationMs = 2200 + (run.cpu / baseline) * 3800

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      return undefined
    }
    setProgress(0)
    const t0 = performance.now()
    const tick = (now) => {
      const p = clamp01((now - t0) / durationMs)
      setProgress(p)
      if (p < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [runId, size, cores, durationMs])

  const splitP = clamp01(progress / SPLIT_END)
  const computeP = clamp01(
    (progress - SPLIT_END) / (COMPUTE_END - SPLIT_END),
  )
  const combineP = clamp01((progress - COMPUTE_END) / (1 - COMPUTE_END))
  const elapsed = computeP * run.cpu
  const phase =
    progress >= 1
      ? 'done'
      : progress < SPLIT_END
        ? 'split'
        : progress < COMPUTE_END
          ? 'compute'
          : 'combine'

  const taskState = (t) =>
    progress >= t.end ? 'done' : progress >= t.start ? 'running' : 'queued'

  return (
    <>
      <div className="card">
        <h2>Watch a multiplication run</h2>
        <p className="card-sub">
          Pick a size and a core count — the run below replays how the
          implementation executes it, against that configuration&rsquo;s real
          measured runtime.
        </p>

        <div className="sim-controls">
          <div className="sim-control">
            <span className="sim-control-label">Matrix size</span>
            <div className="seg-group">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="seg-btn"
                  aria-pressed={size === s}
                  onClick={() => setSize(s)}
                >
                  {s}×{s}
                </button>
              ))}
            </div>
          </div>
          <div className="sim-control">
            <span className="sim-control-label">CPU cores</span>
            <div className="seg-group">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((c) => (
                <button
                  key={c}
                  type="button"
                  className="seg-btn narrow"
                  aria-pressed={cores === c}
                  onClick={() => setCores(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="run-btn"
            onClick={() => setRunId((v) => v + 1)}
          >
            {progress < 1 ? '⟳ Restart' : '▶ Replay'}
          </button>
        </div>

        <div className="sim-stats">
          <span className="sim-chip">
            Measured runtime <strong>{run.cpu.toFixed(4)} s</strong>
          </span>
          <span className="sim-chip">
            Speedup vs 1 core <strong>{speedup.toFixed(2)}×</strong>
          </span>
          <span className="sim-chip">
            Memory <strong>{Math.round(run.mem / 1024 / 1024)} MB</strong>
          </span>
          <span className="sim-chip">
            Task waves <strong>{waves}</strong>
          </span>
          {idleCores > 0 && (
            <span className="sim-chip warn">
              {idleCores} core{idleCores > 1 ? 's' : ''} idle
            </span>
          )}
        </div>
      </div>

      <div className="card">
        <div className="sim-phases">
          {[
            ['split', '1 · Split into quadrants'],
            ['compute', '2 · Compute 7 products in parallel'],
            ['combine', '3 · Combine into C'],
          ].map(([id, label]) => (
            <span
              key={id}
              className={`sim-phase ${
                phase === id ? 'active' : ''
              } ${
                (id === 'split' && progress >= SPLIT_END) ||
                (id === 'compute' && progress >= COMPUTE_END) ||
                (id === 'combine' && progress >= 1)
                  ? 'done'
                  : ''
              }`}
            >
              {label}
            </span>
          ))}
          <span className="sim-clock" aria-live="off">
            t ={' '}
            <strong>
              {elapsed.toFixed(run.cpu < 1 ? 3 : 2)}
              &nbsp;s
            </strong>{' '}
            / {run.cpu.toFixed(run.cpu < 1 ? 3 : 2)} s measured
          </span>
        </div>
        <div className="sim-progress">
          <div
            className="sim-progress-fill"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        <div className="sim-scene">
          <div className="sim-matrix-block">
            <div
              className={`sim-grid ${splitP >= 1 ? 'split' : ''}`}
              aria-label={`Matrix A, ${size} by ${size}`}
            >
              <Quad name="A₁₁" />
              <Quad name="A₁₂" />
              <Quad name="A₂₁" />
              <Quad name="A₂₂" />
            </div>
            <span className="sim-op">×</span>
            <div
              className={`sim-grid ${splitP >= 1 ? 'split' : ''}`}
              aria-label={`Matrix B, ${size} by ${size}`}
            >
              <Quad name="B₁₁" />
              <Quad name="B₁₂" />
              <Quad name="B₂₁" />
              <Quad name="B₂₂" />
            </div>
            <span className="sim-op">=</span>
            <div className="sim-grid result" aria-label="Result matrix C">
              {C_QUADS.map((q) => (
                <div
                  key={q.id}
                  className="sim-quad result"
                  style={{ opacity: 0.15 + 0.85 * combineP }}
                >
                  <span>{q.id}</span>
                  <span className="sim-quad-formula">{q.formula}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sim-tasks">
            {tasks.map((t) => (
              <span key={t.id} className={`task-chip ${taskState(t)}`}>
                <strong>{t.id}</strong> {t.formula}
              </span>
            ))}
          </div>

          <div className="sim-gantt">
            {Array.from({ length: cores }, (_, lane) => {
              const laneTasks = tasks.filter((t) => t.lane === lane)
              return (
                <div className="sim-lane" key={lane}>
                  <span className="sim-lane-label">core {lane + 1}</span>
                  <div className="sim-lane-track">
                    {lane >= active && (
                      <span className="sim-idle-note">
                        idle — only 7 parallel products at the top level
                      </span>
                    )}
                    {laneTasks.map((t) => {
                      const span = COMPUTE_END - SPLIT_END
                      const left = ((t.start - SPLIT_END) / span) * 100
                      const width = ((t.end - t.start) / span) * 100
                      const fill = clamp01(
                        (progress - t.start) / (t.end - t.start),
                      )
                      return (
                        <div
                          key={t.id}
                          className="sim-bar-slot"
                          style={{ left: `${left}%`, width: `${width}%` }}
                        >
                          <div
                            className="sim-bar"
                            style={{ width: `${fill * 100}%` }}
                          />
                          {fill > 0.15 && (
                            <span className="sim-bar-label">{t.id}</span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <p className="axis-note">
          The task layout is schematic — the seven top-level products are shown
          round-robined into equal waves — but the clock and the run length are
          scaled to the <em>measured</em> runtime for this exact size × core
          configuration from the paper&rsquo;s benchmarks.
        </p>
      </div>

      <div className="card prose">
        <h2>What the simulation teaches</h2>
        <p className="card-sub">Try these configurations</p>
        <ul>
          <li>
            <strong>1 core:</strong> the seven products run as seven sequential
            waves — the baseline every speedup is measured against.
          </li>
          <li>
            <strong>2 → 4 cores:</strong> waves collapse from 4 to 2 and the
            measured clock drops sharply — this is where almost all of the
            4&ndash;4.6× speedup is earned.
          </li>
          <li>
            <strong>8+ cores:</strong> lanes beyond seven sit idle, because
            Strassen&rsquo;s top level only exposes seven parallel tasks — and
            the measured runtime actually <em>worsens</em> slightly on the big
            matrices as thread overhead grows. More hardware ≠ more speed.
          </li>
        </ul>
      </div>
    </>
  )
}
