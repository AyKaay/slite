/**
 * Generates an SVG arc path string in data-coordinate space for Plotly shapes.
 * @param {number} cx - Centre X in data units
 * @param {number} cy - Centre Y in data units
 * @param {number} r - Radius in data units
 * @param {number} startDeg - Start angle in degrees (0 = rightward horizontal)
 * @param {number} endDeg - End angle in degrees
 * @param {0 | 1} sweep - SVG sweep flag: 1 = counterclockwise (LTR), 0 = clockwise (RTL)
 * @returns {string} SVG path string
 */
export function arcPath(cx, cy, r, startDeg, endDeg, sweep) {
  const startRad = (startDeg * Math.PI) / 180
  const endRad = (endDeg * Math.PI) / 180

  const sx = cx + r * Math.cos(startRad)
  const sy = cy + r * Math.sin(startRad)
  const ex = cx + r * Math.cos(endRad)
  const ey = cy + r * Math.sin(endRad)

  const largeArcFlag = endDeg - startDeg > 180 ? 1 : 0

  return `M ${fmt(sx)},${fmt(sy)} A ${fmt(r)},${fmt(r)} 0 ${largeArcFlag},${sweep} ${fmt(ex)},${fmt(ey)}`
}

function fmt(value) {
  return Number(value.toFixed(4))
}
