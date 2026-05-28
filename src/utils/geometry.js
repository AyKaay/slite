import {
  FLOAT_PRECISION,
  BERM_ADEQUACY_MIN_RATIO,
  DEFAULTS,
} from '../constants/defaults.js'

/**
 * @typedef {{ id: number, benchHeight: number, benchFaceAngle: number, bermWidth: number, overridden: boolean }} Bench
 * @typedef {{ benchHeight: number|null, benchFaceAngle: number|null, bermWidth: number|null, benchCount: number }} GlobalParams
 * @typedef {{ toeX: number, toeY: number, crestX: number, crestY: number }} BenchCoords
 */

/**
 * Clamp BFA to valid range.
 * @param {number} bfa
 * @returns {number}
 */
export function clampBFA(bfa) {
  if (bfa < 25) return 25
  if (bfa > 89) return 89
  return bfa
}

/**
 * Round a number to FLOAT_PRECISION decimal places.
 * @param {number} value
 * @returns {number}
 */
export function roundCoord(value) {
  const f = 10 ** FLOAT_PRECISION
  return Math.round(value * f) / f
}

/**
 * Compute horizontal face projection for a bench.
 * @param {number} bh
 * @param {number} bfa
 * @returns {number}
 */
export function faceProjection(bh, bfa) {
  return bh / Math.tan((bfa * Math.PI) / 180)
}

/**
 * Compute slant height (actual face length) for a bench.
 * @param {number} bh
 * @param {number} bfa
 * @returns {number}
 */
export function slantHeight(bh, bfa) {
  return bh / Math.sin((bfa * Math.PI) / 180)
}

/**
 * Build Bench[] from uniform global parameters. Stores geometric params only.
 * @param {GlobalParams} globalParams
 * @returns {Bench[]}
 */
export function buildBenchesFromParams(globalParams) {
  const bh = globalParams.benchHeight ?? DEFAULTS.benchHeight
  const bfa = globalParams.benchFaceAngle ?? DEFAULTS.benchFaceAngle
  const bw = globalParams.bermWidth ?? DEFAULTS.bermWidth
  const count = globalParams.benchCount

  const benches = []
  for (let i = 0; i < count; i++) {
    benches.push({
      id: i,
      benchHeight: roundCoord(bh),
      benchFaceAngle: roundCoord(bfa),
      bermWidth: roundCoord(bw),
      overridden: false,
    })
  }
  return benches
}

/**
 * Derive XY coordinates from a Bench[] by accumulating from origin (0,0).
 * The ONLY place coordinates are computed. Never stored in state.
 * @param {Bench[]} benches
 * @returns {BenchCoords[]}
 */
export function benchesToCoords(benches) {
  const coords = []
  let toeX = 0
  let toeY = 0

  for (const bench of benches) {
    const fp = faceProjection(bench.benchHeight, bench.benchFaceAngle)
    const crestX = toeX + fp
    const crestY = toeY + bench.benchHeight

    coords.push({
      toeX: roundCoord(toeX),
      toeY: roundCoord(toeY),
      crestX: roundCoord(crestX),
      crestY: roundCoord(crestY),
    })

    toeX = crestX + bench.bermWidth
    toeY = crestY
  }

  return coords
}

/**
 * Derive OSA from bench array.
 * @param {Bench[]} benches
 * @returns {number} degrees
 */
export function deriveOSA(benches) {
  if (!benches.length) return 0
  const coords = benchesToCoords(benches)
  const last = coords[coords.length - 1]
  if (last.crestX === 0) return 0
  return (Math.atan(last.crestY / last.crestX) * 180) / Math.PI
}

/**
 * Recompute non-overridden benches after a slider change.
 * Overridden benches keep their existing geometric params.
 * @param {Bench[]} benches
 * @param {GlobalParams} globalParams
 * @returns {Bench[]}
 */
export function recomputeNonOverridden(benches, globalParams) {
  const fresh = buildBenchesFromParams(globalParams)
  return fresh.map((freshBench, i) => {
    const original = benches[i]
    if (original && original.overridden) return original
    return freshBench
  })
}

/**
 * Check if all benches share the same value for a given param.
 * Returns the uniform value if so, null if mixed.
 * @param {Bench[]} benches
 * @param {'benchHeight' | 'benchFaceAngle' | 'bermWidth'} param
 * @returns {number | null}
 */
export function deriveUniformValue(benches, param) {
  if (!benches.length) return null
  const tolerance = param === 'benchFaceAngle' ? 0.01 : 1e-9
  const first = benches[0][param]
  const uniform = benches.every((b) => Math.abs(b[param] - first) <= tolerance)
  return uniform ? first : null
}

/**
 * Derive all three slider display values from bench array.
 * @param {Bench[]} benches
 * @returns {{ benchHeight: number|null, benchFaceAngle: number|null, bermWidth: number|null }}
 */
export function deriveSliderValues(benches) {
  return {
    benchHeight: deriveUniformValue(benches, 'benchHeight'),
    benchFaceAngle: deriveUniformValue(benches, 'benchFaceAngle'),
    bermWidth: deriveUniformValue(benches, 'bermWidth'),
  }
}

/**
 * Build full summary data.
 * @param {Bench[]} benches
 * @param {GlobalParams} globalParams
 * @returns {import('../constants/defaults.js').SummaryData}
 */
// eslint-disable-next-line no-unused-vars
export function deriveSummary(benches, globalParams) {
  if (!benches.length) {
    return {
      osa: 0,
      totalHeight: 0,
      totalDistance: 0,
      benchCount: 0,
      slantHeight: null,
      bermAdequacyRatio: null,
      slopeRatioV: 1,
      slopeRatioH: 0,
      highestRL: 0,
      lowestRL: 0,
      warnings: [],
    }
  }

  const coords = benchesToCoords(benches)
  const last = coords[coords.length - 1]
  const totalHeight = last.crestY
  const totalDistance = last.crestX
  const osa = deriveOSA(benches)

  const uniformBH = deriveUniformValue(benches, 'benchHeight')
  const uniformBFA = deriveUniformValue(benches, 'benchFaceAngle')
  const uniformBW = deriveUniformValue(benches, 'bermWidth')

  const slant =
    uniformBH !== null && uniformBFA !== null
      ? roundCoord(slantHeight(uniformBH, uniformBFA))
      : null

  const bermAdequacyRatio =
    uniformBW !== null && uniformBH !== null && uniformBH !== 0
      ? roundCoord(uniformBW / uniformBH)
      : null

  const slopeRatioV = 1
  const slopeRatioH = totalHeight !== 0 ? roundCoord(totalDistance / totalHeight) : 0

  const warnings = []
  if (benches.some((b) => osa > b.benchFaceAngle)) {
    warnings.push('Overall slope exceeds face angle')
  }
  for (const b of benches) {
    if (b.benchHeight > 0 && b.bermWidth / b.benchHeight < BERM_ADEQUACY_MIN_RATIO) {
      warnings.push(`Bench ${b.id + 1} berm may be undersized`)
    }
  }

  return {
    osa: roundCoord(osa),
    totalHeight: roundCoord(totalHeight),
    totalDistance: roundCoord(totalDistance),
    benchCount: benches.length,
    slantHeight: slant,
    bermAdequacyRatio,
    slopeRatioV,
    slopeRatioH,
    highestRL: roundCoord(last.crestY),
    lowestRL: 0,
    warnings,
  }
}
