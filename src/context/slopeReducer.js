import { ACTIONS } from './actions.js'
import { SLIDER_LIMITS } from '../constants/defaults.js'
import {
  clampBFA,
  roundCoord,
  buildBenchesFromParams,
  recomputeNonOverridden,
  deriveSliderValues,
} from '../utils/geometry.js'

function clampSlider(param, value) {
  if (param === 'benchFaceAngle') return clampBFA(value)
  const limits = SLIDER_LIMITS[param]
  if (!limits) return value
  if (value < limits.min) return limits.min
  if (value > limits.max) return limits.max
  return value
}

/**
 * @param {import('../utils/geometry.js').SlopeState} state
 * @param {{ type: string, payload?: object }} action
 */
export function slopeReducer(state, action) {
  switch (action.type) {
    case ACTIONS.UPDATE_SLIDER: {
      const { param, value } = action.payload
      const clamped = clampSlider(param, value)
      const stagedParams = { ...state.globalParams, [param]: clamped }
      const newBenches = recomputeNonOverridden(state.benches, stagedParams)
      const derived = deriveSliderValues(newBenches)
      return {
        ...state,
        benches: newBenches,
        globalParams: { ...stagedParams, ...derived },
      }
    }

    case ACTIONS.UPDATE_TABLE_CELL: {
      const { benchId, param, value } = action.payload
      const clamped = clampSlider(param, value)
      const rounded = roundCoord(clamped)
      const newBenches = state.benches.map((bench) => {
        if (bench.id !== benchId) return bench
        return { ...bench, [param]: rounded, overridden: true }
      })
      const derived = deriveSliderValues(newBenches)
      return {
        ...state,
        benches: newBenches,
        globalParams: { ...state.globalParams, ...derived },
      }
    }

    case ACTIONS.SET_BENCH_COUNT: {
      const value = clampSlider('benchCount', action.payload.value)
      const current = state.benches.length
      let newBenches
      if (value > current) {
        const full = buildBenchesFromParams({
          ...state.globalParams,
          benchCount: value,
        })
        newBenches = state.benches.concat(full.slice(current))
      } else if (value < current) {
        newBenches = state.benches.slice(0, value)
      } else {
        newBenches = state.benches
      }
      const newGlobalParams = { ...state.globalParams, benchCount: value }
      const derived = deriveSliderValues(newBenches)
      return {
        ...state,
        benches: newBenches,
        globalParams: { ...newGlobalParams, ...derived },
      }
    }

    case ACTIONS.SET_DIRECTION: {
      return { ...state, direction: action.payload.value }
    }

    case ACTIONS.RESET: {
      const newBenches = buildBenchesFromParams(state.globalParams)
      const derived = deriveSliderValues(newBenches)
      return {
        ...state,
        benches: newBenches,
        globalParams: { ...state.globalParams, ...derived },
      }
    }

    default:
      return state
  }
}
