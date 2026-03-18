import { useMemo } from 'react'
import { useStore } from '../store/useStore'
import { X, TrendingUp } from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts'

interface Props {
  exerciseName: string
  currentWeight: number
  unit: 'imperial' | 'metric'
  onClose: () => void
}

interface DataPoint {
  date: string
  weight: number
  dateMs: number
}

export default function ExerciseProgressChart({ exerciseName, currentWeight, unit, onClose }: Props) {
  const { workoutLog } = useStore()

  const data: DataPoint[] = useMemo(() => {
    const points: DataPoint[] = []
    for (const session of workoutLog) {
      const ex = session.exercises.find((e) => e.exerciseName === exerciseName)
      if (!ex) continue
      const doneSets = ex.sets.filter((s) => s.status === 'done')
      if (doneSets.length === 0) continue
      const maxWeight = Math.max(...doneSets.map((s) => s.weight))
      const dateMs = new Date(session.finishedAt).getTime()
      points.push({
        date: new Date(session.finishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        weight: maxWeight,
        dateMs
      })
    }
    return points.sort((a, b) => a.dateMs - b.dateMs)
  }, [workoutLog, exerciseName])

  const maxWeight = data.length > 0 ? Math.max(...data.map((d) => d.weight)) : currentWeight
  const sessions = data.length
  const unitLabel = unit === 'imperial' ? 'lbs' : 'kg'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-lg shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
          <div>
            <h3 className="text-base font-bold text-white">{exerciseName}</h3>
            <p className="text-xs text-gray-500 mt-0.5">Weight progression over time</p>
          </div>
          <button onClick={onClose} className="btn-ghost btn-sm p-1 flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 px-5 pb-4">
          <div className="bg-gray-700/50 rounded-lg px-3 py-2">
            <p className="text-xs text-gray-500">Sessions</p>
            <p className="text-lg font-bold text-white">{sessions}</p>
          </div>
          <div className="bg-gray-700/50 rounded-lg px-3 py-2">
            <p className="text-xs text-gray-500">PR Weight</p>
            <p className="text-lg font-bold text-brand-400">{maxWeight} {unitLabel}</p>
          </div>
          <div className="bg-gray-700/50 rounded-lg px-3 py-2">
            <p className="text-xs text-gray-500">Planned</p>
            <p className="text-lg font-bold text-white">{currentWeight} {unitLabel}</p>
          </div>
        </div>

        {/* Chart */}
        <div className="px-5 pb-5">
          {data.length < 2 ? (
            <div className="flex flex-col items-center justify-center h-40 rounded-lg border border-dashed border-gray-700 gap-3">
              <TrendingUp className="w-8 h-8 text-gray-600" />
              <p className="text-sm text-gray-500 text-center">
                {data.length === 0
                  ? 'No sessions logged yet.'
                  : 'Log at least 2 sessions to see a progress chart.'}
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={{ stroke: '#374151' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  axisLine={{ stroke: '#374151' }}
                  tickLine={false}
                  width={40}
                  tickFormatter={(v) => `${v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#F9FAFB',
                    fontSize: 12
                  }}
                  formatter={(value) => [`${value} ${unitLabel}`, 'Weight']}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#22C55E"
                  strokeWidth={2}
                  dot={{ fill: '#22C55E', r: 4, strokeWidth: 0 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}
