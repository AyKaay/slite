import { useMemo } from 'react'
import { AgGridReact } from 'ag-grid-react'
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community'
import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-alpine.css'
import { useSlopeContext } from '../../context/SlopeContext.jsx'
import { ACTIONS } from '../../context/actions.js'
import { validateAll } from '../../utils/validation.js'
import { benchesToCoords, slantHeight, roundCoord } from '../../utils/geometry.js'
import ExportButtons from '../controls/ExportButtons.jsx'
import './DataTable.css'

ModuleRegistry.registerModules([AllCommunityModule])

const EDITABLE_FIELDS = ['benchHeight', 'benchFaceAngle', 'bermWidth']

const readonlyCellStyle = { color: '#8a8a8a', backgroundColor: '#f7f7f4' }

const editableCol = (field, headerName) => ({
  field,
  headerName,
  flex: 1,
  editable: true,
  cellEditor: 'agNumberCellEditor',
  cellClass: 'editable-cell',
  headerTooltip: `Click to edit ${headerName}`,
})

const columnDefs = [
  { field: 'benchNo', headerName: 'Bench', width: 75, editable: false, cellStyle: readonlyCellStyle },
  { field: 'toeRL', headerName: 'Toe RL (m)', flex: 1, editable: false, cellStyle: readonlyCellStyle },
  { field: 'crestRL', headerName: 'Crest RL (m)', flex: 1, editable: false, cellStyle: readonlyCellStyle },
  editableCol('benchHeight', 'Height (m)'),
  editableCol('benchFaceAngle', 'Face Angle (°)'),
  editableCol('bermWidth', 'Berm Width (m)'),
  { field: 'slantHeight', headerName: 'Slant Height (m)', flex: 1, editable: false, cellStyle: readonlyCellStyle },
]

export default function DataTable() {
  const { state, dispatch } = useSlopeContext()
  const { benches } = state

  const rowData = useMemo(() => {
    const coords = benchesToCoords(benches)
    const validation = validateAll(benches)
    const errorsByBench = new Map()
    for (const v of validation) {
      if (!errorsByBench.has(v.rowId)) errorsByBench.set(v.rowId, [])
      errorsByBench.get(v.rowId).push(v.message)
    }

    return benches.map((bench, i) => {
      const messages = errorsByBench.get(bench.id) ?? []
      return {
        benchNo: bench.id + 1,
        benchId: bench.id,
        toeRL: coords[i].toeY,
        crestRL: coords[i].crestY,
        benchHeight: bench.benchHeight,
        benchFaceAngle: bench.benchFaceAngle,
        bermWidth: bench.bermWidth,
        slantHeight: roundCoord(slantHeight(bench.benchHeight, bench.benchFaceAngle)),
        overridden: bench.overridden,
        hasError: messages.length > 0,
        errorMessage: messages.join('; '),
      }
    })
  }, [benches])

  const onCellValueChanged = (event) => {
    const param = event.colDef.field
    if (!EDITABLE_FIELDS.includes(param)) return
    const value = roundCoord(Number(event.newValue))
    dispatch({
      type: ACTIONS.UPDATE_TABLE_CELL,
      payload: { benchId: event.data.benchId, param, value },
    })
  }

  return (
    <div className="card p-3">
      <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
        <h2 className="mb-0">Bench Schedule</h2>
        <ExportButtons />
      </div>
      <p className="small text-muted mb-2">
        Tip: click a highlighted <strong>Height</strong>, <strong>Face Angle</strong>, or{' '}
        <strong>Berm Width</strong> cell to edit. Press Enter to apply.
      </p>
      <div className="table-scroll">
        <div className="ag-theme-alpine w-100">
          <AgGridReact
            rowData={rowData}
            columnDefs={columnDefs}
            domLayout="autoHeight"
            theme="legacy"
            singleClickEdit={true}
            stopEditingWhenCellsLoseFocus={true}
            onCellValueChanged={onCellValueChanged}
            getRowStyle={(params) =>
              params.data.hasError
                ? { borderLeft: '3px solid #dc3545' }
                : params.data.overridden
                  ? { borderLeft: '3px solid #f97316' }
                  : null
            }
            tooltipShowDelay={0}
            enableCellTextSelection={true}
          />
        </div>
      </div>
    </div>
  )
}
