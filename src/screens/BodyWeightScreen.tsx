import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { ArrowLeft, Trash2 } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { nanoid } from '../lib/nanoid'
import type { BodyWeightEntry } from '../types'

export default function BodyWeightScreen() {
  const navigate = useNavigate()
  const { profile, bodyWeightLog, addBodyWeightEntry, removeBodyWeightEntry, saveToStore } = useStore()

  const today = new Date().toISOString().split('T')[0]
  const [date, setDate] = useState(today)
  const [weight, setWeight] = useState('')
  const [error, setError] = useState('')

  const unit = profile?.unit === 'metric' ? 'kg' : 'lbs'

  const handleAdd = async () => {
    const w = parseFloat(weight)
    if (isNaN(w) || w <= 0 || w > 700) { setError('Enter a valid weight.'); return }
    if (date > today) { setError('Date cannot be in the future.'); return }
    const entry: BodyWeightEntry = { id: nanoid(), date, weight: w }
    addBodyWeightEntry(entry)
    await saveToStore()
    setWeight('')
    setError('')
  }

  const handleRemove = async (id: string) => {
    removeBodyWeightEntry(id)
    await saveToStore()
  }

  const chartData = useMemo(() => {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 90)
    return [...bodyWeightLog]
      .filter((e) => new Date(e.date) >= cutoff)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => ({
        date: new Date(e.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        weight: e.weight,
      }))
  }, [bodyWeightLog])

  const recent = [...bodyWeightLog]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10)

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <header className="flex items-center gap-4 px-5 py-4 border-b border-gray-800">
        <button onClick={() => navigate('/track')} className="p-1 text-gray-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-white flex-1">Body Weight</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5 pb-24 space-y-6">

        {/* Input */}
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4 space-y-3">
          <p className="text-sm font-semibold text-white">Log Weight</p>
          <div className="flex gap-3">
            <input
              type="date"
              className="input flex-1"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
            />
            <div className="relative flex-1">
              <input
                type="number"
                className="input pr-10"
                placeholder="0.0"
                value={weight}
                onChange={(e) => { setWeight(e.target.value); setError('') }}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">{unit}</span>
            </div>
          </div>
          {error && <p className="text-red-400 text-xs">{error}</p>}
          <button onClick={handleAdd} className="btn-primary w-full">Log</button>
        </div>

        {/* Chart */}
        {chartData.length > 1 && (
          <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4">
            <p className="text-sm font-semibold text-white mb-3">Last 90 Days</p>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ color: '#e5e7eb' }}
                  itemStyle={{ color: '#22c55e' }}
                />
                <Line type="monotone" dataKey="weight" stroke="#22c55e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Recent entries */}
        {recent.length > 0 && (
          <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
            <p className="text-sm font-semibold text-white px-4 pt-4 pb-2">Recent Entries</p>
            <div className="divide-y divide-gray-700/50">
              {recent.map((e) => (
                <div key={e.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm text-white font-medium">{e.weight} {unit}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(e.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <button onClick={() => handleRemove(e.id)} className="p-2 text-gray-600 hover:text-red-400 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {bodyWeightLog.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p className="text-3xl mb-3">⚖️</p>
            <p className="text-sm">No entries yet. Log your first weigh-in above.</p>
          </div>
        )}
      </div>
    </div>
  )
}
