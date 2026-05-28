import { useSlopeContext } from '../../context/SlopeContext.jsx'
import { ACTIONS } from '../../context/actions.js'
import { SLIDER_LIMITS } from '../../constants/defaults.js'
import DirectionToggle from '../controls/DirectionToggle.jsx'
import ResetButton from '../controls/ResetButton.jsx'
import './SliderPanel.css'

const SLIDER_ACTION = {
  benchHeight: ACTIONS.UPDATE_SLIDER,
  benchFaceAngle: ACTIONS.UPDATE_SLIDER,
  bermWidth: ACTIONS.UPDATE_SLIDER,
  benchCount: ACTIONS.SET_BENCH_COUNT,
}

function SliderControl({ label, param, value, min, max, step }) {
  const { dispatch } = useSlopeContext()
  const isNull = value === null || value === undefined
  const sliderValue = isNull ? (min + max) / 2 : value

  const handleChange = (e) => {
    const numeric = Number(e.target.value)
    const type = SLIDER_ACTION[param]
    if (type === ACTIONS.SET_BENCH_COUNT) {
      dispatch({ type, payload: { value: numeric } })
    } else {
      dispatch({ type, payload: { param, value: numeric } })
    }
  }

  return (
    <div className="slider-control">
      <div className="d-flex justify-content-between align-items-center mb-1">
        <label className="slider-label">{label}</label>
        <span className={`slider-readout${isNull ? ' is-null' : ''}`}>
          {isNull ? '—' : value}
        </span>
      </div>
      <input
        type="range"
        className="form-range"
        min={min}
        max={max}
        step={step}
        value={sliderValue}
        onChange={handleChange}
      />
    </div>
  )
}

export default function SliderPanel() {
  const { state } = useSlopeContext()
  const { globalParams } = state

  return (
    <div className="slider-panel card p-3">
      <h2 className="fs-6 fw-semibold mb-3">Bench Parameters</h2>

      <div className="row row-cols-2 row-cols-md-1 g-3">
        <div className="col">
          <SliderControl
            label="Bench Height (m)"
            param="benchHeight"
            value={globalParams.benchHeight}
            {...SLIDER_LIMITS.benchHeight}
          />
        </div>
        <div className="col">
          <SliderControl
            label="Bench Face Angle (°)"
            param="benchFaceAngle"
            value={globalParams.benchFaceAngle}
            {...SLIDER_LIMITS.benchFaceAngle}
          />
        </div>
        <div className="col">
          <SliderControl
            label="Berm Width (m)"
            param="bermWidth"
            value={globalParams.bermWidth}
            {...SLIDER_LIMITS.bermWidth}
          />
        </div>
        <div className="col">
          <SliderControl
            label="Bench Count"
            param="benchCount"
            value={globalParams.benchCount}
            {...SLIDER_LIMITS.benchCount}
          />
        </div>
      </div>

      <hr className="slider-divider" />

      <div className="mb-3">
        <label className="slider-label d-block mb-2">Direction</label>
        <DirectionToggle />
      </div>

      <div className="d-grid">
        <ResetButton />
      </div>
    </div>
  )
}
