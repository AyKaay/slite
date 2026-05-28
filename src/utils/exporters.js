import Plotly from 'plotly.js-dist'
import { jsPDF } from 'jspdf'
import { DxfWriter, point3d } from '@tarikjabiri/dxf'
import { benchesToCoords, slantHeight, roundCoord, deriveSummary } from './geometry.js'

function timestamp() {
  return new Date().toISOString().slice(0, 10)
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/* ---------------- CSV ---------------- */

export function exportCSV(benches) {
  const coords = benchesToCoords(benches)
  const header = [
    'Bench',
    'Toe X (m)',
    'Toe RL (m)',
    'Crest X (m)',
    'Crest RL (m)',
    'Height (m)',
    'Face Angle (deg)',
    'Berm Width (m)',
    'Slant Height (m)',
  ]
  const rows = benches.map((b, i) => [
    b.id + 1,
    coords[i].toeX,
    coords[i].toeY,
    coords[i].crestX,
    coords[i].crestY,
    b.benchHeight,
    b.benchFaceAngle,
    b.bermWidth,
    roundCoord(slantHeight(b.benchHeight, b.benchFaceAngle)),
  ])

  const csv = [header, ...rows].map((r) => r.join(',')).join('\r\n')
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `slope-benches-${timestamp()}.csv`
  )
}

/* ---------------- DXF ---------------- */

export function exportDXF(benches) {
  const coords = benchesToCoords(benches)
  if (!coords.length) return

  const writer = new DxfWriter()
  writer.addLayer('SLOPE_PROFILE', 7)
  writer.addLayer('OVERALL_SLOPE', 5)
  writer.addLayer('LABELS', 3)

  const last = coords[coords.length - 1]
  const textHeight = Math.max((last.crestY || 10) * 0.03, 0.5)

  // Slope profile polyline (toe -> crest for each bench, accumulating)
  const profilePoints = []
  for (const c of coords) {
    profilePoints.push({ point: point3d(c.toeX, c.toeY, 0) })
    profilePoints.push({ point: point3d(c.crestX, c.crestY, 0) })
  }
  writer.setCurrentLayerName('SLOPE_PROFILE')
  writer.addLWPolyline(profilePoints)

  // Overall slope line from origin to final crest
  writer.setCurrentLayerName('OVERALL_SLOPE')
  writer.addLine(point3d(0, 0, 0), point3d(last.crestX, last.crestY, 0))

  // RL labels at first toe and final crest
  writer.setCurrentLayerName('LABELS')
  writer.addText(point3d(coords[0].toeX, coords[0].toeY - textHeight * 1.5, 0), textHeight, 'RL 0.0')
  writer.addText(
    point3d(last.crestX + textHeight, last.crestY, 0),
    textHeight,
    `RL ${last.crestY.toFixed(1)}`
  )

  triggerDownload(
    new Blob([writer.stringify()], { type: 'application/dxf' }),
    `slope-profile-${timestamp()}.dxf`
  )
}

/* ---------------- PDF ---------------- */

function drawTable(doc, startX, startY, colWidths, headers, rows, rowHeight) {
  const totalWidth = colWidths.reduce((a, b) => a + b, 0)
  let y = startY

  doc.setFillColor(247, 248, 251)
  doc.setDrawColor(220, 223, 230)
  doc.rect(startX, y, totalWidth, rowHeight, 'FD')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(74, 81, 101)
  let x = startX
  headers.forEach((h, i) => {
    doc.text(String(h), x + 4, y + rowHeight - 5)
    x += colWidths[i]
  })

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(27, 32, 48)
  rows.forEach((row) => {
    y += rowHeight
    doc.setDrawColor(235, 237, 242)
    doc.line(startX, y, startX + totalWidth, y)
    x = startX
    row.forEach((cell, i) => {
      doc.text(String(cell), x + 4, y + rowHeight - 5)
      x += colWidths[i]
    })
  })
  return y + rowHeight
}

export async function exportPDF(benches, globalParams, chartNode) {
  const coords = benchesToCoords(benches)
  const summary = deriveSummary(benches, globalParams)

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const margin = 36
  let y = margin

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(27, 32, 48)
  doc.text('Slope Bench Calculator', margin, y + 4)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(128, 137, 160)
  doc.text(`Generated ${new Date().toLocaleString()}`, margin, y + 20)
  y += 40

  // Chart image
  if (chartNode) {
    try {
      const dataUrl = await Plotly.toImage(chartNode, {
        format: 'png',
        width: 1100,
        height: 520,
        scale: 2,
      })
      const imgW = pageW - margin * 2
      const imgH = (imgW * 520) / 1100
      doc.addImage(dataUrl, 'PNG', margin, y, imgW, imgH)
      y += imgH + 18
    } catch {
      /* chart image is optional — continue without it */
    }
  }

  // Summary metrics
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(27, 32, 48)
  doc.text('Summary', margin, y)
  y += 8

  const fmt = (v, s = '') => (v === null || v === undefined ? '—' : `${v}${s}`)
  const summaryRows = [
    ['Overall Slope Angle', fmt(summary.osa, ' deg')],
    ['Total Height', fmt(summary.totalHeight, ' m')],
    ['Total Distance', fmt(summary.totalDistance, ' m')],
    ['Bench Count', fmt(summary.benchCount)],
    ['Slant Height', fmt(summary.slantHeight, ' m')],
    ['Berm Adequacy Ratio', fmt(summary.bermAdequacyRatio)],
    ['Slope Ratio (V:H)', `${summary.slopeRatioV} : ${summary.slopeRatioH}`],
    ['Highest RL', fmt(summary.highestRL, ' m')],
    ['Lowest RL', fmt(summary.lowestRL, ' m')],
  ]
  y = drawTable(doc, margin, y, [150, 110], ['Metric', 'Value'], summaryRows, 16)
  y += 18

  // Bench schedule
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Bench Schedule', margin, y)
  y += 8

  const benchHeaders = [
    'Bench',
    'Toe RL',
    'Crest RL',
    'Height',
    'Face Angle',
    'Berm Width',
    'Slant Height',
  ]
  const benchRows = benches.map((b, i) => [
    b.id + 1,
    coords[i].toeY,
    coords[i].crestY,
    b.benchHeight,
    `${b.benchFaceAngle} deg`,
    b.bermWidth,
    roundCoord(slantHeight(b.benchHeight, b.benchFaceAngle)),
  ])
  drawTable(doc, margin, y, [50, 70, 70, 60, 70, 75, 80], benchHeaders, benchRows, 15)

  doc.save(`slope-report-${timestamp()}.pdf`)
}
