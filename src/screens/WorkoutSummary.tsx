import { useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { CheckCircle2 } from 'lucide-react'
import type { CompletedSession, EarnedBadge } from '../types'
import { nanoid } from '../lib/nanoid'
import { ALL_BADGES } from '../data/badges'

export default function WorkoutSummary() {
  const navigate = useNavigate()
  const { planId } = useParams()
  const {
    activeSession,
    plans,
    setActiveSession,
    saveSessionWithSideEffects,
  } = useStore()

  const plan = plans.find((p) => p.id === planId)
  const session = activeSession

  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [newBadges, setNewBadges] = useState<EarnedBadge[]>([])

  const stats = useMemo(() => {
    if (!session) return { done: 0, skipped: 0, failed: 0, volume: 0, durationSeconds: 0 }
    const durationSeconds = Math.floor(
      (Date.now() - new Date(session.startedAt).getTime()) / 1000
    )
    let done = 0, skipped = 0, failed = 0, volume = 0
    for (const ex of session.exercises) {
      for (const s of ex.sets) {
        if (s.isWarmup) continue
        if (s.status === 'done') { done++; volume += s.weight * s.reps }
        else if (s.status === 'skipped') skipped++
        else if (s.status === 'failed') failed++
      }
    }
    return { done, skipped, failed, volume: Math.round(volume), durationSeconds }
  }, [session])

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    if (m === 0) return `${sec}s`
    return `${m}m ${sec}s`
  }

  const handleSave = async () => {
    if (!session || !plan) return
    setSaving(true)

    const finishedAt = new Date().toISOString()

    const completed: CompletedSession = {
      id: nanoid(),
      planId: session.planId,
      workoutId: session.workoutId,
      planName: session.planName,
      workoutName: session.workoutName,
      unit: session.unit,
      startedAt: session.startedAt,
      finishedAt,
      durationSeconds: stats.durationSeconds,
      exercises: session.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        sets: ex.sets.map((s) => ({
          weight: s.weight,
          reps: s.reps,
          status: s.status as 'done' | 'skipped' | 'failed'
        }))
      })),
      notes
    }

    const { newBadges: earned } = await saveSessionWithSideEffects(completed)
    if (earned.length > 0) {
      setNewBadges(earned)
      // Show badges briefly then navigate
      setTimeout(() => {
        setActiveSession(null)
        navigate('/dashboard')
      }, 2500)
    } else {
      setActiveSession(null)
      setSaving(false)
      navigate('/dashboard')
    }
  }

  if (!session || !plan) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-gray-400 mb-4">No active session found.</p>
          <button onClick={() => navigate('/dashboard')} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const unit = plan.unit === 'imperial' ? 'lbs' : 'kg'

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <header className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
        <h1 className="text-lg font-bold text-white flex-1">Workout Complete</h1>
        <button onClick={handleSave} disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save & Done'}
        </button>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 pb-6">
        <div className="max-w-md mx-auto space-y-6">

          {/* Completion banner */}
          <div className="text-center py-2">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-900/40 border border-green-700/50 mb-3">
              <CheckCircle2 className="w-8 h-8 text-green-400" />
            </div>
            <h2 className="text-xl font-bold text-white">{session.workoutName}</h2>
            <p className="text-gray-500 text-sm mt-1">{session.planName}</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Sets Completed" value={String(stats.done)} color="green" />
            <StatCard label="Duration" value={formatDuration(stats.durationSeconds)} color="blue" />
            <StatCard label="Total Volume" value={`${stats.volume.toLocaleString()} ${unit}`} color="purple" />
            <StatCard
              label="Skipped / Failed"
              value={`${stats.skipped} / ${stats.failed}`}
              color={stats.skipped + stats.failed > 0 ? 'red' : 'gray'}
            />
          </div>

          {/* Badge unlocks */}
          {newBadges.length > 0 && (
            <div className="rounded-2xl bg-yellow-900/30 border border-yellow-700/50 px-4 py-4 space-y-2">
              <p className="text-sm font-bold text-yellow-300">Badge{newBadges.length > 1 ? 's' : ''} Unlocked!</p>
              {newBadges.map((b) => {
                const def = ALL_BADGES.find((d) => d.id === b.id)
                return def ? (
                  <div key={b.id} className="flex items-center gap-2">
                    <span className="text-lg">{def.icon}</span>
                    <div>
                      <p className="text-sm font-semibold text-white">{def.label}</p>
                      <p className="text-xs text-gray-400">{def.desc}</p>
                    </div>
                  </div>
                ) : null
              })}
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="label">Session Notes <span className="text-gray-600 font-normal">(optional)</span></label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="How did it feel? Any notes for next time…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

        </div>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  color
}: {
  label: string
  value: string
  color: 'green' | 'blue' | 'purple' | 'red' | 'gray'
}) {
  const colors = {
    green: 'text-green-400',
    blue: 'text-blue-400',
    purple: 'text-purple-400',
    red: 'text-red-400',
    gray: 'text-gray-400'
  }
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-lg font-bold ${colors[color]}`}>{value}</p>
    </div>
  )
}
