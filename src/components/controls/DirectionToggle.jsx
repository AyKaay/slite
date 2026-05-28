import { useSlopeContext } from '../../context/SlopeContext.jsx'
import { ACTIONS } from '../../context/actions.js'

export default function DirectionToggle() {
  const { state, dispatch } = useSlopeContext()
  const { direction } = state

  const setDirection = (value) =>
    dispatch({ type: ACTIONS.SET_DIRECTION, payload: { value } })

  return (
    <div className="btn-group w-100" role="group" aria-label="Slope direction">
      <button
        type="button"
        className={`btn btn-sm ${direction === 'ltr' ? 'btn-primary' : 'btn-outline-secondary'}`}
        onClick={() => setDirection('ltr')}
      >
        Left to Right
      </button>
      <button
        type="button"
        className={`btn btn-sm ${direction === 'rtl' ? 'btn-primary' : 'btn-outline-secondary'}`}
        onClick={() => setDirection('rtl')}
      >
        Right to Left
      </button>
    </div>
  )
}
