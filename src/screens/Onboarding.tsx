import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'

export default function Onboarding() {
  const navigate = useNavigate()
  const { setProfile, saveToStore } = useStore()

  const [name, setName] = useState('')
  const [unit, setUnit] = useState<'imperial' | 'metric'>('imperial')
  const [repMin, setRepMin] = useState('8')
  const [repMax, setRepMax] = useState('12')
  const [defaultSets, setDefaultSets] = useState('1')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Please enter your name.'
    const min = parseInt(repMin)
    const max = parseInt(repMax)
    const sets = parseInt(defaultSets)
    if (isNaN(min) || min < 1 || min > 30) e.repMin = 'Enter a number between 1–30.'
    if (isNaN(max) || max < min) e.repMax = 'Max reps must be ≥ min reps.'
    if (isNaN(sets) || sets < 1 || sets > 10) e.sets = 'Enter 1–10 sets.'
    return e
  }

  const handleContinue = async () => {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }

    const profile = {
      name: name.trim(),
      unit,
      repRange: { min: parseInt(repMin), max: parseInt(repMax) },
      defaultSets: parseInt(defaultSets)
    }
    setProfile(profile)
    await saveToStore()
    navigate('/equipment-setup')
  }

  return (
    <div className="flex items-center justify-center h-full bg-gray-900 overflow-y-auto">
      <div className="w-full max-w-md px-6 py-10">
        <div className="text-center mb-8">
          <p className="text-xs text-brand-500 font-semibold uppercase tracking-wider mb-1">Step 1 of 2</p>
          <h1 className="text-2xl font-bold text-white">Let's set up your profile</h1>
          <p className="text-gray-400 text-sm mt-1">This takes about 30 seconds.</p>
        </div>

        <div className="space-y-5">
          {/* Name */}
          <div>
            <label className="label">Your Name</label>
            <input
              className="input"
              placeholder="e.g. Karl"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
          </div>

          {/* Unit system */}
          <div>
            <label className="label">Weight Unit</label>
            <div className="grid grid-cols-2 gap-2">
              {(['imperial', 'metric'] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => setUnit(u)}
                  className={`py-3 rounded-lg border text-sm font-medium transition-colors ${
                    unit === u
                      ? 'border-brand-500 bg-brand-900 text-brand-300'
                      : 'border-gray-700 bg-gray-800 text-gray-400 hover:border-gray-600'
                  }`}
                >
                  {u === 'imperial' ? '🇺🇸 Imperial (lbs)' : '🌍 Metric (kg)'}
                </button>
              ))}
            </div>
          </div>

          {/* Rep range */}
          <div>
            <label className="label">Default Rep Range</label>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <input
                  className="input text-center"
                  type="number"
                  min="1"
                  max="30"
                  value={repMin}
                  onChange={(e) => setRepMin(e.target.value)}
                  placeholder="Min"
                />
                {errors.repMin && <p className="text-red-400 text-xs mt-1">{errors.repMin}</p>}
              </div>
              <span className="text-gray-500 font-medium">to</span>
              <div className="flex-1">
                <input
                  className="input text-center"
                  type="number"
                  min="1"
                  max="50"
                  value={repMax}
                  onChange={(e) => setRepMax(e.target.value)}
                  placeholder="Max"
                />
                {errors.repMax && <p className="text-red-400 text-xs mt-1">{errors.repMax}</p>}
              </div>
            </div>
            <p className="text-gray-500 text-xs mt-1">
              e.g. 8–12 for hypertrophy, 3–5 for strength
            </p>
          </div>

          {/* Default sets */}
          <div>
            <label className="label">Default Sets per Exercise</label>
            <input
              className="input"
              type="number"
              min="1"
              max="10"
              value={defaultSets}
              onChange={(e) => setDefaultSets(e.target.value)}
            />
            {errors.sets && <p className="text-red-400 text-xs mt-1">{errors.sets}</p>}
            <p className="text-gray-500 text-xs mt-1">You can override this per exercise.</p>
          </div>

          <button onClick={handleContinue} className="btn-primary btn-lg w-full mt-2">
            Next: Set Up Equipment →
          </button>
        </div>
      </div>
    </div>
  )
}
