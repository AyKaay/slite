import { useState } from 'react'
import { useSlopeContext } from '../../context/SlopeContext.jsx'
import { exportCSV, exportDXF, exportPDF } from '../../utils/exporters.js'

export default function ExportButtons() {
  const { state } = useSlopeContext()
  const { benches, globalParams } = state
  const [busy, setBusy] = useState(false)

  const handlePDF = async () => {
    setBusy(true)
    try {
      const chartNode = document.querySelector('.chart-container')
      await exportPDF(benches, globalParams, chartNode)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="d-flex gap-2 flex-wrap">
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        onClick={() => exportCSV(benches)}
      >
        Export CSV
      </button>
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        onClick={() => exportDXF(benches)}
      >
        Export DXF
      </button>
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        onClick={handlePDF}
        disabled={busy}
      >
        {busy ? 'Generating…' : 'Export PDF'}
      </button>
    </div>
  )
}
