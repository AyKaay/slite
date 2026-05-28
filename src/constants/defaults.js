export const DEFAULTS = {
  benchHeight: 10,
  benchFaceAngle: 70,
  bermWidth: 5,
  benchCount: 4,
  direction: 'ltr',
}

export const SLIDER_LIMITS = {
  benchHeight:    { min: 3,  max: 30, step: 1 },
  benchFaceAngle: { min: 25, max: 89, step: 1 },
  bermWidth:      { min: 0,  max: 20, step: 1 },
  benchCount:     { min: 1,  max: 20, step: 1 },
}

export const BERM_ADEQUACY_MIN_RATIO = 0.3
export const FLOAT_PRECISION = 3 // decimal places for all stored coords
export const DEBOUNCE_MS = 250
