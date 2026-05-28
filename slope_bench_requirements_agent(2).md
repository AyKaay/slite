# Slope Bench Calculator — Agent-Ready Requirements & Design Specification

---

## 0. How To Use This Document

This document is written for an agentic AI builder. Each section is self-contained and executable in sequence. Do not skip sections. Do not infer values not stated here — if something is ambiguous, stop and ask.

---

## 1. Stack & Tooling

| Concern | Decision |
|---|---|
| Framework | React 18 |
| Build tool | Vite |
| Styling | Bootstrap 5 + plain CSS files per component |
| State | React Context + useReducer |
| Charting | `plotly.js-dist` |
| Table | AG Grid (`ag-grid-react`) |
| DXF export | `dxf-writer` (v2, out of scope) |
| PDF export | `jsPDF` (v2, out of scope) |
| Debounce | Native `setTimeout` / `clearTimeout` — no lodash |

### 1.1 Installation Commands

Run in order. Do not alter versions unless a dependency conflict requires it.

```bash
npm create vite@latest slite -- --template react
cd slite
npm install
npm install bootstrap
npm install plotly.js-dist
npm install ag-grid-react ag-grid-community
```

Import Bootstrap in `src/main.jsx` before any other CSS:

```javascript
import 'bootstrap/dist/css/bootstrap.min.css'
```

---

## 2. File & Folder Structure

Create exactly this structure. Do not add extra folders or files unless a task explicitly requires it.

```
src/
  constants/
    defaults.js
  context/
    SlopeContext.jsx
    slopeReducer.js
    actions.js
  utils/
    geometry.js
    validation.js
    plotlyBuilder.js
    arcPath.js
  components/
    SliderPanel/
      SliderPanel.jsx
      SliderPanel.css
    DataTable/
      DataTable.jsx
      DataTable.css
    Chart/
      Chart.jsx
      Chart.css
    SummaryCard/
      SummaryCard.jsx
      SummaryCard.css
    controls/
      DirectionToggle.jsx
      ResetButton.jsx
  App.jsx
  App.css
  main.jsx
```

---

## 3. Constants — `src/constants/defaults.js`

```javascript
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
export const FLOAT_PRECISION = 3   // decimal places for all stored values
export const DEBOUNCE_MS = 250
```

---

## 4. Type Definitions (JSDoc — no TypeScript)

Use these JSDoc types as comments in all utility files. Do not convert to TypeScript.

**Core design decision: state stores geometric parameters per bench, not coordinates.
Coordinates are always derived — never stored.**

```javascript
/**
 * @typedef {'ltr' | 'rtl'} Direction
 *
 * @typedef {{
 *   id: number,
 *   benchHeight: number,
 *   benchFaceAngle: number,
 *   bermWidth: number,
 *   overridden: boolean
 * }} Bench
 *
 * Note: bermWidth on the last bench has no effect on overall slope geometry
 * but is still stored so it persists if benches are appended later.
 *
 * @typedef {{
 *   benchHeight: number | null,
 *   benchFaceAngle: number | null,
 *   bermWidth: number | null,
 *   benchCount: number
 * }} GlobalParams
 *
 * null means "mixed" — benches are non-uniform for that parameter.
 *
 * @typedef {{
 *   direction: Direction,
 *   benches: Bench[],
 *   globalParams: GlobalParams
 * }} SlopeState
 *
 * @typedef {{
 *   toeX: number,
 *   toeY: number,
 *   crestX: number,
 *   crestY: number
 * }} BenchCoords
 *
 * Derived from Bench[] by benchesToCoords(). Never stored in state.
 * toeY = Toe RL, crestY = Crest RL.
 *
 * @typedef {{
 *   rowId: number,
 *   param: string,
 *   message: string,
 *   severity: 'error' | 'warning'
 * }} ValidationResult
 *
 * @typedef {{
 *   osa: number,
 *   totalHeight: number,
 *   totalDistance: number,
 *   benchCount: number,
 *   slantHeight: number | null,
 *   bermAdequacyRatio: number | null,
 *   slopeRatioV: number,
 *   slopeRatioH: number,
 *   highestRL: number,
 *   lowestRL: number,
 *   warnings: string[]
 * }} SummaryData
 */
```

---

## 5. Utility Functions

### 5.1 `src/utils/arcPath.js`

```javascript
/**
 * Generates an SVG arc path string in data-coordinate space for Plotly shapes.
 * @param {number} cx - Centre X in data units
 * @param {number} cy - Centre Y in data units
 * @param {number} r - Radius in data units
 * @param {number} startDeg - Start angle in degrees (0 = rightward horizontal)
 * @param {number} endDeg - End angle in degrees
 * @param {0 | 1} sweep - SVG sweep flag: 1 = counterclockwise (LTR), 0 = clockwise (RTL)
 * @returns {string} SVG path string
 */
export function arcPath(cx, cy, r, startDeg, endDeg, sweep) { ... }
```

Implementation: use `Math.cos` and `Math.sin` with radians. Set `largeArcFlag = (endDeg - startDeg) > 180 ? 1 : 0`.

### 5.2 `src/utils/geometry.js`

All functions take plain arguments. No function reads from React state directly.

```javascript
/**
 * Clamp BFA to valid range.
 * @param {number} bfa
 * @returns {number}
 */
export function clampBFA(bfa) { ... }
// min 25, max 89.

/**
 * Round a number to FLOAT_PRECISION decimal places.
 * @param {number} value
 * @returns {number}
 */
export function roundCoord(value) { ... }

/**
 * Compute horizontal face projection for a bench.
 * @param {number} bh
 * @param {number} bfa
 * @returns {number}
 */
export function faceProjection(bh, bfa) { ... }
// Formula: bh / Math.tan(bfa * Math.PI / 180)

/**
 * Compute slant height (actual face length) for a bench.
 * @param {number} bh
 * @param {number} bfa
 * @returns {number}
 */
export function slantHeight(bh, bfa) { ... }
// Formula: bh / Math.sin(bfa * Math.PI / 180)

/**
 * Build Bench[] from uniform global parameters.
 * Each bench stores geometric params only — no coordinates.
 * @param {GlobalParams} globalParams
 * @returns {Bench[]}
 */
export function buildBenchesFromParams(globalParams) { ... }
// For each bench i (0-indexed):
//   id: i
//   benchHeight: globalParams.benchHeight
//   benchFaceAngle: globalParams.benchFaceAngle
//   bermWidth: globalParams.bermWidth
//   overridden: false
// All values passed through roundCoord before storing.

/**
 * Derive XY coordinates from a Bench[] by accumulating from origin (0,0).
 * This is the ONLY place coordinates are computed. Not stored in state.
 * @param {Bench[]} benches
 * @returns {BenchCoords[]}
 */
export function benchesToCoords(benches) { ... }
// For each bench i:
//   fp = faceProjection(bench.benchHeight, bench.benchFaceAngle)
//   toeX  = cumulative X at start of this bench
//   toeY  = cumulative Y at start of this bench (= Toe RL)
//   crestX = toeX + fp
//   crestY = toeY + bench.benchHeight (= Crest RL)
//   next toeX = crestX + bench.bermWidth
//   next toeY = crestY
// First bench: toeX = 0, toeY = 0
// All values passed through roundCoord.

/**
 * Derive OSA from bench array.
 * Internally calls benchesToCoords.
 * @param {Bench[]} benches
 * @returns {number} degrees
 */
export function deriveOSA(benches) { ... }
// coords = benchesToCoords(benches)
// last = coords[coords.length - 1]
// OSA = atan(last.crestY / last.crestX) * 180 / PI
// Returns 0 if benches is empty or last.crestX === 0

/**
 * Recompute non-overridden benches after a slider change.
 * Overridden benches keep their existing geometric params.
 * @param {Bench[]} benches
 * @param {GlobalParams} globalParams
 * @returns {Bench[]}
 */
export function recomputeNonOverridden(benches, globalParams) { ... }
// Build fresh bench array from globalParams.
// For each index: if original bench.overridden === true, keep original.
// Otherwise replace with freshly built bench at that index.

/**
 * Check if all benches have the same value for a given param.
 * Returns the uniform value if so, null if mixed.
 * @param {Bench[]} benches
 * @param {'benchHeight' | 'benchFaceAngle' | 'bermWidth'} param
 * @returns {number | null}
 */
export function deriveUniformValue(benches, param) { ... }
// Compare bench[0][param] to all others.
// If all equal (within 0.01 for angles) return the value, else null.

/**
 * Derive all three slider display values from bench array.
 * @param {Bench[]} benches
 * @returns {{ benchHeight: number|null, benchFaceAngle: number|null, bermWidth: number|null }}
 */
export function deriveSliderValues(benches) { ... }
// Call deriveUniformValue for each of the three params.

/**
 * Build full summary data.
 * @param {Bench[]} benches
 * @param {GlobalParams} globalParams
 * @returns {SummaryData}
 */
export function deriveSummary(benches, globalParams) { ... }
// coords = benchesToCoords(benches)
// last = coords[coords.length - 1]
// totalHeight = last.crestY
// totalDistance = last.crestX
// osa = deriveOSA(benches)
// slantHeight: deriveUniformValue(benches, 'benchHeight') is non-null
//   → slantHeight(uniformBH, uniformBFA), else null
// bermAdequacyRatio: deriveUniformValue(benches, 'bermWidth') is non-null
//   → uniformBW / uniformBH, else null
// slopeRatioV = 1, slopeRatioH = roundCoord(totalDistance / totalHeight)
// highestRL = last.crestY, lowestRL = 0
// warnings:
//   - "Overall slope exceeds face angle" if osa > any bench.benchFaceAngle
//   - "Bench N berm may be undersized" if bench.bermWidth / bench.benchHeight < BERM_ADEQUACY_MIN_RATIO
```

### 5.3 `src/utils/validation.js`

Validation now operates entirely on geometric parameters — no coordinate arithmetic.

```javascript
/**
 * Validate a single bench's geometric parameters.
 * @param {Bench} bench
 * @returns {ValidationResult[]}
 */
export function validateRow(bench) { ... }
// All severity 'error' unless noted:
// 1. bench.benchHeight <= 0          → "Bench height must be positive"
// 2. bench.benchFaceAngle < 25       → "Face angle must be at least 25°"
// 3. bench.benchFaceAngle > 89       → "Face angle must be less than 90°"
// 4. bench.bermWidth < 0             → "Berm width cannot be negative"

/**
 * Validate all benches. Returns flat array of all errors and warnings.
 * @param {Bench[]} benches
 * @returns {ValidationResult[]}
 */
export function validateAll(benches) { ... }
// Call validateRow for each bench. Concatenate results.
```

### 5.4 `src/utils/plotlyBuilder.js`

plotlyBuilder receives `Bench[]` and calls `benchesToCoords` internally. It never receives raw coordinates as input.

```javascript
/**
 * Mirror an X coordinate for RTL display.
 * @param {number} x
 * @param {number} totalX
 * @param {Direction} direction
 * @returns {number}
 */
export function mirrorX(x, totalX, direction) { ... }
// RTL: return totalX - x. LTR: return x.

/**
 * Build Plotly traces from bench state.
 * @param {Bench[]} benches
 * @param {Direction} direction
 * @returns {object[]}
 */
export function buildTraces(benches, direction) { ... }
// Internally call benchesToCoords(benches) to get XY points.
// Trace 1 — Slope Profile:
//   type: 'scatter', mode: 'lines+markers'
//   x/y: interleaved toe and crest points for each bench, apply mirrorX
//   line: { color: '#f97316', width: 2.5 }
//   marker.color: green (#22c55e) for TOE points, red (#ef4444) for CREST points
//   marker.size: 9, symbol: 'circle', line: { color: 'white', width: 1.5 }
//   name: 'Slope Profile'
//   hovertemplate: '%{text}<br>X: %{x:.2f}m  RL: %{y:.2f}m<extra></extra>'
//   text: 'TOE' or 'CREST' per point
// Trace 2 — Overall Slope:
//   type: 'scatter', mode: 'lines'
//   x: [0, last crestX mirrored], y: [0, last crestY]
//   line: { color: '#3b82f6', dash: 'dash', width: 1.8 }
//   name: 'Overall Slope', hoverinfo: 'skip'

/**
 * Build Plotly shapes (arcs + dimension lines).
 * @param {Bench[]} benches
 * @param {Direction} direction
 * @returns {object[]}
 */
export function buildShapes(benches, direction) { ... }
// Use first bench geometric params for arc radii.
// BH = benches[0].benchHeight
// BFA = benches[0].benchFaceAngle
// BW = benches[0].bermWidth
// coords = benchesToCoords(benches)
// totalX = coords[coords.length-1].crestX
//
// Shape 1 — Face angle arc:
//   arcPath(0, 0, BH*0.28, 0, BFA, direction==='ltr' ? 1 : 0)
//   line: { color: '#f97316', width: 2 }, fillcolor: 'rgba(249,115,22,0.08)', fill: 'toself'
//
// Shape 2 — OSA arc:
//   arcPath(0, 0, BH*0.52, 0, OSA, direction==='ltr' ? 1 : 0)
//   line: { color: '#3b82f6', width: 1.8, dash: 'dot' }, fillcolor: 'rgba(59,130,246,0.06)', fill: 'toself'
//
// Shape 3 — Reference horizontal line:
//   x0:0, y0:0, x1:BH*0.6, y1:0, line: { color: '#aaa', width:1, dash:'dot' }
//
// Shapes 4,5,6 — H dimension (vertical, left of first face):
//   dimX = mirrorX(-(faceProjection(BH,BFA)*0.45), totalX, direction)
//   Main bar, top tick, bottom tick. tick width = faceProjection*0.08
//   All: line: { color: '#555', width: 1.2 }
//
// Shapes 7,8,9 — W dimension (horizontal, only if benches.length > 1):
//   dimY = BH + BH*0.12
//   bx1 = mirrorX(coords[0].crestX, totalX, direction)
//   bx2 = mirrorX(coords[1].toeX,  totalX, direction)
//   Main bar, left tick, right tick. tick height = BH*0.05

/**
 * Build Plotly annotations.
 * @param {Bench[]} benches
 * @param {Direction} direction
 * @returns {object[]}
 */
export function buildAnnotations(benches, direction) { ... }
// All: showarrow: false, bgcolor: 'rgba(255,255,255,0.85)', borderpad: 3
// 1. Face angle label — inside face arc, orange
// 2. OSA label — inside OSA arc, blue
// 3. H label — beside vertical dim line, textangle: -90
// 4. W label — above horizontal dim (only if benches.length > 1)
// 5. RL 0.0 — below first TOE, color '#ef4444'
// 6. RL X.X — above final CREST, color '#f97316'
```

---

## 6. State — Actions, Reducer, Context

### 6.1 `src/context/actions.js`

```javascript
export const ACTIONS = {
  UPDATE_SLIDER:     'UPDATE_SLIDER',     // one slider changed
  UPDATE_TABLE_CELL: 'UPDATE_TABLE_CELL', // one geometric param edited in table
  SET_BENCH_COUNT:   'SET_BENCH_COUNT',   // bench count slider changed
  SET_DIRECTION:     'SET_DIRECTION',     // LTR / RTL toggle
  RESET:             'RESET',             // hard reset button
}
```

### 6.2 `src/context/slopeReducer.js`

**`UPDATE_SLIDER`**
- Payload: `{ param: 'benchHeight' | 'benchFaceAngle' | 'bermWidth', value: number }`
- Clamp: if param is benchFaceAngle use clampBFA, else clamp to SLIDER_LIMITS
- Update `globalParams[param]`
- Call `recomputeNonOverridden(state.benches, newGlobalParams)`
- Call `deriveSliderValues(newBenches)` and merge into globalParams
- Return new state

**`UPDATE_TABLE_CELL`**
- Payload: `{ benchId: number, param: 'benchHeight' | 'benchFaceAngle' | 'bermWidth', value: number }`
- Clamp value: benchFaceAngle → clampBFA, others → SLIDER_LIMITS
- Apply roundCoord
- Update `benches[benchId][param]`
- Mark `benches[benchId].overridden = true`
- Call `deriveSliderValues(newBenches)` and update globalParams
- Return new state

**`SET_BENCH_COUNT`**
- Payload: `{ value: number }`
- Increase: append new benches from globalParams
- Decrease: truncate from end, no restoration
- Update `globalParams.benchCount`
- Call `deriveSliderValues` to refresh slider display
- Return new state

**`SET_DIRECTION`**
- Payload: `{ value: 'ltr' | 'rtl' }`
- Update direction only. Bench geometric params are direction-agnostic.
- Mirroring is applied at render time in plotlyBuilder only.
- Return new state

**`RESET`**
- No payload
- Rebuild benches using `buildBenchesFromParams(state.globalParams)`
- All `overridden: false`
- Return new state, globalParams unchanged

### 6.3 `src/context/SlopeContext.jsx`

```javascript
// Create and export:
// 1. SlopeContext = React.createContext()
// 2. Initial state: benches from buildBenchesFromParams(DEFAULTS), direction: DEFAULTS.direction,
//    globalParams from DEFAULTS
// 3. SlopeProvider wraps children with { state, dispatch }
// 4. useSlopeContext() hook — throws if used outside provider
```

---

## 7. Components

### 7.1 `SliderPanel`

Four `SliderControl` sub-components + `DirectionToggle` + `ResetButton`.

Each `SliderControl`:
- Props: `label`, `param`, `value` (number | null), `min`, `max`, `step`
- `value` null → show `—` in readout, slider thumb at midpoint
- On change: dispatch `UPDATE_SLIDER` or `SET_BENCH_COUNT`
- Use Bootstrap `form-range` for slider, `form-label` for label
- Readout in a right-aligned `<span>`

Slider → action mapping:
- `benchHeight` → `UPDATE_SLIDER`
- `benchFaceAngle` → `UPDATE_SLIDER`
- `bermWidth` → `UPDATE_SLIDER`
- `benchCount` → `SET_BENCH_COUNT`

### 7.2 `DirectionToggle`

Bootstrap `btn-group` with "Left to Right" / "Right to Left". Active = `btn-primary`, inactive = `btn-outline-secondary`. Dispatch `SET_DIRECTION` on click.

### 7.3 `ResetButton`

Bootstrap `btn btn-outline-danger btn-sm`. Label: "Reset". Dispatch `RESET`. No confirmation.

### 7.4 `DataTable`

Uses AG Grid. **One row per bench** — not per point. Each row shows the geometric parameters of that bench directly. Field engineers read and edit in terms of bench dimensions, not cumulative coordinates.

#### Column Definitions

```javascript
const columnDefs = [
  { field: 'benchNo',       headerName: 'Bench',          width: 75,  editable: false },
  { field: 'toeRL',         headerName: 'Toe RL (m)',      flex: 1,    editable: false },
  { field: 'crestRL',       headerName: 'Crest RL (m)',    flex: 1,    editable: false },
  { field: 'benchHeight',   headerName: 'Height (m)',      flex: 1,    editable: true,
    cellEditor: 'agNumberCellEditor' },
  { field: 'benchFaceAngle',headerName: 'Face Angle (°)',  flex: 1,    editable: true,
    cellEditor: 'agNumberCellEditor' },
  { field: 'bermWidth',     headerName: 'Berm Width (m)',  flex: 1,    editable: true,
    cellEditor: 'agNumberCellEditor' },
  { field: 'slantHeight',   headerName: 'Slant Height (m)',flex: 1,    editable: false },
]
```

`toeRL`, `crestRL`, and `slantHeight` are read-only — they are derived and displayed for reference only.

#### Row Data Shape (one object per bench)

Build rowData by combining `state.benches` with `benchesToCoords(state.benches)`:

```javascript
benches.map((bench, i) => {
  const coords = benchesToCoords(benches)
  return {
    benchNo:        bench.id + 1,               // 1-indexed for display
    benchId:        bench.id,                   // 0-indexed for dispatch
    toeRL:          coords[i].toeY,             // read-only
    crestRL:        coords[i].crestY,           // read-only
    benchHeight:    bench.benchHeight,          // editable
    benchFaceAngle: bench.benchFaceAngle,       // editable
    bermWidth:      bench.bermWidth,            // editable
    slantHeight:    roundCoord(
                      slantHeight(bench.benchHeight, bench.benchFaceAngle)
                    ),                          // read-only derived
    overridden:     bench.overridden,
    hasError:       /* true if validateAll has errors for this benchId */,
    errorMessage:   /* joined error messages for this benchId */,
  }
})
```

#### AG Grid Configuration

```javascript
<AgGridReact
  rowData={rowData}
  columnDefs={columnDefs}
  domLayout="autoHeight"
  theme="legacy"
  onCellValueChanged={onCellValueChanged}
  getRowStyle={params => params.data.hasError
    ? { borderLeft: '3px solid #dc3545' }
    : params.data.overridden
    ? { borderLeft: '3px solid #f97316' }
    : null
  }
  tooltipShowDelay={0}
  enableCellTextSelection={true}
/>
```

Overridden rows get an orange left border. Error rows get a red left border. Errors take priority.

#### Cell Edit Handler

`onCellValueChanged` fires on cell commit (blur or Enter). Extract `data.benchId`, `colDef.field` (benchHeight / benchFaceAngle / bermWidth), and `newValue`. Apply `roundCoord`. Dispatch `UPDATE_TABLE_CELL`. No debounce needed — AG Grid commits on blur/Enter, not keystroke.

#### AG Grid CSS Import

```javascript
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'
```

Wrap `<AgGridReact>` in `<div className="ag-theme-alpine w-100">`.

### 7.5 `Chart`

```javascript
// Mount:  Plotly.newPlot(ref.current, traces, layout, config)
// Update: Plotly.react(ref.current, traces, layout, config)  ← always use react(), never newPlot again
// Rebuild traces, shapes, annotations from state via plotlyBuilder on every state change
```

Layout:
```javascript
{
  margin: { l: 48, r: 16, t: 16, b: 48 },
  xaxis: { title: 'Distance (m)', zeroline: false },
  yaxis: { title: 'RL (m)', zeroline: false, scaleanchor: 'x', scaleratio: 1 },
  plot_bgcolor: '#fafaf8',
  paper_bgcolor: 'transparent',
  legend: { x: 0.01, y: 0.99, bgcolor: 'rgba(255,255,255,0.85)', font: { size: 12 } },
  font: { size: 12 }
}
```

Config: `{ displayModeBar: false, responsive: true }`

Chart container: `width: 100%`, height from parent — never a fixed pixel height on the div.

### 7.6 `SummaryCard`

Reads `deriveSummary(benches, globalParams)` from context. Bootstrap `card`. Null values display as `—`. Warnings render as `alert alert-warning` below the metrics.

Metrics grid: `row row-cols-2 row-cols-md-3 row-cols-lg-4 g-2`. Each metric in a `col` with a card showing label and value.

---

## 8. Responsive Layout — `App.jsx`

Use Bootstrap grid only — no custom CSS grid in App.css.

### Breakpoint Behaviour

| Breakpoint | Layout |
|---|---|
| `xs` / `sm` (< 768px) | Single column: SliderPanel → Chart → SummaryCard → DataTable |
| `md` (768–991px) | SliderPanel `col-md-3`, Chart `col-md-9`. Summary + DataTable full width below |
| `lg`+ (≥ 992px) | SliderPanel `col-lg-2`, Chart `col-lg-10`. Summary + DataTable full width below |

### App Structure

```jsx
<SlopeProvider>
  <div className="container-fluid px-3 py-3">
    <div className="row g-3 mb-3">
      <div className="col-12 col-md-3 col-lg-2">
        <SliderPanel />
      </div>
      <div className="col-12 col-md-9 col-lg-10" style={{ minHeight: '420px' }}>
        <Chart />
      </div>
    </div>
    <div className="row mb-3">
      <div className="col-12"><SummaryCard /></div>
    </div>
    <div className="row">
      <div className="col-12"><DataTable /></div>
    </div>
  </div>
</SlopeProvider>
```

### Additional Responsive Rules

- SliderPanel on `xs`/`sm`: render sliders in `row row-cols-2 g-2` (two per row)
- Chart: `width: 100%`, Plotly `responsive: true` — no fixed pixel width ever
- DataTable: `domLayout="autoHeight"`, `w-100` on wrapper, horizontal scroll via `overflow-x: auto` wrapper on mobile
- SummaryCard: `row-cols-2 row-cols-md-3 row-cols-lg-4`
- Font sizes: Bootstrap utility classes only (`fs-6`, `small`, `fw-semibold`) — no `px` font sizes in CSS

---

## 9. Acceptance Criteria

### 9.1 `buildBenchesFromParams` — geometric params stored, not coords

Input: `{ benchHeight: 10, benchFaceAngle: 70, bermWidth: 5, benchCount: 4 }`

Expected bench array:
```javascript
[
  { id: 0, benchHeight: 10, benchFaceAngle: 70, bermWidth: 5, overridden: false },
  { id: 1, benchHeight: 10, benchFaceAngle: 70, bermWidth: 5, overridden: false },
  { id: 2, benchHeight: 10, benchFaceAngle: 70, bermWidth: 5, overridden: false },
  { id: 3, benchHeight: 10, benchFaceAngle: 70, bermWidth: 5, overridden: false },
]
```

No `toe`, `crest`, `x`, or `y` fields on any bench object.

### 9.2 `benchesToCoords` — derives correct XY from geometric params

Input: bench array from 9.1 above (4 benches, BH=10, BFA=70, BW=5)

Expected coords:
```javascript
[
  { toeX: 0,      toeY: 0,  crestX: 3.637,  crestY: 10 },
  { toeX: 8.637,  toeY: 10, crestX: 12.274, crestY: 20 },
  { toeX: 17.274, toeY: 20, crestX: 20.911, crestY: 30 },
  { toeX: 25.911, toeY: 30, crestX: 29.548, crestY: 40 },
]
```

For 8 benches: last crestX = 64.12, last crestY = 80 (matches original screenshot).

### 9.3 `deriveOSA`

Input: 8 benches, BH=10, BFA=70, BW=5

Expected: **51.29°**

### 9.4 `deriveSliderValues` — uniform state

Input: 4 benches all with BH=10, BFA=70, BW=5

Expected: `{ benchHeight: 10, benchFaceAngle: 70, bermWidth: 5 }` — no nulls

### 9.5 `deriveSliderValues` — mixed state

Input: 4 benches where bench id=2 has been edited to benchHeight=12 (others 10)

Expected: `{ benchHeight: null, benchFaceAngle: 70, bermWidth: 5 }`

### 9.6 Validation — geometric params

Input: bench with `{ benchHeight: 0, benchFaceAngle: 70, bermWidth: 5 }`

Expected: `validateRow` returns `[{ param: 'benchHeight', message: 'Bench height must be positive', severity: 'error' }]`

Input: bench with `{ benchHeight: 10, benchFaceAngle: 20, bermWidth: 5 }`

Expected: one error, `message: 'Face angle must be at least 25°'`

### 9.7 Arc Path

Input: `arcPath(0, 0, 2, 0, 90, 1)`

Expected: `"M 2,0 A 2,2 0 0,1 0,2"` (floating point may vary beyond 4 decimals)

### 9.8 Mirror

`mirrorX(10, 64.12, 'rtl')` → `54.12`

`mirrorX(10, 64.12, 'ltr')` → `10`

### 9.9 DataTable Row Data

Input: 2 benches, BH=10, BFA=70, BW=5

Expected rowData:
```javascript
[
  { benchNo: 1, benchId: 0, toeRL: 0,  crestRL: 10, benchHeight: 10,
    benchFaceAngle: 70, bermWidth: 5, slantHeight: 10.642 },
  { benchNo: 2, benchId: 1, toeRL: 10, crestRL: 20, benchHeight: 10,
    benchFaceAngle: 70, bermWidth: 5, slantHeight: 10.642 },
]
```

`slantHeight = BH / sin(BFA) = 10 / sin(70°) = 10.642`

### 9.10 Reducer — UPDATE_TABLE_CELL

1. State has 4 uniform benches (BH=10, BFA=70, BW=5)
2. Dispatch `UPDATE_TABLE_CELL { benchId: 1, param: 'benchHeight', value: 12 }`
3. `benches[1].benchHeight` → 12
4. `benches[1].overridden` → true
5. `globalParams.benchHeight` → null (mixed)
6. `globalParams.benchFaceAngle` → 70 (still uniform)

### 9.11 Reducer — RESET

1. 3 benches have `overridden: true`
2. Dispatch `RESET`
3. All benches rebuilt from globalParams
4. All `overridden: false`
5. `deriveSliderValues` → no nulls (uniform)

### 9.12 Responsive

- At 375px viewport: no horizontal body overflow, SliderPanel above Chart in single column
- At 768px viewport: SliderPanel and Chart side by side
- DataTable has horizontal scroll container at 375px — no clipping

---

## 10. Task Execution Order

| # | Task | Files |
|---|---|---|
| 1 | Scaffold Vite + React, install dependencies, Bootstrap import | Project root, main.jsx |
| 2 | `constants/defaults.js` | defaults.js |
| 3 | `arcPath.js` — verify 9.7 | arcPath.js |
| 4 | `geometry.js` — verify 9.1, 9.2, 9.3, 9.4, 9.5, 9.8 | geometry.js |
| 5 | `validation.js` — verify 9.6 | validation.js |
| 6 | `actions.js` | actions.js |
| 7 | `slopeReducer.js` — verify 9.10, 9.11 | slopeReducer.js |
| 8 | `SlopeContext.jsx` | SlopeContext.jsx |
| 9 | `plotlyBuilder.js` — uses benchesToCoords internally | plotlyBuilder.js |
| 10 | `DirectionToggle.jsx`, `ResetButton.jsx` | controls/ |
| 11 | `SliderPanel.jsx` — responsive two-column on mobile | SliderPanel/ |
| 12 | `DataTable.jsx` — AG Grid, one row per bench, verify 9.9 | DataTable/ |
| 13 | `Chart.jsx` — responsive Plotly | Chart/ |
| 14 | `SummaryCard.jsx` — responsive metric grid | SummaryCard/ |
| 15 | `App.jsx` — Bootstrap responsive layout, verify 9.12 | App.jsx, App.css |

---

## 11. Out of Scope for v1

Do not implement. Do not create placeholder files.

- Export (CSV, DXF, PDF) — v2
- Undo / redo
- RMR / SMR rock mass classification
- Factor of Safety calculator
- Kinematic stereonet
- Rockfall catchment check
- Groundwater input
- Inter-ramp angle across bench groups
- Ramp geometry
- UTM start coordinates
- Multi-segment RL mode

---

*Document version: 4.0 — Agent-ready. Stack: React + Vite + Bootstrap 5 + Plotly.js-dist + AG Grid. May 2026.*
