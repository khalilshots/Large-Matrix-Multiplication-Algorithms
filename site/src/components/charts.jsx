import { useRef, useState } from 'react'

// Shared chart geometry. Charts render into a fixed viewBox and scale
// responsively; pointer coordinates are mapped back into viewBox space.
const W = 720
const H = 300
const PAD = { top: 14, right: 18, bottom: 34, left: 52 }
const plotW = W - PAD.left - PAD.right
const plotH = H - PAD.top - PAD.bottom

function useViewBoxPointer(svgRef) {
  return (e) => {
    const rect = svgRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
      // Wrapper-relative pixel position, for the HTML tooltip.
      px: e.clientX - rect.left,
      py: e.clientY - rect.top,
    }
  }
}

export function Legend({ items, mark = 'line' }) {
  return (
    <div className="legend" role="list">
      {items.map((it) => (
        <span className="legend-item" role="listitem" key={it.label}>
          <span
            className={`legend-swatch ${mark === 'rect' ? 'rect' : ''}`}
            style={{ background: it.color }}
          />
          {it.label}
        </span>
      ))}
    </div>
  )
}

function Tooltip({ pos, title, rows }) {
  if (!pos) return null
  const flip = pos.px > 0.62 * pos.width
  return (
    <div
      className="tooltip"
      style={{
        left: flip ? undefined : pos.px + 16,
        right: flip ? pos.width - pos.px + 16 : undefined,
        top: Math.max(4, pos.py - 20),
      }}
    >
      <div className="tooltip-title">{title}</div>
      {rows.map((r) => (
        <div className="tooltip-row" key={r.label}>
          <span className="tooltip-key" style={{ background: r.color }} />
          <span className="tooltip-label">{r.label}</span>
          <span className="tooltip-value">{r.value}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * Multi-series line chart with a crosshair that snaps to the nearest x
 * position and a single tooltip listing every series at that x.
 * `series`: [{ id, label, color, values: [{x, y}] }] — all series share xs.
 */
export function LineChart({
  series,
  yScale = 'linear',
  yDomain,
  yTicks,
  yFormat = (v) => String(v),
  tooltipFormat = yFormat,
  xLabel,
  yLabel,
}) {
  const svgRef = useRef(null)
  const wrapRef = useRef(null)
  const toVB = useViewBoxPointer(svgRef)
  const [hover, setHover] = useState(null) // { idx, px, py, width }

  const xs = series[0].values.map((v) => v.x)
  const xMin = xs[0]
  const xMax = xs[xs.length - 1]
  const [yMin, yMax] = yDomain

  const xPos = (x) => PAD.left + ((x - xMin) / (xMax - xMin)) * plotW
  const yPos = (y) => {
    const t =
      yScale === 'log'
        ? (Math.log10(y) - Math.log10(yMin)) /
          (Math.log10(yMax) - Math.log10(yMin))
        : (y - yMin) / (yMax - yMin)
    return PAD.top + plotH - t * plotH
  }

  const linePath = (values) =>
    values
      .map((v, i) => `${i === 0 ? 'M' : 'L'}${xPos(v.x)},${yPos(v.y)}`)
      .join('')

  const onMove = (e) => {
    const p = toVB(e)
    const rect = wrapRef.current.getBoundingClientRect()
    // Snap to nearest x position.
    let idx = 0
    let bestDist = Infinity
    xs.forEach((x, i) => {
      const d = Math.abs(xPos(x) - p.x)
      if (d < bestDist) {
        bestDist = d
        idx = i
      }
    })
    setHover({ idx, px: p.px, py: p.py, width: rect.width })
  }

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <Legend items={series} />
      <svg
        ref={svgRef}
        className="chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Line chart: ${series.map((s) => s.label).join(', ')}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {/* gridlines + y ticks */}
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={yPos(t)}
              y2={yPos(t)}
              stroke="var(--grid)"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 8}
              y={yPos(t) + 4}
              textAnchor="end"
              fontSize="11"
              fill="var(--text-muted)"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {yFormat(t)}
            </text>
          </g>
        ))}
        {/* baseline + x ticks */}
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={PAD.top + plotH}
          y2={PAD.top + plotH}
          stroke="var(--baseline)"
          strokeWidth="1"
        />
        {xs.map((x) => (
          <text
            key={x}
            x={xPos(x)}
            y={PAD.top + plotH + 16}
            textAnchor="middle"
            fontSize="11"
            fill="var(--text-muted)"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {x}
          </text>
        ))}
        {xLabel && (
          <text
            x={PAD.left + plotW / 2}
            y={H - 2}
            textAnchor="middle"
            fontSize="11"
            fill="var(--text-muted)"
          >
            {xLabel}
          </text>
        )}
        {yLabel && (
          <text
            x={12}
            y={PAD.top + plotH / 2}
            textAnchor="middle"
            fontSize="11"
            fill="var(--text-muted)"
            transform={`rotate(-90 12 ${PAD.top + plotH / 2})`}
          >
            {yLabel}
          </text>
        )}

        {/* crosshair */}
        {hover !== null && (
          <line
            x1={xPos(xs[hover.idx])}
            x2={xPos(xs[hover.idx])}
            y1={PAD.top}
            y2={PAD.top + plotH}
            stroke="var(--baseline)"
            strokeWidth="1"
          />
        )}

        {/* series lines */}
        {series.map((s) => (
          <path
            key={s.id}
            d={linePath(s.values)}
            fill="none"
            stroke={s.color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}

        {/* markers with a 2px surface ring, emphasized at the hovered x */}
        {series.map((s) =>
          s.values.map((v, i) => (
            <circle
              key={`${s.id}-${v.x}`}
              cx={xPos(v.x)}
              cy={yPos(v.y)}
              r={hover?.idx === i ? 5 : 4}
              fill={s.color}
              stroke="var(--surface-1)"
              strokeWidth="2"
            />
          )),
        )}
      </svg>

      <Tooltip
        pos={hover && { px: hover.px, py: hover.py, width: hover.width }}
        title={`${xLabel ?? 'x'}: ${xs[hover?.idx ?? 0]}`}
        rows={
          hover
            ? series.map((s) => ({
                label: s.label,
                color: s.color,
                value: tooltipFormat(s.values[hover.idx].y),
              }))
            : []
        }
      />
    </div>
  )
}

/**
 * Column chart. Single series (one color for every bar) or grouped series.
 * Bars are ≤24px thick with a 4px rounded data-end, square at the baseline,
 * separated by a 2px surface gap when touching. Each bar is its own hover
 * target (no crosshair on bars).
 */
export function BarChart({
  categories,
  series, // [{ label, color, values: [] }]
  yDomain,
  yTicks,
  yFormat = (v) => String(v),
  tooltipFormat = yFormat,
  yLabel,
  capLabels = false,
  capFormat,
}) {
  const svgRef = useRef(null)
  const wrapRef = useRef(null)
  const toVB = useViewBoxPointer(svgRef)
  const [hover, setHover] = useState(null) // { cat, px, py, width }

  const [yMin, yMax] = yDomain
  const yPos = (y) => PAD.top + plotH - ((y - yMin) / (yMax - yMin)) * plotH

  const bandW = plotW / categories.length
  const barW = Math.min(24, (bandW * 0.7) / series.length)
  const groupW = barW * series.length + 2 * (series.length - 1)

  const barX = (catIdx, sIdx) =>
    PAD.left + catIdx * bandW + (bandW - groupW) / 2 + sIdx * (barW + 2)

  // Rounded top corners, square baseline.
  const barPath = (x, y) => {
    const r = Math.min(4, (PAD.top + plotH - y) / 2)
    const bottom = PAD.top + plotH
    return `M${x},${bottom} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + barW - r},${y} Q${x + barW},${y} ${x + barW},${y + r} L${x + barW},${bottom} Z`
  }

  const onMove = (e) => {
    const p = toVB(e)
    const rect = wrapRef.current.getBoundingClientRect()
    const cat = Math.max(
      0,
      Math.min(
        categories.length - 1,
        Math.floor((p.x - PAD.left) / bandW),
      ),
    )
    setHover({ cat, px: p.px, py: p.py, width: rect.width })
  }

  return (
    <div className="chart-wrap" ref={wrapRef}>
      {series.length > 1 && <Legend items={series} mark="rect" />}
      <svg
        ref={svgRef}
        className="chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Bar chart: ${categories.join(', ')}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={yPos(t)}
              y2={yPos(t)}
              stroke="var(--grid)"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 8}
              y={yPos(t) + 4}
              textAnchor="end"
              fontSize="11"
              fill="var(--text-muted)"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {yFormat(t)}
            </text>
          </g>
        ))}
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={PAD.top + plotH}
          y2={PAD.top + plotH}
          stroke="var(--baseline)"
          strokeWidth="1"
        />

        {categories.map((cat, ci) => (
          <text
            key={cat}
            x={PAD.left + ci * bandW + bandW / 2}
            y={PAD.top + plotH + 16}
            textAnchor="middle"
            fontSize="11"
            fill="var(--text-muted)"
          >
            {cat}
          </text>
        ))}
        {yLabel && (
          <text
            x={12}
            y={PAD.top + plotH / 2}
            textAnchor="middle"
            fontSize="11"
            fill="var(--text-muted)"
            transform={`rotate(-90 12 ${PAD.top + plotH / 2})`}
          >
            {yLabel}
          </text>
        )}

        {series.map((s, si) =>
          s.values.map((v, ci) => (
            <path
              key={`${s.label}-${categories[ci]}`}
              d={barPath(barX(ci, si), yPos(v))}
              fill={s.color}
              opacity={hover === null || hover.cat === ci ? 1 : 0.45}
            />
          )),
        )}

        {capLabels &&
          series.length === 1 &&
          series[0].values.map((v, ci) => (
            <text
              key={categories[ci]}
              x={barX(ci, 0) + barW / 2}
              y={yPos(v) - 7}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="600"
              fill="var(--text-secondary)"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {(capFormat ?? yFormat)(v)}
            </text>
          ))}
      </svg>

      <Tooltip
        pos={hover && { px: hover.px, py: hover.py, width: hover.width }}
        title={hover ? categories[hover.cat] : ''}
        rows={
          hover
            ? series.map((s) => ({
                label: s.label,
                color: s.color,
                value: tooltipFormat(s.values[hover.cat]),
              }))
            : []
        }
      />
    </div>
  )
}
