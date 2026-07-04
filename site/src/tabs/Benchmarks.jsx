import { useState } from 'react'
import { BarChart, LineChart } from '../components/charts.jsx'
import Heatmap from '../components/Heatmap.jsx'
import {
  BENCHMARKS,
  memorySeries,
  runtimeSeries,
  speedupData,
  speedupGrid,
} from '../data.js'

const fmtSec = (v) => `${v}s`

export default function Benchmarks() {
  const [showTable, setShowTable] = useState(false)
  const speedups = speedupData()

  return (
    <>
      <div className="card">
        <h2>Runtime vs. core count</h2>
        <p className="card-sub">
          CPU execution time by matrix size — log scale, lower is better
        </p>
        <LineChart
          series={runtimeSeries()}
          yScale="log"
          yDomain={[0.1, 100]}
          yTicks={[0.1, 1, 10, 100]}
          yFormat={fmtSec}
          tooltipFormat={(v) => `${v.toFixed(3)} s`}
          xLabel="CPU cores"
          yLabel="Runtime (s, log)"
        />
        <p className="axis-note">
          The big drop happens from 1 → 2 cores at every size. Past ~6 cores,
          thread management overhead starts pushing runtime back <em>up</em> on
          the 3000 and 4000 matrices.
        </p>
      </div>

      <div className="card">
        <h2>Speedup map — every core count × every size</h2>
        <p className="card-sub">
          Each cell is one measured run, colored by its speedup over the
          1-core baseline for that matrix size — darker is faster. The best
          cell per row is labeled; hover any cell for the exact runtime.
        </p>
        <Heatmap
          rows={speedupGrid().map((row) => ({
            label: row.label,
            cells: row.cells.map((c) => ({
              x: c.x,
              value: c.value,
              tooltip: [
                { label: 'Runtime', value: `${c.runtime.toFixed(3)} s` },
                { label: 'Speedup', value: `${c.value.toFixed(2)}×` },
              ],
            })),
          }))}
          xLabel="CPU cores"
          valueDomain={[1, 4.6]}
          valueFormat={(v) => `${Number(v.toFixed(1))}×`}
          legendLabel="speedup"
        />
        <p className="axis-note">
          The pattern is the paper&rsquo;s finding at a glance: every row jumps
          from light to dark at 2 cores, and no row keeps getting darker to the
          right — added cores beyond ~4–6 buy nothing, and on the two large
          sizes the cells visibly lighten again as thread overhead wins.
        </p>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Best-case parallel speedup</h2>
          <p className="card-sub">Fastest core count vs. single core</p>
          <BarChart
            categories={speedups.map((s) => s.label)}
            series={[
              {
                label: 'Speedup',
                color: 'var(--series-1)',
                values: speedups.map((s) => s.speedup),
              },
            ]}
            yDomain={[0, 5]}
            yTicks={[0, 1, 2, 3, 4, 5]}
            yFormat={(v) => `${v}×`}
            tooltipFormat={(v) => `${v.toFixed(2)}×`}
            capLabels
            capFormat={(v) => `${v.toFixed(1)}×`}
          />
        </div>

        <div className="card">
          <h2>Memory vs. core count</h2>
          <p className="card-sub">Peak memory by matrix size</p>
          <LineChart
            series={memorySeries()}
            yScale="linear"
            yDomain={[0, 1200]}
            yTicks={[0, 300, 600, 900, 1200]}
            yFormat={(v) => String(v)}
            tooltipFormat={(v) => `${Math.round(v)} MB`}
            xLabel="CPU cores"
            yLabel="Memory (MB)"
          />
        </div>
      </div>

      <div className="card">
        <h2>Best configuration per size</h2>
        <p className="card-sub">From Table 1 of the paper</p>
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Matrix size</th>
                <th className="num">1 core (s)</th>
                <th className="num">Best cores</th>
                <th className="num">Best time (s)</th>
                <th className="num">Speedup</th>
              </tr>
            </thead>
            <tbody>
              {speedups.map((s) => (
                <tr key={s.size}>
                  <td>{s.label}</td>
                  <td className="num">{s.baseline.toFixed(4)}</td>
                  <td className="num">{s.bestCores}</td>
                  <td className="num">{s.best.toFixed(4)}</td>
                  <td className="num">
                    <strong>{s.speedup.toFixed(1)}×</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 14, marginBottom: 0 }}>
          <button
            type="button"
            className="table-toggle"
            aria-expanded={showTable}
            onClick={() => setShowTable((v) => !v)}
          >
            {showTable ? 'Hide' : 'Show'} full dataset ({BENCHMARKS.length}{' '}
            runs)
          </button>
        </p>
        {showTable && (
          <div className="table-scroll" style={{ marginTop: 12 }}>
            <table className="data">
              <thead>
                <tr>
                  <th>Matrix size</th>
                  <th className="num">Cores</th>
                  <th className="num">Runtime (s)</th>
                  <th className="num">Memory (MB)</th>
                </tr>
              </thead>
              <tbody>
                {BENCHMARKS.map((r) => (
                  <tr key={`${r.size}-${r.cores}`}>
                    <td>
                      {r.size}×{r.size}
                    </td>
                    <td className="num">{r.cores}</td>
                    <td className="num">{r.cpu.toFixed(4)}</td>
                    <td className="num">{Math.round(r.mem / 1024 / 1024)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
