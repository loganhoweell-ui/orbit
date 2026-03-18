import { useState, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { Plus, Dumbbell, QrCode, Pencil, Trash2, Copy, Play, ScanLine, ChevronDown, ChevronRight, X, Flame, Trophy } from 'lucide-react'
import QRExport from '../components/QRExport'
import QRImport from '../components/QRImport'
import EquipmentManager from '../components/EquipmentManager'
import UndoToast from '../components/UndoToast'
import type { WorkoutPlan, CompletedSession } from '../types'
import { nanoid } from '../lib/nanoid'
import { PLAN_TEMPLATES, type PlanTemplate } from '../data/templates'
import { ALL_BADGES } from '../data/badges'

// ── Volume helper ─────────────────────────────────────────────────────────────

function calcSessionVolume(session: { exercises: { sets: { weight: number; reps: number; status: string }[] }[] }): number {
  return session.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.status === 'done').reduce((a, b) => a + b.weight * b.reps, 0),
    0
  )
}

function fmtVol(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return `${Math.round(n)}`
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { profile, plans, addPlan, removePlan, saveToStore, workoutLog, currentStreak, earnedBadges } = useStore()
  const [qrPlan, setQrPlan] = useState<WorkoutPlan | null>(null)
  const [showEquipment, setShowEquipment] = useState(false)
  const [showQRImport, setShowQRImport] = useState(false)
  const [showNewPlanModal, setShowNewPlanModal] = useState(false)

  const [undoToast, setUndoToast] = useState<{ plan: WorkoutPlan; message: string } | null>(null)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleDuplicate = async (plan: WorkoutPlan) => {
    const now = new Date().toISOString()
    const suffix = ' Copy'
    const copyName = (plan.name + suffix).length <= 20
      ? plan.name + suffix
      : plan.name.slice(0, 20 - suffix.length) + suffix
    const copy: WorkoutPlan = {
      ...plan,
      id: nanoid(),
      name: copyName,
      createdAt: now,
      updatedAt: now,
      workouts: plan.workouts.map((w) => ({
        ...w,
        id: nanoid(),
        exercises: w.exercises.map((ex) => ({ ...ex, id: nanoid() }))
      }))
    }
    addPlan(copy)
    await saveToStore()
    navigate(`/plans/${copy.id}/edit`)
  }

  const handleUseTemplate = async (tmpl: PlanTemplate) => {
    setShowNewPlanModal(false)
    await handleDuplicate(tmpl)
  }

  const handleDelete = useCallback(async (plan: WorkoutPlan) => {
    removePlan(plan.id)
    setUndoToast({ plan, message: `"${plan.name}" deleted` })
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    undoTimerRef.current = setTimeout(async () => {
      setUndoToast(null)
      await saveToStore()
    }, 5000)
  }, [removePlan, saveToStore])

  const handleUndoDelete = useCallback(async () => {
    if (!undoToast) return
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    addPlan(undoToast.plan)
    setUndoToast(null)
    await saveToStore()
  }, [undoToast, addPlan, saveToStore])

  const handleDismissUndo = useCallback(async () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    setUndoToast(null)
    await saveToStore()
  }, [saveToStore])

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <header className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🌌</span>
            <h1 className="text-xl font-bold text-white">Orbit</h1>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 ml-7">Hey, {profile?.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowEquipment(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors text-sm font-medium"
          >
            <Dumbbell className="w-4 h-4" />
            Equipment
          </button>
          <button
            onClick={() => setShowNewPlanModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-brand-600 hover:bg-brand-500 active:bg-brand-700 text-white transition-colors text-sm font-bold shadow-lg"
          >
            <Plus className="w-4 h-4" />
            New Plan
          </button>
        </div>
      </header>

      {/* Stats Strip */}
      <DashboardStats
        workoutLog={workoutLog}
        currentStreak={currentStreak}
        earnedBadges={earnedBadges}
        plans={plans}
        onNavigate={navigate}
      />

      {/* Main */}
      <main className="flex-1 overflow-y-auto px-4 py-5 pb-20">
        {plans.length === 0 ? (
          <EmptyState onCreate={() => setShowNewPlanModal(true)} />
        ) : (
          <div className="space-y-4">
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                onEdit={() => navigate(`/plans/${plan.id}/edit`)}
                onQR={() => setQrPlan(plan)}
                onDuplicate={() => handleDuplicate(plan)}
                onDelete={() => handleDelete(plan)}
              />
            ))}
          </div>
        )}
      </main>

      {/* New Plan Modal */}
      {showNewPlanModal && (
        <NewPlanModal
          onScratch={() => { setShowNewPlanModal(false); navigate('/plans/new') }}
          onTemplate={handleUseTemplate}
          onImport={() => { setShowNewPlanModal(false); setShowQRImport(true) }}
          onClose={() => setShowNewPlanModal(false)}
        />
      )}

      {qrPlan && <QRExport plan={qrPlan} onClose={() => setQrPlan(null)} />}
      {showQRImport && <QRImport onClose={() => setShowQRImport(false)} />}
      {showEquipment && <EquipmentManager onClose={() => setShowEquipment(false)} />}

      {undoToast && (
        <UndoToast
          message={undoToast.message}
          onUndo={handleUndoDelete}
          onDismiss={handleDismissUndo}
        />
      )}
    </div>
  )
}

// ── New Plan Modal ────────────────────────────────────────────────────────────

function NewPlanModal({
  onScratch,
  onTemplate,
  onImport,
  onClose,
}: {
  onScratch: () => void
  onTemplate: (tmpl: PlanTemplate) => void
  onImport: () => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50" onClick={onClose}>
      <div
        className="bg-gray-900 rounded-t-3xl border-t border-gray-700 w-full shadow-2xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-800">
          <h2 className="text-base font-bold text-white">New or Import</h2>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="flex gap-3">
            <button
              onClick={onScratch}
              className="flex-1 btn-primary flex items-center justify-center gap-2 py-4 text-base"
            >
              <Plus className="w-5 h-5" />
              Start from Scratch
            </button>
            <button
              onClick={onImport}
              className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl border border-gray-600 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors text-sm font-semibold"
            >
              <ScanLine className="w-5 h-5" />
              Import via QR
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 border-t border-gray-800" />
            <span className="text-xs text-gray-500">or use a starter template</span>
            <div className="flex-1 border-t border-gray-800" />
          </div>

          <div className="space-y-3 pb-4">
            {PLAN_TEMPLATES.map((tmpl) => (
              <TemplateCard key={tmpl.id} template={tmpl} onUse={() => onTemplate(tmpl)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Plan Card ─────────────────────────────────────────────────────────────────

function PlanCard({
  plan,
  onEdit,
  onQR,
  onDuplicate,
  onDelete,
}: {
  plan: WorkoutPlan
  onEdit: () => void
  onQR: () => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  const navigate = useNavigate()
  const totalExercises = plan.workouts.reduce((sum, w) => sum + w.exercises.length, 0)

  return (
    <div className="rounded-2xl border border-gray-700 bg-gray-800 overflow-hidden">
      {/* Plan header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-700/60">
        <button onClick={onEdit} className="flex-1 text-left min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h3 className="text-base font-bold text-white truncate">{plan.name}</h3>
            <span className="badge-gray flex-shrink-0">{plan.unit === 'imperial' ? 'lbs' : 'kg'}</span>
          </div>
          <p className="text-xs text-gray-500">
            {plan.workouts.length} workout{plan.workouts.length !== 1 ? 's' : ''} · {totalExercises} exercises · {plan.repRange.min}–{plan.repRange.max} reps
          </p>
        </button>
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button onClick={onEdit} className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-700 transition-colors" title="Edit">
            <Pencil className="w-4 h-4" />
          </button>
          <button onClick={onDuplicate} className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-700 transition-colors" title="Duplicate">
            <Copy className="w-4 h-4" />
          </button>
          <button onClick={onQR} className="p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-700 transition-colors" title="QR code">
            <QrCode className="w-4 h-4" />
          </button>
          <button onClick={onDelete} className="p-2 rounded-lg text-red-500 hover:text-red-400 hover:bg-gray-700 transition-colors" title="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Workout rows */}
      {plan.workouts.length > 0 ? (
        <div className="divide-y divide-gray-700/40">
          {plan.workouts.map((w) => (
            <div key={w.id} className="flex items-center px-4 py-3.5">
              <button
                onClick={() => navigate(`/plans/${plan.id}/workouts/${w.id}`)}
                className="flex-1 text-left min-w-0"
              >
                <p className="text-sm font-semibold text-white">{w.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {w.exercises.length} exercise{w.exercises.length !== 1 ? 's' : ''}
                </p>
              </button>
              {w.exercises.length > 0 ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate(`/plans/${plan.id}/workouts/${w.id}/active`)
                  }}
                  className="w-12 h-12 rounded-full bg-brand-600 hover:bg-brand-500 active:bg-brand-700 flex items-center justify-center ml-3 flex-shrink-0 transition-colors shadow-md"
                  title={`Start ${w.name}`}
                >
                  <Play className="w-5 h-5 text-white ml-0.5" />
                </button>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate(`/plans/${plan.id}/workouts/${w.id}`)
                  }}
                  className="w-12 h-12 rounded-full bg-gray-700 hover:bg-gray-600 flex items-center justify-center ml-3 flex-shrink-0 transition-colors"
                  title="Add exercises"
                >
                  <Plus className="w-5 h-5 text-gray-400" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="px-4 py-4 text-center">
          <p className="text-xs text-gray-600">No workouts yet</p>
        </div>
      )}
    </div>
  )
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16">
      <div className="w-20 h-20 rounded-full bg-gray-800 flex items-center justify-center mb-5">
        <Dumbbell className="w-10 h-10 text-gray-600" />
      </div>
      <h3 className="text-xl font-bold text-white mb-2">No plans yet</h3>
      <p className="text-gray-500 text-sm mb-8 max-w-xs">
        Create your first workout plan from scratch or pick a starter template.
      </p>
      <button onClick={onCreate} className="btn-primary flex items-center gap-2 px-8">
        <Plus className="w-5 h-5" />
        Create My First Plan
      </button>
    </div>
  )
}

// ── Dashboard Stats ───────────────────────────────────────────────────────────

type NavigateFn = ReturnType<typeof useNavigate>

function DashboardStats({
  workoutLog,
  currentStreak,
  earnedBadges,
  plans,
  onNavigate,
}: {
  workoutLog: CompletedSession[]
  currentStreak: number
  earnedBadges: { id: string; earnedAt: string }[]
  plans: WorkoutPlan[]
  onNavigate: NavigateFn
}) {
  const stats = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86_400_000
    const weekSessions = workoutLog.filter((s) => new Date(s.finishedAt).getTime() >= weekAgo)
    const weeklyVol = weekSessions.reduce((sum, s) => sum + calcSessionVolume(s), 0)
    const last = workoutLog[0]
    const lastDaysAgo = last
      ? Math.floor((Date.now() - new Date(last.finishedAt).getTime()) / 86_400_000)
      : null
    return { weeklyVol, lastDaysAgo, last, totalWorkouts: workoutLog.length }
  }, [workoutLog])

  const nextBadge = useMemo(() => {
    const earnedIds = new Set(earnedBadges.map((b) => b.id))
    return ALL_BADGES.find((b) => !earnedIds.has(b.id)) ?? null
  }, [earnedBadges])

  const badgeProgress = useMemo(() => {
    if (!nextBadge) return 100
    const pct: Record<string, number> = {
      first_workout: Math.min(100, workoutLog.length * 100),
      streak_7: Math.min(100, Math.round((currentStreak / 7) * 100)),
      streak_30: Math.min(100, Math.round((currentStreak / 30) * 100)),
      workouts_100: Math.min(100, Math.round((workoutLog.length / 100) * 100)),
      pr_beast: 0,
    }
    return pct[nextBadge.id] ?? 0
  }, [nextBadge, workoutLog.length, currentStreak])

  if (workoutLog.length === 0) return null

  return (
    <div className="px-4 pt-3 pb-2 space-y-3 border-b border-gray-800/60">
      {/* Streak */}
      {currentStreak > 0 && (
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-orange-400" />
          <span className="text-sm font-semibold text-orange-300">{currentStreak} day streak</span>
        </div>
      )}

      {/* Stat tiles */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-gray-800 rounded-xl border border-gray-700/60 px-3 py-2">
          <p className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">Last</p>
          <p className="text-sm font-bold text-white mt-0.5">
            {stats.lastDaysAgo === 0 ? 'Today' : stats.lastDaysAgo === 1 ? 'Yesterday' : `${stats.lastDaysAgo}d ago`}
          </p>
        </div>
        <div className="bg-gray-800 rounded-xl border border-gray-700/60 px-3 py-2">
          <p className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">Week Vol</p>
          <p className="text-sm font-bold text-white mt-0.5">{fmtVol(stats.weeklyVol)}</p>
        </div>
        <div className="bg-gray-800 rounded-xl border border-gray-700/60 px-3 py-2">
          <p className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">Total</p>
          <p className="text-sm font-bold text-white mt-0.5">{stats.totalWorkouts}</p>
        </div>
      </div>

      {/* Quick-start */}
      {stats.last && (() => {
        const lastPlan = plans.find((p) => p.id === stats.last!.planId)
        const lastWorkout = lastPlan?.workouts.find((w) => w.id === stats.last!.workoutId)
        if (!lastPlan || !lastWorkout) return null
        return (
          <button
            onClick={() => onNavigate(`/plans/${lastPlan.id}/workouts/${lastWorkout.id}/active`)}
            className="w-full flex items-center gap-3 bg-brand-900/40 border border-brand-700/50 rounded-xl px-4 py-3 hover:bg-brand-900/60 transition-colors"
          >
            <Play className="w-4 h-4 text-brand-400 flex-shrink-0" />
            <div className="flex-1 text-left min-w-0">
              <p className="text-xs text-brand-400 font-medium">Quick-start</p>
              <p className="text-sm font-bold text-white truncate">{lastWorkout.name}</p>
            </div>
          </button>
        )
      })()}

      {/* Next badge progress */}
      {nextBadge && (
        <button
          onClick={() => onNavigate('/settings')}
          className="w-full flex items-center gap-3 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 hover:border-gray-600 transition-colors"
        >
          <Trophy className="w-4 h-4 text-yellow-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-400 mb-1">Next: <span className="text-white font-medium">{nextBadge.label}</span></p>
            <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
              <div className="h-full bg-yellow-500 rounded-full transition-all" style={{ width: `${badgeProgress}%` }} />
            </div>
          </div>
          <span className="text-xs text-gray-500 flex-shrink-0">{badgeProgress}%</span>
        </button>
      )}
    </div>
  )
}

// ── Tag colours ───────────────────────────────────────────────────────────────

const TAG_COLOURS: Record<string, string> = {
  'Bodyweight':    'bg-green-900/60 text-green-300 border border-green-700/50',
  'Barbell':       'bg-orange-900/60 text-orange-300 border border-orange-700/50',
  'Barbell + DBs': 'bg-orange-900/60 text-orange-300 border border-orange-700/50',
  'Dumbbells':     'bg-yellow-900/60 text-yellow-300 border border-yellow-700/50',
  'Full Gym':      'bg-blue-900/60 text-blue-300 border border-blue-700/50',
  'Machines':      'bg-purple-900/60 text-purple-300 border border-purple-700/50',
}

function TemplateCard({ template, onUse }: { template: PlanTemplate; onUse: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const totalExercises = template.workouts.reduce((sum, w) => sum + w.exercises.length, 0)
  const tagClass = TAG_COLOURS[template.tag] ?? 'bg-gray-700 text-gray-300 border border-gray-600'
  const unit = template.unit === 'imperial' ? 'lbs' : 'kg'

  return (
    <div className="rounded-xl border border-dashed border-gray-700 bg-gray-900/40 overflow-hidden">
      <div className="flex items-start gap-3 px-4 py-3.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <h3 className="text-sm font-semibold text-white truncate">{template.name}</h3>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${tagClass}`}>
              {template.tag}
            </span>
          </div>
          <p className="text-xs text-gray-500">{template.description}</p>
          <div className="flex items-center gap-3 text-xs text-gray-600 mt-1">
            <span>{template.workouts.length} workouts</span>
            <span>{totalExercises} exercises</span>
            <span>{template.repRange.min}–{template.repRange.max} reps</span>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={() => setExpanded((e) => !e)}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors"
            title="Preview"
          >
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
          <button
            onClick={onUse}
            className="btn-secondary btn-sm flex items-center gap-1 whitespace-nowrap px-3"
          >
            <Copy className="w-3.5 h-3.5" />
            Use
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-3 pt-1 border-t border-gray-700/50 space-y-3">
          {template.workouts.map((w) => (
            <div key={w.id}>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
                {w.name}
              </p>
              <div className="space-y-1">
                {w.exercises.map((ex, i) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between text-xs py-1 px-2 rounded-md odd:bg-gray-700/30"
                  >
                    <span className="flex items-center gap-2 text-gray-300 min-w-0">
                      <span className="text-gray-600 w-4 text-right flex-shrink-0">{i + 1}</span>
                      <span className="truncate">{ex.exerciseName}</span>
                    </span>
                    <span className="flex items-center gap-2 text-gray-500 flex-shrink-0 ml-3">
                      {ex.workingWeight > 0 && (
                        <span className="text-gray-400">{ex.workingWeight}{unit}</span>
                      )}
                      <span className="text-brand-400 font-medium">
                        {ex.sets}×{ex.workingReps}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
