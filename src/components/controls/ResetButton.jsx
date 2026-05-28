import { useSlopeContext } from '../../context/SlopeContext.jsx'
import { ACTIONS } from '../../context/actions.js'

export default function ResetButton() {
  const { dispatch } = useSlopeContext()
  return (
    <button
      type="button"
      className="btn btn-outline-danger btn-sm"
      onClick={() => dispatch({ type: ACTIONS.RESET })}
    >
      Reset
    </button>
  )
}
