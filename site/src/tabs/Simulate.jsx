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

// Timeline phases of a single run, as fractions of total progress.
const SPLIT_END = 0.14
const COMPUTE_END = 0.9

const clamp01 = (v) => Math.max(0, Math.min(1, v))

const lookup = (size, cores) =>
  BENCHMARKS.find((r) => r.size === size && r.cores === cores)

// Greedy round-robin of the 7 top-level products onto the available cores.
// With fewer than 7 cores the tasks queue into waves; with more than 7,
// the extra cores have nothing to do — Strassen's top level only exposes
// 7-way parallelism. start/end are within [t0, t1] of overall progress.
function buildSchedule(cores, t0, t1) {
  const active = Math.min(cores, 7)
  const waves = Math.ceil(7 / active)
  const waveDur = (t1 - t0) / waves
  return {
    active,
    waves,
    tasks: TASKS.map((t, i) => ({
      ...t,
      lane: i % active,
      start: t0 + Math.floor(i / active) * waveDur,
      end: t0 + (Math.floor(i / active) + 1) * waveDur,
    })),
  }
}

// Drives progress 0→1 over durationMs; restarts when key changes or the
// restart handle is called. Honors prefers-reduced-motion by finishing
// immediately.
function useRunProgress(durationMs, key) {
  const [progress, setProgress] = useState(0)
  const [runId, setRunId] = useState(0)
  const rafRef = useRef(0)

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
  }, [runId, key, durationMs])

  return [progress, () => setRunId((v) => v + 1)]
}

function SegGroup({ label, options, value, onChange, narrow = false }) {
  return (
    <div className="sim-control">
      <span className="sim-control-label">{label}</span>
      <div className="seg-group">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`seg-btn ${narrow ? 'narrow' : ''}`}
            aria-pressed={value === opt.value}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

const CORE_OPTIONS = Array.from({ length: 12 }, (_, i) => ({
  value: i + 1,
  label: String(i + 1),
}))

function Lanes({ cores, tasks, active, progress, compact = false, color }) {
  const span = tasks[0] ? { t0: tasks[0].start } : { t0: 0 }
  const t1 = Math.max(...tasks.map((t) => t.end))
  const total = t1 - span.t0
  return (
    <div className={`sim-gantt ${compact ? 'compact' : ''}`}>
      {Array.from({ length: cores }, (_, lane) => (
        <div className="sim-lane" key={lane}>
          <span className="sim-lane-label">core {lane + 1}</span>
          <div className="sim-lane-track">
            {lane >= active && (
              <span className="sim-idle-note">
                idle — only 7 parallel products at the top level
              </span>
            )}
            {tasks
              .filter((t) => t.lane === lane)
              .map((t) => {
                const left = ((t.start - span.t0) / total) * 100
                const width = ((t.end - t.start) / total) * 100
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
                      style={{
                        width: `${fill * 100}%`,
                        background: color,
                      }}
                    />
                    {fill > 0.15 && (
                      <span className="sim-bar-label">{t.id}</span>
                    )}
                  </div>
                )
              })}
          </div>
        </div>
      ))}
    </div>
  )
}

function SingleRun({ size, cores }) {
  const run = lookup(size, cores)
  const baseline = lookup(size, 1).cpu
  const speedup = baseline / run.cpu
  const { active, waves, tasks } = useMemo(
    () => buildSchedule(cores, SPLIT_END, COMPUTE_END),
    [cores],
  )
  const idleCores = Math.max(0, cores - 7)

  // Wall-clock animation length: a base plus a share proportional to how
  // slow this config is relative to its own 1-core baseline, so adding
  // cores visibly shortens the run.
  const durationMs = 2200 + (run.cpu / baseline) * 3800
  const [progress, restart] = useRunProgress(
    durationMs,
    `single-${size}-${cores}`,
  )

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
        <button
          type="button"
          className="table-toggle"
          onClick={restart}
          style={{ marginLeft: 'auto' }}
        >
          {progress < 1 ? '⟳ Restart' : '▶ Replay'}
        </button>
      </div>

      <div className="sim-phases">
        {[
          ['split', '1 · Split into quadrants'],
          ['compute', '2 · Compute 7 products in parallel'],
          ['combine', '3 · Combine into C'],
        ].map(([id, label]) => (
          <span
            key={id}
            className={`sim-phase ${phase === id ? 'active' : ''} ${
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

      <div className="sim-matrix-block">
        <div
          className={`sim-grid ${splitP >= 1 ? 'split' : ''}`}
          aria-label={`Matrix A, ${size} by ${size}`}
        >
          {['A₁₁', 'A₁₂', 'A₂₁', 'A₂₂'].map((q) => (
            <div className="sim-quad" key={q}>
              {q}
            </div>
          ))}
        </div>
        <span className="sim-op">×</span>
        <div
          className={`sim-grid ${splitP >= 1 ? 'split' : ''}`}
          aria-label={`Matrix B, ${size} by ${size}`}
        >
          {['B₁₁', 'B₁₂', 'B₂₁', 'B₂₂'].map((q) => (
            <div className="sim-quad" key={q}>
              {q}
            </div>
          ))}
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

      <Lanes
        cores={cores}
        tasks={tasks}
        active={active}
        progress={progress}
        color="var(--accent)"
      />

      <p className="axis-note">
        The task layout is schematic — the seven top-level products are shown
        round-robined into equal waves — but the clock and the run length are
        scaled to the <em>measured</em> runtime for this exact size × core
        configuration from the paper&rsquo;s benchmarks.
      </p>
    </>
  )
}

function Racer({ size, cores, elapsedSim, color, name }) {
  const run = lookup(size, cores)
  const rp = clamp01(elapsedSim / run.cpu)
  const { active, waves, tasks } = useMemo(
    () => buildSchedule(cores, 0, 1),
    [cores],
  )
  const done = rp >= 1

  return (
    <div className={`racer ${done ? 'done' : ''}`}>
      <div className="racer-head">
        <span className="racer-name" style={{ color }}>
          ● {name}: {cores} core{cores > 1 ? 's' : ''}
        </span>
        <span className="racer-meta">
          {waves} wave{waves > 1 ? 's' : ''}
          {cores > 7 ? ` · ${cores - 7} idle` : ''}
        </span>
        {done ? (
          <span className="racer-finish">
            ✓ finished — {run.cpu.toFixed(run.cpu < 1 ? 3 : 2)} s
          </span>
        ) : (
          <span className="racer-clock">
            t = {Math.min(elapsedSim, run.cpu).toFixed(
              run.cpu < 1 ? 3 : 2,
            )}{' '}
            s
          </span>
        )}
      </div>
      <div className="sim-progress">
        <div
          className="sim-progress-fill"
          style={{ width: `${rp * 100}%`, background: color }}
        />
      </div>
      <Lanes
        cores={cores}
        tasks={tasks}
        active={active}
        progress={rp}
        compact
        color={color}
      />
    </div>
  )
}

function Race({ size, coresA, coresB }) {
  const runA = lookup(size, coresA)
  const runB = lookup(size, coresB)
  const slower = Math.max(runA.cpu, runB.cpu)
  const durationMs = 6000
  const [progress, restart] = useRunProgress(
    durationMs,
    `race-${size}-${coresA}-${coresB}`,
  )
  // Both racers share one simulated clock; each finishes when it crosses
  // its own measured runtime, so relative finishing times are true to data.
  const elapsedSim = progress * slower

  const ratio =
    Math.max(runA.cpu, runB.cpu) / Math.min(runA.cpu, runB.cpu)
  const winner = runA.cpu === runB.cpu ? null : runA.cpu < runB.cpu ? 'A' : 'B'
  const winnerCores = winner === 'A' ? coresA : coresB

  return (
    <>
      <div className="sim-stats">
        <span className="sim-chip">
          Shared clock <strong>{elapsedSim.toFixed(2)} s</strong>
        </span>
        <span className="sim-chip">
          Slower run <strong>{slower.toFixed(2)} s</strong>
        </span>
        <button
          type="button"
          className="table-toggle"
          onClick={restart}
          style={{ marginLeft: 'auto' }}
        >
          {progress < 1 ? '⟳ Restart race' : '▶ Race again'}
        </button>
      </div>

      <div className="race-grid">
        <Racer
          size={size}
          cores={coresA}
          elapsedSim={elapsedSim}
          color="var(--series-1)"
          name="Runner A"
        />
        <Racer
          size={size}
          cores={coresB}
          elapsedSim={elapsedSim}
          color="var(--series-2)"
          name="Runner B"
        />
      </div>

      {progress >= 1 && (
        <div className="callout" role="status">
          {winner === null ? (
            <>
              <strong>Dead heat:</strong> both configurations measured{' '}
              {runA.cpu.toFixed(4)} s.
            </>
          ) : (
            <>
              <strong>
                {winnerCores} core{winnerCores > 1 ? 's' : ''} wins
              </strong>{' '}
              — {Math.min(runA.cpu, runB.cpu).toFixed(4)} s vs{' '}
              {Math.max(runA.cpu, runB.cpu).toFixed(4)} s measured, a{' '}
              {ratio.toFixed(2)}× gap on the {size}×{size} multiplication.
            </>
          )}
        </div>
      )}
      <p className="axis-note" style={{ marginTop: 12 }}>
        One shared clock drives both runners; each finishes when it crosses
        its own measured runtime, so the finishing gap is the paper&rsquo;s
        data, not an illustration.
      </p>
    </>
  )
}

export default function Simulate() {
  const [mode, setMode] = useState('single')
  const [size, setSize] = useState(2000)
  const [cores, setCores] = useState(4)
  const [coresB, setCoresB] = useState(1)

  return (
    <>
      <div className="card">
        <h2>Watch a multiplication run</h2>
        <p className="card-sub">
          Pick a size and core count and watch that configuration execute — or
          race two core counts head-to-head. Every run replays against its
          real measured runtime.
        </p>

        <div className="sim-controls">
          <SegGroup
            label="Mode"
            options={[
              { value: 'single', label: 'Single run' },
              { value: 'race', label: 'Race two configs' },
            ]}
            value={mode}
            onChange={setMode}
          />
          <SegGroup
            label="Matrix size"
            options={SIZES.map((s) => ({ value: s, label: `${s}×${s}` }))}
            value={size}
            onChange={setSize}
          />
          <SegGroup
            label={mode === 'race' ? 'Runner A cores' : 'CPU cores'}
            options={CORE_OPTIONS}
            value={cores}
            onChange={setCores}
            narrow
          />
          {mode === 'race' && (
            <SegGroup
              label="Runner B cores"
              options={CORE_OPTIONS}
              value={coresB}
              onChange={setCoresB}
              narrow
            />
          )}
        </div>
      </div>

      <div className="card">
        {mode === 'single' ? (
          <SingleRun size={size} cores={cores} />
        ) : (
          <Race size={size} coresA={cores} coresB={coresB} />
        )}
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
          <li>
            <strong>Race 1 vs 2 cores</strong> to see the biggest single jump
            in the data, or <strong>race 4 vs 12 cores</strong> to see how
            little the extra eight buy.
          </li>
        </ul>
      </div>
    </>
  )
}
