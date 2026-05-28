/**
 * @typedef {import('./geometry.js').Bench} Bench
 * @typedef {{ rowId: number, param: string, message: string, severity: 'error'|'warning' }} ValidationResult
 */

/**
 * Validate a single bench's geometric parameters.
 * @param {Bench} bench
 * @returns {ValidationResult[]}
 */
export function validateRow(bench) {
  const results = []

  if (bench.benchHeight <= 0) {
    results.push({
      rowId: bench.id,
      param: 'benchHeight',
      message: 'Bench height must be positive',
      severity: 'error',
    })
  }

  if (bench.benchFaceAngle < 25) {
    results.push({
      rowId: bench.id,
      param: 'benchFaceAngle',
      message: 'Face angle must be at least 25°',
      severity: 'error',
    })
  }

  if (bench.benchFaceAngle > 89) {
    results.push({
      rowId: bench.id,
      param: 'benchFaceAngle',
      message: 'Face angle must be less than 90°',
      severity: 'error',
    })
  }

  if (bench.bermWidth < 0) {
    results.push({
      rowId: bench.id,
      param: 'bermWidth',
      message: 'Berm width cannot be negative',
      severity: 'error',
    })
  }

  return results
}

/**
 * Validate all benches. Returns a flat array of all errors and warnings.
 * @param {Bench[]} benches
 * @returns {ValidationResult[]}
 */
export function validateAll(benches) {
  const results = []
  for (const bench of benches) {
    results.push(...validateRow(bench))
  }
  return results
}
