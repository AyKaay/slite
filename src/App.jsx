import { SlopeProvider } from './context/SlopeContext.jsx'
import SliderPanel from './components/SliderPanel/SliderPanel.jsx'
import Chart from './components/Chart/Chart.jsx'
import SummaryCard from './components/SummaryCard/SummaryCard.jsx'
import DataTable from './components/DataTable/DataTable.jsx'
import './App.css'

function App() {
  return (
    <SlopeProvider>
      <div className="container-fluid px-3 px-lg-4 py-3 app-shell">
        <header className="app-header mb-3">
          <div className="app-brand" aria-hidden="true">
            <span className="app-brand-mark" />
          </div>
          <div>
            <h1 className="app-title mb-0">Slope Bench Calculator</h1>
            <p className="app-subtitle mb-0">Open-pit bench geometry designer</p>
          </div>
        </header>

        {/* Top row: sliders + chart */}
        <div className="row g-3 mb-3">
          <div className="col-12 col-md-3 col-lg-2">
            <SliderPanel />
          </div>
          <div
            className="col-12 col-md-9 col-lg-10"
            style={{ minHeight: '420px' }}
          >
            <Chart />
          </div>
        </div>

        {/* Summary metrics */}
        <div className="row mb-3">
          <div className="col-12">
            <SummaryCard />
          </div>
        </div>

        {/* Data table */}
        <div className="row">
          <div className="col-12">
            <DataTable />
          </div>
        </div>
      </div>
    </SlopeProvider>
  )
}

export default App
