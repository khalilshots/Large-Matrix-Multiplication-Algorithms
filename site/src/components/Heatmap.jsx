import { useRef, useState } from 'react'

// Sequential blue ramp (light → dark), one hue for magnitude.
const RAMP = [
  '#cde2fb',
  '#b7d3f6',
  '#9ec5f4',
  '#86b6ef',
  '#6da7ec',
  '#5598e7',
  '#3987e5',
  '#2a78d6',
  '#256abf',
  '#1c5cab',
  '#184f95',
  '#104281',
  '#0d366b',
]

const W = 720
const PAD = { top: 8, right: 18, bottom: 46, left: 86 }
const CELL_H = 44
const GAP = 2

/**
 * Grid heatmap: one row per y-category, one column per x-category, cell
 * fill encodes magnitude on a single-hue sequential ramp. Each cell is its
 * own hover target; the per-row maximum is direct-labeled (dark cells take
 * white ink). A scale legend maps the ramp to the value domain.
 * `rows`: [{ label, cells: [{ x, value, tooltip: [{label, value}] }] }]
 */
export default function Heatmap({
  rows,
  xLabel,
  valueDomain,
  valueFormat = (v) => String(v),
  legendLabel,
}) {
  const svgRef = useRef(null)
  const wrapRef = useRef(null)
  const [hover, setHover] = useState(null) // { ri, ci, px, py, width }

  const nCols = rows[0].cells.length
  const plotW = W - PAD.left - PAD.right
  const H = PAD.top + rows.length * CELL_H + PAD.bottom
  const cellW = plotW / nCols
  const [vMin, vMax] = valueDomain

  const color = (v) => {
    const t = Math.max(0, Math.min(1, (v - vMin) / (vMax - vMin)))
    return RAMP[Math.round(t * (RAMP.length - 1))]
  }
  // White ink on the dark half of the ramp, dark ink on the light half.
  const inkFor = (v) =>
    (v - vMin) / (vMax - vMin) > 0.45 ? '#ffffff' : '#0b0b0b'

  const cellX = (ci) => PAD.left + ci * cellW
  const cellY = (ri) => PAD.top + ri * CELL_H

  const onMove = (e) => {
    const rect = svgRef.current.getBoundingClientRect()
    const wrap = wrapRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    const y = ((e.clientY - rect.top) / rect.height) * H
    const ci = Math.floor((x - PAD.left) / cellW)
    const ri = Math.floor((y - PAD.top) / CELL_H)
    if (ci < 0 || ci >= nCols || ri < 0 || ri >= rows.length) {
      setHover(null)
      return
    }
    setHover({
      ri,
      ci,
      px: e.clientX - wrap.left,
      py: e.clientY - wrap.top,
      width: wrap.width,
    })
  }

  const legendW = 140
  // Reserve room after the gradient for the max label + legend title.
  const legendX = W - PAD.right - legendW - 100
  const legendY = H - 18

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <svg
        ref={svgRef}
        className="chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Heatmap of ${legendLabel} by ${xLabel} and matrix size`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="hm-ramp" x1="0" y1="0" x2="1" y2="0">
            {RAMP.map((c, i) => (
              <stop key={c} offset={i / (RAMP.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        </defs>

        {rows.map((row, ri) => {
          const best = row.cells.reduce((a, b) =>
            b.value > a.value ? b : a,
          )
          return (
            <g key={row.label}>
              <text
                x={PAD.left - 12}
                y={cellY(ri) + CELL_H / 2 + 4}
                textAnchor="end"
                fontSize="12"
                fill="var(--text-secondary)"
              >
                {row.label}
              </text>
              {row.cells.map((cell, ci) => {
                const hovered = hover?.ri === ri && hover?.ci === ci
                return (
                  <g key={cell.x}>
                    <rect
                      x={cellX(ci) + GAP / 2}
                      y={cellY(ri) + GAP / 2}
                      width={cellW - GAP}
                      height={CELL_H - GAP}
                      rx="3"
                      fill={color(cell.value)}
                      opacity={hover === null || hovered ? 1 : 0.75}
                      stroke={hovered ? 'var(--text-primary)' : 'none'}
                      strokeWidth={hovered ? 1.5 : 0}
                    />
                    {cell === best && (
                      <text
                        x={cellX(ci) + cellW / 2}
                        y={cellY(ri) + CELL_H / 2 + 4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="650"
                        fill={inkFor(cell.value)}
                        pointerEvents="none"
                      >
                        {valueFormat(cell.value)}
                      </text>
                    )}
                  </g>
                )
              })}
            </g>
          )
        })}

        {/* x axis */}
        {rows[0].cells.map((cell, ci) => (
          <text
            key={cell.x}
            x={cellX(ci) + cellW / 2}
            y={PAD.top + rows.length * CELL_H + 16}
            textAnchor="middle"
            fontSize="11"
            fill="var(--text-muted)"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {cell.x}
          </text>
        ))}
        <text
          x={PAD.left}
          y={legendY + 9}
          fontSize="11"
          fill="var(--text-muted)"
        >
          {xLabel}
        </text>

        {/* scale legend */}
        <rect
          x={legendX}
          y={legendY}
          width={legendW}
          height="10"
          rx="3"
          fill="url(#hm-ramp)"
        />
        <text
          x={legendX - 8}
          y={legendY + 9}
          textAnchor="end"
          fontSize="11"
          fill="var(--text-muted)"
        >
          {valueFormat(vMin)}
        </text>
        <text
          x={legendX + legendW + 8}
          y={legendY + 9}
          fontSize="11"
          fill="var(--text-muted)"
        >
          {valueFormat(vMax)} {legendLabel}
        </text>
      </svg>

      {hover && (
        <div
          className="tooltip"
          style={{
            left:
              hover.px > 0.62 * hover.width ? undefined : hover.px + 16,
            right:
              hover.px > 0.62 * hover.width
                ? hover.width - hover.px + 16
                : undefined,
            top: Math.max(4, hover.py - 20),
          }}
        >
          <div className="tooltip-title">
            {rows[hover.ri].label} · {rows[hover.ri].cells[hover.ci].x}{' '}
            {xLabel}
          </div>
          {rows[hover.ri].cells[hover.ci].tooltip.map((r) => (
            <div className="tooltip-row" key={r.label}>
              <span className="tooltip-label">{r.label}</span>
              <span className="tooltip-value">{r.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
