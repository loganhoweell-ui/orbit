import { useMemo } from 'react'
import type { CompletedSession } from '../types'

interface Props {
  sessions: CompletedSession[]
}

const CELL = 13    // px per square
const GAP = 2      // px between squares
const STRIDE = CELL + GAP
const WEEKS = 26   // how many weeks to show (6 months rolling)
const DAYS = 7

const DOW_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

// Brand green shades (0 = empty, 1 = light, 2 = medium, 3+ = bright)
const COLORS = [
  '#1f2937',  // 0 — dark bg
  '#14532d',  // 1 — brand-900
  '#166534',  // 2 — brand-800
  '#15803d',  // 3 — brand-700
  '#16a34a',  // 4 — brand-600
  '#22c55e',  // 5+ — brand-500
]

function colorForCount(n: number): string {
  if (n === 0) return COLORS[0]
  return COLORS[Math.min(n + 1, COLORS.length - 1)]
}

// Return ISO date string YYYY-MM-DD
function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export default function FrequencyHeatmap({ sessions }: Props) {
  const { grid, monthLabels } = useMemo(() => {
    // Build a map: dateKey → count
    const counts = new Map<string, number>()
    for (const s of sessions) {
      const key = toDateKey(new Date(s.finishedAt))
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }

    // Find the most recent Monday ≤ today, then go back WEEKS weeks
    const today = new Date()
    const todayDow = today.getDay() // 0=Sun
    const daysToMonday = todayDow === 0 ? 6 : todayDow - 1
    const latestMonday = new Date(today)
    latestMonday.setDate(today.getDate() - daysToMonday)
    latestMonday.setHours(0, 0, 0, 0)

    const startMonday = new Date(latestMonday)
    startMonday.setDate(latestMonday.getDate() - (WEEKS - 1) * 7)

    // Build WEEKS columns × 7 rows
    // grid[col][row] = { dateKey, count }
    const gridData: Array<Array<{ key: string; count: number; label: string }>> = []
    const seenMonths = new Map<number, string>() // col → month label

    for (let col = 0; col < WEEKS; col++) {
      const colData: Array<{ key: string; count: number; label: string }> = []
      for (let row = 0; row < DAYS; row++) {
        const d = new Date(startMonday)
        d.setDate(startMonday.getDate() + col * 7 + row)
        const key = toDateKey(d)
        const count = counts.get(key) ?? 0
        colData.push({
          key,
          count,
          label: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
        })
        // Track month starts for label
        if (d.getDate() <= 7 && !seenMonths.has(col)) {
          seenMonths.set(col, d.toLocaleDateString(undefined, { month: 'short' }))
        }
      }
      gridData.push(colData)
    }

    const monthLabelList: Array<{ col: number; label: string }> = []
    seenMonths.forEach((label, col) => monthLabelList.push({ col, label }))

    return { grid: gridData, monthLabels: monthLabelList }
  }, [sessions])

  const svgWidth = WEEKS * STRIDE + 20   // +20 for day-of-week labels
  const svgHeight = DAYS * STRIDE + 18   // +18 for month labels

  return (
    <div>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Workout Frequency</p>
      <div className="overflow-x-auto">
        <svg
          width={svgWidth}
          height={svgHeight}
          className="block"
          style={{ minWidth: svgWidth }}
        >
          {/* Month labels */}
          {monthLabels.map(({ col, label }) => (
            <text
              key={col}
              x={20 + col * STRIDE}
              y={10}
              fontSize={9}
              fill="#6b7280"
            >
              {label}
            </text>
          ))}

          {/* Day-of-week labels */}
          {DOW_LABELS.map((l, row) => (
            <text
              key={row}
              x={0}
              y={18 + row * STRIDE + CELL * 0.75}
              fontSize={9}
              fill="#4b5563"
            >
              {l}
            </text>
          ))}

          {/* Cells */}
          {grid.map((col, ci) =>
            col.map((cell, row) => (
              <rect
                key={cell.key}
                x={20 + ci * STRIDE}
                y={18 + row * STRIDE}
                width={CELL}
                height={CELL}
                rx={2}
                fill={colorForCount(cell.count)}
              >
                <title>{cell.label}{cell.count > 0 ? ` · ${cell.count} session${cell.count !== 1 ? 's' : ''}` : ''}</title>
              </rect>
            ))
          )}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-1.5 mt-2">
        <span className="text-[10px] text-gray-600">Less</span>
        {[0, 1, 2, 3, 4].map((n) => (
          <div
            key={n}
            style={{ width: 10, height: 10, backgroundColor: colorForCount(n), borderRadius: 2 }}
          />
        ))}
        <span className="text-[10px] text-gray-600">More</span>
      </div>
    </div>
  )
}
