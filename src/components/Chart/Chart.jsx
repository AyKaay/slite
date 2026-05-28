import { useEffect, useRef } from 'react'
import Plotly from 'plotly.js-dist'
import { useSlopeContext } from '../../context/SlopeContext.jsx'
import {
  buildTraces,
  buildShapes,
  buildAnnotations,
} from '../../utils/plotlyBuilder.js'
import './Chart.css'

const CONFIG = { displayModeBar: false, responsive: true }

function buildLayout(benches, direction) {
  const axisCommon = {
    gridcolor: '#eceef3',
    linecolor: '#d4d8e2',
    tickcolor: '#d4d8e2',
    zeroline: false,
    titlefont: { size: 12, color: '#6b7280' },
    tickfont: { size: 11, color: '#8089a0' },
  }
  return {
    margin: { l: 52, r: 18, t: 18, b: 50 },
    xaxis: { title: 'Distance (m)', ...axisCommon },
    yaxis: { title: 'RL (m)', scaleanchor: 'x', scaleratio: 1, ...axisCommon },
    plot_bgcolor: '#fbfcfe',
    paper_bgcolor: 'transparent',
    legend: {
      x: 0.01,
      y: 0.99,
      bgcolor: 'rgba(255,255,255,0.9)',
      bordercolor: '#e4e7ee',
      borderwidth: 1,
      font: { size: 12, color: '#4a5165' },
    },
    font: { size: 12, family: "'Inter', system-ui, sans-serif", color: '#4a5165' },
    shapes: buildShapes(benches, direction),
    annotations: buildAnnotations(benches, direction),
  }
}

export default function Chart() {
  const ref = useRef(null)
  const initialised = useRef(false)
  const { state } = useSlopeContext()
  const { benches, direction } = state

  useEffect(() => {
    if (!ref.current) return
    const traces = buildTraces(benches, direction)
    const layout = buildLayout(benches, direction)
    if (!initialised.current) {
      Plotly.newPlot(ref.current, traces, layout, CONFIG)
      initialised.current = true
    } else {
      Plotly.react(ref.current, traces, layout, CONFIG)
    }
  }, [benches, direction])

  useEffect(() => {
    const node = ref.current
    return () => {
      if (node) Plotly.purge(node)
    }
  }, [])

  return (
    <div className="card chart-card p-2 p-md-3">
      <div ref={ref} className="chart-container" />
    </div>
  )
}
