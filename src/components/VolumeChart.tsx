import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts'
import type { CompletedSession } from '../types'

interface Props {
  sessions: CompletedSession[]
  unit: 'imperial' | 'metric'
}

interface BarDatum {
  label: string       // x-axis tick
  volume: number
  sessions: number
  dateMs: number      // used for sorting
  workoutName: string // for single-session bars
}

// Deterministic color from a string (workout name → hue)
function nameColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) & 0xffffffff
  const hue = Math.abs(hash) % 360
  return `hsl(${hue}, 65%, 55%)`
}

function sessionVolume(s: CompletedSession): number {
  return s.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((set) => set.status === 'done').reduce((a, b) => a + b.weight * b.reps, 0),
    0
  )
}

// Format large numbers compactly
function fmtVol(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000)     return `${(n / 1_000).toFixed(0)}k`
  return `${n}`
}

const TOOLTIP_STYLE = {
  backgroundColor: '#1f2937',
  border: '1px solid #374151',
  borderRadius: 8,
  color: '#f9fafb',
  fontSize: 12,
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{ payload: BarDatum }>
  unit: 'imperial' | 'metric'
}

function CustomTooltip({ active, payload, unit }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  const unitLabel = unit === 'imperial' ? 'lbs' : 'kg'
  return (
    <div style={TOOLTIP_STYLE} className="px-3 py-2 space-y-0.5">
      <p className="font-semibold text-white">{d.label}</p>
      <p className="text-brand-400">{d.volume.toLocaleString()} {unitLabel} vol</p>
      {d.sessions > 1
        ? <p className="text-gray-400">{d.sessions} sessions</p>
        : <p className="text-gray-400">{d.workoutName}</p>
      }
    </div>
  )
}

export default function VolumeChart({ sessions, unit }: Props) {
  const unitLabel = unit === 'imperial' ? 'lbs' : 'kg'

  const data = useMemo<BarDatum[]>(() => {
    if (sessions.length === 0) return []

    // If > 30 sessions: group by week, else one bar per session
    const bucket = sessions.length > 30 ? 'week' : 'session'

    if (bucket === 'session') {
      return [...sessions]
        .sort((a, b) => new Date(a.finishedAt).getTime() - new Date(b.finishedAt).getTime())
        .map((s) => {
          const d = new Date(s.finishedAt)
          return {
            label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            volume: sessionVolume(s),
            sessions: 1,
            dateMs: d.getTime(),
            workoutName: s.workoutName,
          }
        })
    }

    // Weekly buckets
    const weeks = new Map<string, BarDatum>()
    for (const s of sessions) {
      const d = new Date(s.finishedAt)
      // ISO week start = Monday
      const day = d.getDay()
      const diff = (day === 0 ? -6 : 1) - day
      const monday = new Date(d)
      monday.setDate(d.getDate() + diff)
      monday.setHours(0, 0, 0, 0)
      const key = monday.toISOString()
      const label = monday.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      const existing = weeks.get(key)
      if (existing) {
        existing.volume += sessionVolume(s)
        existing.sessions += 1
      } else {
        weeks.set(key, {
          label,
          volume: sessionVolume(s),
          sessions: 1,
          dateMs: monday.getTime(),
          workoutName: s.workoutName,
        })
      }
    }
    return [...weeks.values()].sort((a, b) => a.dateMs - b.dateMs)
  }, [sessions])

  const isWeekly = sessions.length > 30
  const maxVol = data.length > 0 ? Math.max(...data.map((d) => d.volume)) : 1

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 rounded-xl border border-dashed border-gray-700">
        <p className="text-gray-500 text-sm">No sessions in this range</p>
      </div>
    )
  }

  // Decide how many ticks to show on X axis
  const tickEvery = data.length > 52 ? 8 : data.length > 26 ? 4 : data.length > 12 ? 2 : 1
  const tickFormatter = (_: string, index: number) =>
    index % tickEvery === 0 ? data[index]?.label ?? '' : ''

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Volume Over Time</p>
        <p className="text-[11px] text-gray-600">{isWeekly ? 'weekly' : 'per session'}</p>
      </div>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap="20%">
          <CartesianGrid vertical={false} stroke="#374151" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tick={{ fill: '#6b7280', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={tickFormatter}
            interval={0}
          />
          <YAxis
            tick={{ fill: '#6b7280', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={36}
            tickFormatter={fmtVol}
          />
          <Tooltip content={<CustomTooltip unit={unit} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
          <Bar dataKey="volume" radius={[3, 3, 0, 0]} maxBarSize={24}>
            {data.map((d, i) => (
              <Cell
                key={i}
                fill={isWeekly
                  ? `hsl(142, 65%, ${35 + Math.round((d.volume / maxVol) * 25)}%)`
                  : nameColor(d.workoutName)
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      {!isWeekly && (
        <p className="text-[10px] text-gray-600 text-right mt-1">
          color = workout type &nbsp;·&nbsp; {unitLabel}
        </p>
      )}
    </div>
  )
}
