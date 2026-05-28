import { arcPath } from './arcPath.js'
import { benchesToCoords, deriveOSA, faceProjection } from './geometry.js'

/**
 * @typedef {import('./geometry.js').Bench} Bench
 * @typedef {'ltr'|'rtl'} Direction
 */

/**
 * Mirror an X coordinate for RTL display. LTR returns x unchanged.
 * @param {number} x
 * @param {number} totalX
 * @param {Direction} direction
 * @returns {number}
 */
export function mirrorX(x, totalX, direction) {
  return direction === 'rtl' ? totalX - x : x
}

/**
 * Build Plotly traces from bench state.
 * @param {Bench[]} benches
 * @param {Direction} direction
 * @returns {object[]}
 */
export function buildTraces(benches, direction) {
  if (!benches.length) return []
  const coords = benchesToCoords(benches)
  const totalX = coords[coords.length - 1].crestX

  const xs = []
  const ys = []
  const text = []
  const markerColors = []

  for (const c of coords) {
    xs.push(mirrorX(c.toeX, totalX, direction))
    ys.push(c.toeY)
    text.push('TOE')
    markerColors.push('#22c55e')

    xs.push(mirrorX(c.crestX, totalX, direction))
    ys.push(c.crestY)
    text.push('CREST')
    markerColors.push('#ef4444')
  }

  const last = coords[coords.length - 1]

  const profile = {
    type: 'scatter',
    mode: 'lines+markers',
    x: xs,
    y: ys,
    text,
    line: { color: '#f97316', width: 2.5 },
    marker: {
      color: markerColors,
      size: 9,
      symbol: 'circle',
      line: { color: 'white', width: 1.5 },
    },
    name: 'Slope Profile',
    hovertemplate: '%{text}<br>X: %{x:.2f}m  RL: %{y:.2f}m<extra></extra>',
  }

  const overall = {
    type: 'scatter',
    mode: 'lines',
    x: [mirrorX(0, totalX, direction), mirrorX(last.crestX, totalX, direction)],
    y: [0, last.crestY],
    line: { color: '#3b82f6', dash: 'dash', width: 1.8 },
    name: 'Overall Slope',
    hoverinfo: 'skip',
  }

  return [profile, overall]
}

/**
 * Build the SVG arc path for a bench face angle, mirror-aware.
 * In RTL the wedge is the mirror image of the LTR wedge.
 */
function faceArc(cx, cy, r, bfa, direction) {
  return direction === 'ltr'
    ? arcPath(cx, cy, r, 0, bfa, 1)
    : arcPath(cx, cy, r, 180, 180 - bfa, 0)
}

/**
 * Build Plotly shapes (per-bench face arcs, reference lines, OSA arc).
 * @param {Bench[]} benches
 * @param {Direction} direction
 * @returns {object[]}
 */
export function buildShapes(benches, direction) {
  if (!benches.length) return []
  if (benches[0].benchHeight <= 0) return []

  const coords = benchesToCoords(benches)
  const totalX = coords[coords.length - 1].crestX
  const osa = deriveOSA(benches)

  const shapes = []

  // Per-bench: short horizontal reference line + face angle arc at each toe
  benches.forEach((bench, i) => {
    const bh = bench.benchHeight
    if (bh <= 0) return
    const cx = mirrorX(coords[i].toeX, totalX, direction)
    const cy = coords[i].toeY
    const refLen = bh * 0.4

    shapes.push({
      type: 'line',
      x0: cx,
      y0: cy,
      x1: mirrorX(coords[i].toeX + refLen, totalX, direction),
      y1: cy,
      line: { color: '#aaa', width: 1, dash: 'dot' },
    })

    shapes.push({
      type: 'path',
      path: faceArc(cx, cy, bh * 0.28, bench.benchFaceAngle, direction),
      line: { color: '#f97316', width: 2 },
      fillcolor: 'rgba(249,115,22,0.08)',
      fill: 'toself',
    })
  })

  // OSA arc — once, anchored at the first toe (origin, mirrored)
  const originX = mirrorX(0, totalX, direction)
  shapes.push({
    type: 'path',
    path: faceArc(originX, 0, benches[0].benchHeight * 0.52, osa, direction),
    line: { color: '#3b82f6', width: 1.8, dash: 'dot' },
    fillcolor: 'rgba(59,130,246,0.06)',
    fill: 'toself',
  })

  return shapes
}

/**
 * Build Plotly annotations.
 * @param {Bench[]} benches
 * @param {Direction} direction
 * @returns {object[]}
 */
export function buildAnnotations(benches, direction) {
  if (!benches.length) return []
  if (benches[0].benchHeight <= 0) return []

  const coords = benchesToCoords(benches)
  const totalX = coords[coords.length - 1].crestX
  const osa = deriveOSA(benches)
  const last = coords[coords.length - 1]

  const base = { showarrow: false, bgcolor: 'rgba(255,255,255,0.85)', borderpad: 3 }
  const annotations = []

  // Per-bench labels: face angle (inside arc) and height (on the face)
  benches.forEach((bench, i) => {
    const bh = bench.benchHeight
    const bfa = bench.benchFaceAngle
    if (bh <= 0) return
    const cx = mirrorX(coords[i].toeX, totalX, direction)
    const cy = coords[i].toeY
    const fp = faceProjection(bh, bfa)

    // Face angle label — mid-wedge of this bench's arc
    const labelDeg = direction === 'ltr' ? bfa / 2 : 180 - bfa / 2
    const labelRad = (labelDeg * Math.PI) / 180
    const r = bh * 0.42
    annotations.push({
      ...base,
      x: cx + r * Math.cos(labelRad),
      y: cy + r * Math.sin(labelRad),
      text: `${bfa.toFixed(0)}°`,
      font: { color: '#f97316', size: 11 },
    })

    // Height label — upper portion of the face
    annotations.push({
      ...base,
      x: mirrorX(coords[i].toeX + fp * 0.6, totalX, direction),
      y: cy + bh * 0.6,
      text: `H ${bh.toFixed(1)}`,
      font: { color: '#555', size: 11 },
    })
  })

  // Per-berm label: berm width between consecutive benches
  for (let i = 0; i < benches.length - 1; i++) {
    const midX = (coords[i].crestX + coords[i + 1].toeX) / 2
    annotations.push({
      ...base,
      x: mirrorX(midX, totalX, direction),
      y: coords[i].crestY + benches[i].benchHeight * 0.1,
      text: `W ${benches[i].bermWidth.toFixed(1)}`,
      font: { color: '#0d9488', size: 11 },
    })
  }

  // OSA label — inside OSA arc, anchored at first toe (mirrored origin)
  const originX = mirrorX(0, totalX, direction)
  const osaDeg = direction === 'ltr' ? osa / 2 : 180 - osa / 2
  const osaRad = (osaDeg * Math.PI) / 180
  const osaR = benches[0].benchHeight * 0.66
  annotations.push({
    ...base,
    x: originX + osaR * Math.cos(osaRad),
    y: osaR * Math.sin(osaRad),
    text: `OSA ${osa.toFixed(1)}°`,
    font: { color: '#3b82f6' },
  })

  // RL 0.0 — below first TOE
  annotations.push({
    ...base,
    x: mirrorX(coords[0].toeX, totalX, direction),
    y: coords[0].toeY - benches[0].benchHeight * 0.12,
    text: 'RL 0.0',
    font: { color: '#ef4444' },
  })

  // RL X.X — above final CREST
  annotations.push({
    ...base,
    x: mirrorX(last.crestX, totalX, direction),
    y: last.crestY + benches[benches.length - 1].benchHeight * 0.12,
    text: `RL ${last.crestY.toFixed(1)}`,
    font: { color: '#f97316' },
  })

  return annotations
}
