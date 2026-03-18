import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { ArrowLeft, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import { nanoid } from '../lib/nanoid'
import type { NutritionEntry } from '../types'

const CALORIE_GOAL = 2000
const PROTEIN_GOAL = 150
const CARB_GOAL = 250
const FAT_GOAL = 65

function MacroBar({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const pct = Math.min(100, Math.round((value / goal) * 100))
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-400">{label}</span>
        <span className="text-gray-300">{value}g / {goal}g</span>
      </div>
      <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function NutritionScreen() {
  const navigate = useNavigate()
  const { nutritionLog, addNutritionEntry, removeNutritionEntry, saveToStore } = useStore()

  const today = new Date().toISOString().split('T')[0]
  const [activeDate, setActiveDate] = useState(today)

  const [mealName, setMealName] = useState('')
  const [calories, setCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fat, setFat] = useState('')
  const [error, setError] = useState('')

  const shiftDate = (days: number) => {
    const d = new Date(activeDate)
    d.setDate(d.getDate() + days)
    const newDate = d.toISOString().split('T')[0]
    if (newDate <= today) setActiveDate(newDate)
  }

  const dayEntries = useMemo(
    () => nutritionLog.filter((e) => e.date === activeDate),
    [nutritionLog, activeDate]
  )

  const totals = useMemo(() => dayEntries.reduce(
    (acc, e) => ({
      calories: acc.calories + e.calories,
      protein: acc.protein + e.protein,
      carbs: acc.carbs + e.carbs,
      fat: acc.fat + e.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  ), [dayEntries])

  const handleAdd = async () => {
    if (!mealName.trim()) { setError('Enter a meal name.'); return }
    const cal = parseFloat(calories) || 0
    const pro = parseFloat(protein) || 0
    const crb = parseFloat(carbs) || 0
    const ft = parseFloat(fat) || 0
    if (cal < 0 || pro < 0 || crb < 0 || ft < 0) { setError('Values cannot be negative.'); return }
    const entry: NutritionEntry = {
      id: nanoid(),
      date: activeDate,
      mealName: mealName.trim(),
      calories: cal,
      protein: pro,
      carbs: crb,
      fat: ft,
    }
    addNutritionEntry(entry)
    await saveToStore()
    setMealName(''); setCalories(''); setProtein(''); setCarbs(''); setFat(''); setError('')
  }

  const handleRemove = async (id: string) => {
    removeNutritionEntry(id)
    await saveToStore()
  }

  const displayDate = new Date(activeDate).toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric'
  })

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <header className="flex items-center gap-4 px-5 py-4 border-b border-gray-800">
        <button onClick={() => navigate('/track')} className="p-1 text-gray-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-white flex-1">Nutrition</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5 pb-24 space-y-5">

        {/* Date navigation */}
        <div className="flex items-center justify-between bg-gray-800 rounded-2xl border border-gray-700 px-4 py-3">
          <button onClick={() => shiftDate(-1)} className="p-1 text-gray-400 hover:text-white">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-semibold text-white">{displayDate}</span>
          <button onClick={() => shiftDate(1)} disabled={activeDate >= today} className="p-1 text-gray-400 hover:text-white disabled:opacity-30">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Daily summary */}
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-semibold text-white">Daily Summary</p>
            <span className="text-lg font-bold text-brand-400">{totals.calories} kcal</span>
          </div>
          <MacroBar label="Protein" value={totals.protein} goal={PROTEIN_GOAL} color="bg-blue-500" />
          <MacroBar label="Carbs" value={totals.carbs} goal={CARB_GOAL} color="bg-yellow-500" />
          <MacroBar label="Fat" value={totals.fat} goal={FAT_GOAL} color="bg-red-500" />
          <p className="text-xs text-gray-600">Goals: {CALORIE_GOAL} kcal · {PROTEIN_GOAL}g protein · {CARB_GOAL}g carbs · {FAT_GOAL}g fat</p>
        </div>

        {/* Add meal */}
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4 space-y-3">
          <p className="text-sm font-semibold text-white">Add Meal</p>
          <input
            className="input"
            placeholder="Meal name (e.g. Chicken & Rice)"
            value={mealName}
            onChange={(e) => { setMealName(e.target.value); setError('') }}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label text-xs">Calories (kcal)</label>
              <input className="input" type="number" min="0" placeholder="0" value={calories} onChange={(e) => setCalories(e.target.value)} />
            </div>
            <div>
              <label className="label text-xs">Protein (g)</label>
              <input className="input" type="number" min="0" placeholder="0" value={protein} onChange={(e) => setProtein(e.target.value)} />
            </div>
            <div>
              <label className="label text-xs">Carbs (g)</label>
              <input className="input" type="number" min="0" placeholder="0" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
            </div>
            <div>
              <label className="label text-xs">Fat (g)</label>
              <input className="input" type="number" min="0" placeholder="0" value={fat} onChange={(e) => setFat(e.target.value)} />
            </div>
          </div>
          {error && <p className="text-red-400 text-xs">{error}</p>}
          <button onClick={handleAdd} className="btn-primary w-full">Add Meal</button>
        </div>

        {/* Meal list */}
        {dayEntries.length > 0 && (
          <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
            <p className="text-sm font-semibold text-white px-4 pt-4 pb-2">Meals</p>
            <div className="divide-y divide-gray-700/50">
              {dayEntries.map((e) => (
                <div key={e.id} className="flex items-center justify-between px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{e.mealName}</p>
                    <p className="text-xs text-gray-500">
                      {e.calories} kcal · {e.protein}g P · {e.carbs}g C · {e.fat}g F
                    </p>
                  </div>
                  <button onClick={() => handleRemove(e.id)} className="p-2 text-gray-600 hover:text-red-400 transition-colors ml-2">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {dayEntries.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p className="text-3xl mb-3">🥗</p>
            <p className="text-sm">No meals logged for this day.</p>
          </div>
        )}
      </div>
    </div>
  )
}
