import { useSlopeContext } from '../../context/SlopeContext.jsx'
import { deriveSummary } from '../../utils/geometry.js'
import './SummaryCard.css'

function fmt(value, suffix = '') {
  if (value === null || value === undefined) return '—'
  return `${value}${suffix}`
}

export default function SummaryCard() {
  const { state } = useSlopeContext()
  const summary = deriveSummary(state.benches, state.globalParams)

  const metrics = [
    { label: 'Overall Slope Angle', value: fmt(summary.osa, '°'), accent: true },
    { label: 'Total Height', value: fmt(summary.totalHeight, ' m') },
    { label: 'Total Distance', value: fmt(summary.totalDistance, ' m') },
    { label: 'Bench Count', value: fmt(summary.benchCount) },
    { label: 'Slant Height', value: fmt(summary.slantHeight, ' m') },
    { label: 'Berm Adequacy Ratio', value: fmt(summary.bermAdequacyRatio) },
    {
      label: 'Slope Ratio (V:H)',
      value: `${summary.slopeRatioV} : ${summary.slopeRatioH}`,
    },
    { label: 'Highest RL', value: fmt(summary.highestRL, ' m') },
    { label: 'Lowest RL', value: fmt(summary.lowestRL, ' m') },
  ]

  return (
    <div className="card p-3">
      <h2 className="mb-3">Summary</h2>

      <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-2">
        {metrics.map((m) => (
          <div className="col" key={m.label}>
            <div className={`summary-metric${m.accent ? ' is-accent' : ''}`}>
              <span className="summary-metric-label">{m.label}</span>
              <span className="summary-metric-value">{m.value}</span>
            </div>
          </div>
        ))}
      </div>

      {summary.warnings.length > 0 && (
        <div className="summary-warnings mt-3">
          {summary.warnings.map((w, i) => (
            <div className="alert alert-warning d-flex align-items-center gap-2 py-2 mb-2 small" key={i}>
              <span className="warning-dot" />
              {w}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
