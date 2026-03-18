import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { storage } from '../lib/storage'
import { exportBackup } from '../lib/backup'
import { ArrowLeft, AlertTriangle, Download, Upload, Lock } from 'lucide-react'
import { ALL_BADGES } from '../data/badges'

const APP_VERSION = '1.0.0'

export default function Settings() {
  const navigate = useNavigate()
  const { profile, equipment, plans, workoutLog, customExercises, bodyWeightLog, nutritionLog, earnedBadges, setProfile, saveToStore, loadFromStore } = useStore()

  const [name, setName] = useState(profile?.name ?? '')
  const [unit, setUnit] = useState<'imperial' | 'metric'>(profile?.unit ?? 'imperial')
  const [repMin, setRepMin] = useState(String(profile?.repRange.min ?? 8))
  const [repMax, setRepMax] = useState(String(profile?.repRange.max ?? 12))
  const [defaultSets, setDefaultSets] = useState(String(profile?.defaultSets ?? 3))
  const [restDuration, setRestDuration] = useState(String(profile?.restDuration ?? 90))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [backupMsg, setBackupMsg] = useState('')

  const showMsg = (msg: string) => {
    setBackupMsg(msg)
    setTimeout(() => setBackupMsg(''), 3000)
  }

  const handleExportBackup = async () => {
    try {
      await exportBackup({
        version: 2,
        exportedAt: new Date().toISOString(),
        profile,
        equipment,
        plans,
        workoutLog,
        customExercises,
        bodyWeightLog,
        nutritionLog,
      })
      showMsg('✓ Backup ready to share!')
    } catch {
      showMsg('Export failed. Please try again.')
    }
  }

  const handleImportBackup = async () => {
    try {
      const parsed = await new Promise<Record<string, unknown> | null>((resolve) => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '*/*'
        input.onchange = async () => {
          const file = input.files?.[0]
          if (!file) { resolve(null); return }
          const text = await file.text()
          try { resolve(JSON.parse(text) as Record<string, unknown>) } catch { resolve(null) }
        }
        input.click()
      })
      if (!parsed) return
      if (!parsed.version) { showMsg('Invalid backup file.'); return }
      if (parsed.profile) await storage.set('profile', parsed.profile)
      if (parsed.equipment) await storage.set('equipment', parsed.equipment)
      if (parsed.plans) await storage.set('plans', parsed.plans)
      if (parsed.workoutLog) await storage.set('workoutLog', parsed.workoutLog)
      if (parsed.customExercises) await storage.set('customExercises', parsed.customExercises)
      if (parsed.bodyWeightLog) await storage.set('bodyWeightLog', parsed.bodyWeightLog)
      if (parsed.nutritionLog) await storage.set('nutritionLog', parsed.nutritionLog)
      await loadFromStore()
      showMsg('✓ Backup restored!')
    } catch {
      showMsg('Import failed — file may be corrupted.')
    }
  }

  const unitChanged = unit !== profile?.unit

  const validate = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Name is required.'
    const min = parseInt(repMin)
    const max = parseInt(repMax)
    const sets = parseInt(defaultSets)
    if (isNaN(min) || min < 1 || min > 30) e.repMin = 'Enter a number between 1–30.'
    if (isNaN(max) || max < min) e.repMax = 'Max reps must be ≥ min reps.'
    if (isNaN(sets) || sets < 1 || sets > 10) e.sets = 'Enter 1–10 sets.'
    const rest = parseInt(restDuration)
    if (isNaN(rest) || rest < 10 || rest > 600) e.restDuration = 'Enter 10–600 seconds.'
    return e
  }

  const handleSave = async () => {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }

    setSaving(true)
    const updated = {
      name: name.trim(),
      unit,
      repRange: { min: parseInt(repMin), max: parseInt(repMax) },
      defaultSets: parseInt(defaultSets),
      restDuration: parseInt(restDuration) || 90
    }
    setProfile(updated)
    await saveToStore()

    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <header className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
        <button onClick={() => navigate('/dashboard')} className="btn-ghost btn-sm p-1">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-white flex-1">Profile & Settings</h1>
        <button onClick={handleSave} disabled={saving} className="btn-primary">
          {saved ? '✓ Saved' : saving ? 'Saving…' : 'Save Changes'}
        </button>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 pb-20">
        <div className="max-w-md mx-auto space-y-5">

          {/* Name */}
          <div>
            <label className="label">Your Name</label>
            <input
              className="input"
              placeholder="e.g. Karl"
              value={name}
              onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: '' })) }}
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
            {unitChanged && (
              <div className="flex items-start gap-2 mt-2 rounded-lg bg-yellow-900/30 border border-yellow-700/50 px-3 py-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                <p className="text-yellow-300 text-xs">
                  Changing units affects new plans only. Existing plan weights are stored as-is and won't be converted.
                </p>
              </div>
            )}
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
                  onChange={(e) => { setRepMin(e.target.value); setErrors((x) => ({ ...x, repMin: '' })) }}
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
                  onChange={(e) => { setRepMax(e.target.value); setErrors((x) => ({ ...x, repMax: '' })) }}
                  placeholder="Max"
                />
                {errors.repMax && <p className="text-red-400 text-xs mt-1">{errors.repMax}</p>}
              </div>
            </div>
            <p className="text-gray-500 text-xs mt-1">Used as default for new plans. Existing plans keep their own rep range.</p>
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
              onChange={(e) => { setDefaultSets(e.target.value); setErrors((x) => ({ ...x, sets: '' })) }}
            />
            {errors.sets && <p className="text-red-400 text-xs mt-1">{errors.sets}</p>}
          </div>

          {/* Rest duration */}
          <div>
            <label className="label">Rest Timer Duration <span className="text-gray-500 font-normal">(seconds)</span></label>
            <input
              className="input"
              type="number"
              min="10"
              max="600"
              value={restDuration}
              onChange={(e) => { setRestDuration(e.target.value); setErrors((x) => ({ ...x, restDuration: '' })) }}
            />
            {errors.restDuration && <p className="text-red-400 text-xs mt-1">{errors.restDuration}</p>}
            <p className="text-gray-500 text-xs mt-1">Auto-starts after each completed set. Default: 90 seconds.</p>
          </div>

          {/* Backup & Restore */}
          <div className="border-t border-gray-800 pt-5 space-y-3">
            <p className="text-sm font-semibold text-white">Backup & Restore</p>
            <p className="text-xs text-gray-500">
              Export a backup file and store it anywhere — OneDrive, Dropbox, or a USB drive will keep it safe.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleExportBackup}
                className="btn-secondary flex-1 flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> Export Backup
              </button>
              <button
                onClick={handleImportBackup}
                className="btn-ghost flex-1 flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" /> Import Backup
              </button>
            </div>
            {backupMsg && (
              <p className="text-xs text-center text-brand-400">{backupMsg}</p>
            )}
          </div>

          {/* Achievements */}
          <div className="border-t border-gray-800 pt-5 space-y-3">
            <p className="text-sm font-semibold text-white">Achievements</p>
            <div className="grid grid-cols-2 gap-2">
              {ALL_BADGES.map((badge) => {
                const earned = earnedBadges.find((b) => b.id === badge.id)
                return (
                  <div
                    key={badge.id}
                    className={`rounded-2xl border px-3 py-3 flex flex-col gap-1 ${
                      earned
                        ? 'bg-yellow-900/20 border-yellow-700/50'
                        : 'bg-gray-800 border-gray-700 opacity-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{badge.icon}</span>
                      {!earned && <Lock className="w-3 h-3 text-gray-600" />}
                    </div>
                    <p className="text-xs font-semibold text-white">{badge.label}</p>
                    <p className="text-[10px] text-gray-500">{badge.desc}</p>
                    {earned && (
                      <p className="text-[10px] text-yellow-500 mt-0.5">
                        {new Date(earned.earnedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* About */}
          <div className="border-t border-gray-800 pt-5">
            <p className="text-xs text-gray-600">Orbit v{APP_VERSION}</p>
          </div>

        </div>
      </div>
    </div>
  )
}
