import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { ArrowLeft, Plus, CheckCircle2, XCircle } from 'lucide-react'
import RestTimer from '../components/RestTimer'
import PlateVisualizer from '../components/PlateVisualizer'
import PRToast from '../components/PRToast'
import type { ActiveSession, ActiveExercise, ActiveSet, Equipment, CompletedSession } from '../types'
import { nanoid } from '../lib/nanoid'
import { nearestAchievable, snapToSelectorized } from '../lib/plateCalc'
import { analyzeTier } from '../lib/progression'

// ── Types ─────────────────────────────────────────────────────────────────────

interface AppliedAdjustment {
  exerciseId: string
  suggestedWeight: number
  suggestedReps: number
}

/** Previous session's flat set data (warmup + working, by index) */
type PrevSet = { weight: number; reps: number; status: string }
type PrevSetsMap = Record<string, PrevSet[]>   // keyed by exerciseId

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function snapWeight(raw: number, eq: Equipment | undefined, unit: 'imperial' | 'metric'): number {
  if (!eq) return Math.round(raw)
  if (eq.type === 'plates' && eq.availablePlates?.length) {
    const bar = eq.barWeight ?? (unit === 'imperial' ? 45 : 20)
    const activePlates = eq.availablePlates.filter((p) => p.count > 0)
    if (activePlates.length > 0) {
      const smallestPlate = Math.min(...activePlates.map((p) => p.weight))
      const step = smallestPlate * 2
      const offset = Math.floor((raw - bar) / step) * step
      const snappedStart = Math.max(bar, bar + offset)
      return nearestAchievable(snappedStart, bar, eq.availablePlates, unit)
    }
    return nearestAchievable(raw, bar, eq.availablePlates, unit)
  }
  if (eq.type === 'selectorized' && eq.weights?.length) {
    return snapToSelectorized(raw, eq.weights)
  }
  return Math.round(raw * 4) / 4
}

function initSession(
  planId: string,
  plan: { name: string; unit: 'imperial' | 'metric'; repRange: { min: number; max: number } },
  workout: { id: string; name: string; exercises: Array<{
    id: string; exerciseName: string; equipmentId: string;
    warmupSets: Array<{ percentage: number; reps: number; weight?: number }>;
    workingWeight: number; workingReps: number; sets: number
  }> },
  equipment: Equipment[]
): ActiveSession {
  const unitStr = plan.unit
  return {
    id: nanoid(),
    planId,
    workoutId: workout.id,
    planName: plan.name,
    workoutName: workout.name,
    unit: plan.unit,
    repRange: plan.repRange,
    startedAt: new Date().toISOString(),
    exercises: workout.exercises.map((ex) => {
      const eq = equipment.find((e) => e.id === ex.equipmentId)
      const workingWeight = snapWeight(ex.workingWeight, eq, unitStr)
      return {
        exerciseId: ex.id,
        exerciseName: ex.exerciseName,
        equipmentId: ex.equipmentId,
        equipmentName: eq?.name ?? '',
        warmupSets: ex.warmupSets,
        plannedWeight: workingWeight,
        plannedReps: ex.workingReps,
        sets: [
          ...ex.warmupSets.map((wu) => {
            const raw = workingWeight * wu.percentage / 100
            const w = snapWeight(raw, eq, unitStr)
            return {
              planned: { weight: w, reps: wu.reps },
              weight: w, reps: wu.reps,
              status: 'pending' as const,
              isWarmup: true
            }
          }),
          ...Array.from({ length: ex.sets }, () => ({
            planned: { weight: workingWeight, reps: ex.workingReps },
            weight: workingWeight, reps: ex.workingReps,
            status: 'pending' as const
          }))
        ]
      }
    })
  }
}

/**
 * Build per-exercise adjustment suggestions using the 3-tier system.
 * Also builds a map of previous sets (by exerciseId) for inline display.
 */
function buildStartData(
  workout: {
    exercises: Array<{
      id: string; exerciseName: string; equipmentId: string;
      warmupSets: Array<{ percentage: number; reps: number }>;
      workingWeight: number; workingReps: number
    }>
  },
  lastSession: CompletedSession,
  plan: { unit: 'imperial' | 'metric'; repRange: { min: number; max: number } },
  equipment: Equipment[]
): { adjustments: AppliedAdjustment[]; prevSetsMap: PrevSetsMap } {
  const prevSetsMap: PrevSetsMap = {}
  const adjustments: AppliedAdjustment[] = []

  for (const plannedEx of workout.exercises) {
    const prevEx = lastSession.exercises.find(
      (e) => e.exerciseId === plannedEx.id || e.exerciseName === plannedEx.exerciseName
    )
    if (!prevEx) continue

    // Store all previous sets for inline display (warmup + working by index)
    prevSetsMap[plannedEx.id] = prevEx.sets

    // Analyse only working sets (skip warmup slots)
    const warmupCount = plannedEx.warmupSets.length
    const workingSets = prevEx.sets.slice(warmupCount).filter((s) => s.status === 'done')

    const tierResult = analyzeTier(
      workingSets,
      plan.repRange,
      plannedEx.workingWeight,
      plannedEx.workingReps,
      plan.unit
    )
    if (!tierResult) continue

    const eq = equipment.find((e) => e.id === plannedEx.equipmentId)
    const rawNewWeight = plannedEx.workingWeight + tierResult.weightDelta
    const suggestedWeight = snapWeight(Math.max(0, rawNewWeight), eq, plan.unit)
    const suggestedReps = tierResult.newReps

    // Skip if nothing actually changes after snapping
    if (suggestedWeight === plannedEx.workingWeight && suggestedReps === plannedEx.workingReps) continue

    adjustments.push({ exerciseId: plannedEx.id, suggestedWeight, suggestedReps })
  }

  return { adjustments, prevSetsMap }
}

// ── ActiveWorkout ─────────────────────────────────────────────────────────────

export default function ActiveWorkout() {
  const navigate = useNavigate()
  const { planId, workoutId } = useParams()
  const {
    plans, equipment, profile,
    setActiveSession, activeSession,
    workoutLog, updatePlan, personalRecords
  } = useStore()

  const plan = plans.find((p) => p.id === planId)
  const workout = plan?.workouts.find((w) => w.id === workoutId)

  // ── Determine start state (run once) ───────────────────────────────────────
  const startState = useMemo(() => {
    const hasProgress = activeSession?.exercises.some((ex) =>
      ex.sets.some((s) => s.status !== 'pending')
    )
    if (
      activeSession &&
      activeSession.planId === planId &&
      activeSession.workoutId === workoutId &&
      hasProgress
    ) {
      return { type: 'resume' as const, session: activeSession, prevSetsMap: {} as PrevSetsMap, adjustments: [] as AppliedAdjustment[] }
    }

    if (!plan || !workout) return { type: 'notfound' as const, prevSetsMap: {} as PrevSetsMap, adjustments: [] as AppliedAdjustment[] }

    const lastSession = [...workoutLog]
      .filter((s) => s.workoutId === workoutId)
      .sort((a, b) =>
        new Date(b.finishedAt ?? b.startedAt).getTime() -
        new Date(a.finishedAt ?? a.startedAt).getTime()
      )[0]

    if (lastSession) {
      const { adjustments, prevSetsMap } = buildStartData(workout, lastSession, plan, equipment)

      // Apply adjustments to workout before init — no approval needed
      const adjustedWorkout = adjustments.length > 0 ? {
        ...workout,
        exercises: workout.exercises.map((ex) => {
          const adj = adjustments.find((a) => a.exerciseId === ex.id)
          return adj ? { ...ex, workingWeight: adj.suggestedWeight, workingReps: adj.suggestedReps } : ex
        })
      } : workout

      return {
        type: 'fresh' as const,
        session: initSession(planId!, plan, adjustedWorkout, equipment),
        prevSetsMap,
        adjustments
      }
    }

    return {
      type: 'fresh' as const,
      session: initSession(planId!, plan, workout, equipment),
      prevSetsMap: {} as PrevSetsMap,
      adjustments: [] as AppliedAdjustment[]
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── State ──────────────────────────────────────────────────────────────────
  const [prevSetsMap] = useState<PrevSetsMap>(() => startState.prevSetsMap)
  const [session, setSession] = useState<ActiveSession | null>(() =>
    startState.type === 'resume' || startState.type === 'fresh' ? startState.session : null
  )

  const [elapsed, setElapsed] = useState(0)
  const [restSeconds, setRestSeconds] = useState<number | null>(null)
  const [showFinishConfirm, setShowFinishConfirm] = useState(false)
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false)
  const [pendingPRs, setPendingPRs] = useState<{ exerciseName: string; weight: number }[]>([])

  const restDuration = profile?.restDuration ?? 90

  // Silently update the plan with applied adjustments (once on mount)
  useEffect(() => {
    if (!plan || !workout || startState.adjustments.length === 0) return
    updatePlan({
      ...plan,
      updatedAt: new Date().toISOString(),
      workouts: plan.workouts.map((w) => w.id !== workout.id ? w : {
        ...w,
        exercises: w.exercises.map((ex) => {
          const adj = startState.adjustments.find((a) => a.exerciseId === ex.id)
          return adj ? { ...ex, workingWeight: adj.suggestedWeight, workingReps: adj.suggestedReps } : ex
        })
      })
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!session) return
    setElapsed(Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000))
    const interval = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(interval)
  }, [session?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (session) setActiveSession(session)
  }, [session, setActiveSession])

  // ── Set actions ────────────────────────────────────────────────────────────
  const updateSet = useCallback(
    (exIdx: number, setIdx: number, updates: Partial<ActiveSet>) => {
      setSession((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          exercises: prev.exercises.map((ex, ei) =>
            ei !== exIdx ? ex
              : { ...ex, sets: ex.sets.map((s, si) => si !== setIdx ? s : { ...s, ...updates }) }
          )
        }
      })
    }, []
  )

  const addSet = useCallback((exIdx: number) => {
    setSession((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        exercises: prev.exercises.map((ex, ei) => {
          if (ei !== exIdx) return ex
          const lastSet = ex.sets[ex.sets.length - 1]
          const newSet: ActiveSet = {
            planned: lastSet?.planned ?? { weight: ex.plannedWeight, reps: ex.plannedReps },
            weight: lastSet?.weight ?? ex.plannedWeight,
            reps: lastSet?.reps ?? ex.plannedReps,
            status: 'pending'
          }
          return { ...ex, sets: [...ex.sets, newSet] }
        })
      }
    })
  }, [])

  const handleSetDone = useCallback(
    (exIdx: number, setIdx: number) => {
      setSession((prev) => {
        if (!prev) return prev
        const updated = {
          ...prev,
          exercises: prev.exercises.map((ex, ei) => {
            if (ei !== exIdx) return ex
            return {
              ...ex,
              sets: ex.sets.map((s, si) => {
                if (si === setIdx) return { ...s, status: 'done' as const }
                if (si < setIdx && s.isWarmup && s.status === 'pending') return { ...s, status: 'skipped' as const }
                return s
              }),
            }
          }),
        }
        // PR detection — check the just-completed set against stored PRs
        const ex = updated.exercises[exIdx]
        const completedSet = ex?.sets[setIdx]
        if (completedSet && !ex.sets[setIdx].isWarmup) {
          const existingPR = personalRecords.find((pr) => pr.exerciseName === ex.exerciseName)
          if (!existingPR || completedSet.weight > existingPR.maxWeight) {
            setPendingPRs((p) => {
              const already = p.find((pr) => pr.exerciseName === ex.exerciseName)
              if (already) return p.map((pr) => pr.exerciseName === ex.exerciseName ? { ...pr, weight: completedSet.weight } : pr)
              return [...p, { exerciseName: ex.exerciseName, weight: completedSet.weight }]
            })
          }
        }
        return updated
      })
      setRestSeconds(restDuration)
    }, [restDuration, personalRecords]
  )

  if (!plan || !workout || !session) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-400">Workout not found.</p>
      </div>
    )
  }

  const unit = plan.unit === 'imperial' ? 'lbs' : 'kg'
  const totalSets = session.exercises.reduce((sum, ex) => sum + ex.sets.length, 0)
  const doneSets  = session.exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.status === 'done').length, 0)
  const pendingSets = session.exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.status === 'pending').length, 0)

  const handleFinish = () => {
    setRestSeconds(null)
    if (pendingSets > 0) setShowFinishConfirm(true)
    else navigate(`/plans/${planId}/workouts/${workoutId}/summary`)
  }

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {pendingPRs.length > 0 && (
        <PRToast prs={pendingPRs} onDismiss={() => setPendingPRs([])} />
      )}
      <header className="flex items-center gap-3 px-4 py-3 border-b border-gray-800">
        <button
          onClick={() => { setRestSeconds(null); doneSets > 0 ? setShowLeaveConfirm(true) : navigate(`/plans/${planId}/workouts/${workoutId}`) }}
          className="p-2 rounded-xl text-gray-400 hover:bg-gray-800 hover:text-white transition-colors flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-500 truncate">{plan.name}</p>
          <h1 className="text-base font-bold text-white leading-tight truncate">{workout.name}</h1>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="text-right">
            <p className="text-sm font-mono font-bold text-brand-400">{formatTime(elapsed)}</p>
            <p className="text-[10px] text-gray-500">{doneSets}/{totalSets} sets</p>
          </div>
          <button onClick={handleFinish} className="btn-primary px-4 py-2.5 text-sm">Finish</button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 pb-24">
        <div className="max-w-2xl mx-auto space-y-4">
          {session.exercises.map((ex, exIdx) => (
            <ExerciseSection
              key={ex.exerciseId}
              exercise={ex}
              exerciseIdx={exIdx}
              unit={unit}
              equipment={equipment}
              prevSets={prevSetsMap[ex.exerciseId] ?? []}
              onSetDone={(setIdx) => handleSetDone(exIdx, setIdx)}
              onSetSkip={(setIdx) => updateSet(exIdx, setIdx, { status: 'skipped' })}
              onSetReopen={(setIdx) => updateSet(exIdx, setIdx, { status: 'pending' })}
              onWeightChange={(setIdx, w) => updateSet(exIdx, setIdx, { weight: w })}
              onRepsChange={(setIdx, r) => updateSet(exIdx, setIdx, { reps: r })}
              onAddSet={() => addSet(exIdx)}
            />
          ))}
        </div>
      </div>

      {restSeconds !== null && (
        <RestTimer seconds={restSeconds} onTick={(s) => setRestSeconds(s)} onDismiss={() => setRestSeconds(null)} />
      )}

      {showLeaveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 max-w-sm w-full space-y-4">
            <h3 className="text-lg font-bold text-white">Leave Workout?</h3>
            <p className="text-sm text-gray-400">Your progress is saved and you can resume later.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowLeaveConfirm(false)} className="btn-ghost flex-1">Keep Going</button>
              <button onClick={() => navigate(`/plans/${planId}/workouts/${workoutId}`)} className="btn-secondary flex-1">Leave</button>
            </div>
          </div>
        </div>
      )}

      {showFinishConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 max-w-sm w-full space-y-4">
            <h3 className="text-lg font-bold text-white">Finish Workout?</h3>
            <p className="text-sm text-gray-400">
              You have {pendingSets} set{pendingSets !== 1 ? 's' : ''} not yet logged. They'll be marked as skipped.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowFinishConfirm(false)} className="btn-ghost flex-1">Keep Going</button>
              <button
                onClick={() => {
                  setSession((prev) => {
                    if (!prev) return prev
                    return {
                      ...prev,
                      exercises: prev.exercises.map((ex) => ({
                        ...ex,
                        sets: ex.sets.map((s) => s.status === 'pending' ? { ...s, status: 'skipped' } : s)
                      }))
                    }
                  })
                  setShowFinishConfirm(false)
                  navigate(`/plans/${planId}/workouts/${workoutId}/summary`)
                }}
                className="btn-primary flex-1"
              >
                Finish Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Equipment-aware weight stepper ────────────────────────────────────────────

function stepWeight(current: number, dir: 1 | -1, eq: Equipment | undefined, unit: 'imperial' | 'metric'): number {
  if (eq?.type === 'selectorized' && eq.weights?.length) {
    const sorted = [...eq.weights].sort((a, b) => a - b)
    if (dir === 1) return sorted.find((w) => w > current) ?? current
    return [...sorted].reverse().find((w) => w < current) ?? current
  }
  if (eq?.type === 'plates' && eq.availablePlates?.length) {
    const smallest = Math.min(...eq.availablePlates.map((p) => p.weight))
    const step = smallest * 2
    return Math.max(0, Math.round((current + dir * step) * 100) / 100)
  }
  const defaultStep = unit === 'imperial' ? 2.5 : 1.25
  return Math.max(0, Math.round((current + dir * defaultStep) * 100) / 100)
}

// ── ExerciseSection ───────────────────────────────────────────────────────────

function ExerciseSection({
  exercise, exerciseIdx: _exerciseIdx, unit, equipment, prevSets,
  onSetDone, onSetSkip, onSetReopen, onWeightChange, onRepsChange, onAddSet
}: {
  exercise: ActiveExercise
  exerciseIdx: number
  unit: string
  equipment: Equipment[]
  prevSets: PrevSet[]
  onSetDone: (setIdx: number) => void
  onSetSkip: (setIdx: number) => void
  onSetReopen: (setIdx: number) => void
  onWeightChange: (setIdx: number, w: number) => void
  onRepsChange: (setIdx: number, r: number) => void
  onAddSet: () => void
}) {
  const eq = equipment.find((e) => e.id === exercise.equipmentId)
  const doneCount    = exercise.sets.filter((s) => s.status === 'done' && !s.isWarmup).length
  const workingCount = exercise.sets.filter((s) => !s.isWarmup).length
  const activeSet    = exercise.sets.find((s) => s.status === 'pending')

  return (
    <div className="card space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-white">{exercise.exerciseName}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{exercise.equipmentName}</p>
        </div>
        <span className="text-sm font-semibold text-gray-500 flex-shrink-0 pt-0.5">
          {doneCount}/{workingCount}
        </span>
      </div>

      {eq?.type === 'plates' && activeSet && (
        <PlateVisualizer
          compact
          totalWeight={activeSet.weight}
          equipment={eq}
          unit={unit === 'lbs' ? 'imperial' : 'metric'}
          label={activeSet.isWarmup ? 'Load · warmup' : 'Load'}
        />
      )}

      <div className="space-y-2">
        {exercise.sets.map((set, setIdx) => {
          const workingIdx = exercise.sets.slice(0, setIdx).filter((s) => !s.isWarmup).length
          return (
            <SetRow
              key={setIdx}
              setIdx={setIdx}
              workingIdx={workingIdx}
              set={set}
              unit={unit}
              eq={eq}
              prevSet={prevSets[setIdx]}
              onDone={() => onSetDone(setIdx)}
              onSkip={() => onSetSkip(setIdx)}
              onReopen={() => onSetReopen(setIdx)}
              onWeightChange={(w) => onWeightChange(setIdx, w)}
              onRepsChange={(r) => onRepsChange(setIdx, r)}
            />
          )
        })}
      </div>

      <button
        onClick={onAddSet}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-gray-700 text-sm text-gray-500 hover:border-gray-600 hover:text-gray-400 transition-colors"
      >
        <Plus className="w-4 h-4" />
        Add Set
      </button>
    </div>
  )
}

// ── SetRow ────────────────────────────────────────────────────────────────────

function SetRow({
  setIdx, workingIdx, set, unit, eq, prevSet,
  onDone, onSkip, onReopen, onWeightChange, onRepsChange
}: {
  setIdx: number
  workingIdx: number
  set: ActiveSet
  unit: string
  eq: Equipment | undefined
  prevSet: PrevSet | undefined
  onDone: () => void
  onSkip: () => void
  onReopen: () => void
  onWeightChange: (w: number) => void
  onRepsChange: (r: number) => void
}) {
  const statusBg = {
    pending: set.isWarmup ? 'bg-amber-950/30 border-amber-800/40' : 'bg-gray-800 border-gray-700',
    done:    'bg-green-900/30 border-green-700/50',
    skipped: 'bg-gray-800/50 border-gray-700/50 opacity-60',
    failed:  'bg-red-900/20 border-red-700/50'
  }

  const isLogged   = set.status !== 'pending'
  const warmupCount = setIdx - workingIdx
  const labelColor  = set.isWarmup ? 'text-amber-500' : 'text-gray-500'
  const label       = set.isWarmup ? `W${warmupCount + 1}` : String(workingIdx + 1)
  const unitAbbr    = unit === 'lbs' ? 'lb' : 'kg'

  // Only show prev hint on pending sets where we have data
  const showPrev = !isLogged && prevSet && prevSet.status === 'done'

  return (
    <div className={`rounded-2xl border px-3 py-2.5 transition-colors ${statusBg[set.status]}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className={`text-xs w-6 text-center font-bold flex-shrink-0 ${labelColor}`}>
          {label}
        </span>

        {/* Weight stepper */}
        <div className="flex items-center flex-1 rounded-lg bg-gray-900/60 overflow-hidden">
          <button
            onClick={() => onWeightChange(stepWeight(set.weight, -1, eq, unit === 'lbs' ? 'imperial' : 'metric'))}
            disabled={isLogged}
            className="px-2.5 py-1.5 text-gray-400 hover:text-white disabled:opacity-40 text-base leading-none"
          >−</button>
          <span className="flex-1 text-center text-sm font-bold text-white">{set.weight}</span>
          <button
            onClick={() => onWeightChange(stepWeight(set.weight, 1, eq, unit === 'lbs' ? 'imperial' : 'metric'))}
            disabled={isLogged}
            className="px-2.5 py-1.5 text-gray-400 hover:text-white disabled:opacity-40 text-base leading-none"
          >+</button>
        </div>
        <span className="text-[10px] text-gray-500 flex-shrink-0">{unitAbbr}</span>

        {/* Reps stepper */}
        <div className="flex items-center flex-1 rounded-lg bg-gray-900/60 overflow-hidden">
          <button
            onClick={() => onRepsChange(Math.max(1, set.reps - 1))}
            disabled={isLogged}
            className="px-2.5 py-1.5 text-gray-400 hover:text-white disabled:opacity-40 text-base leading-none"
          >−</button>
          <span className="flex-1 text-center text-sm font-bold text-white">{set.reps}</span>
          <button
            onClick={() => onRepsChange(set.reps + 1)}
            disabled={isLogged}
            className="px-2.5 py-1.5 text-gray-400 hover:text-white disabled:opacity-40 text-base leading-none"
          >+</button>
        </div>
        <span className="text-[10px] text-gray-500 flex-shrink-0">reps</span>
      </div>

      {/* Previous session hint — shown only on pending sets */}
      {showPrev && (
        <div className="flex items-center gap-1.5 mb-2 px-1">
          <span className="text-[10px] text-gray-600 uppercase tracking-wider font-semibold">prev</span>
          <span className="text-[11px] text-gray-500">
            {prevSet!.weight} {unitAbbr} × {prevSet!.reps} reps
          </span>
        </div>
      )}

      {isLogged ? (
        <button
          onClick={onReopen}
          className="w-full flex items-center justify-center gap-2 py-1.5 rounded-xl hover:bg-gray-700/50 transition-colors"
        >
          {set.status === 'done' ? (
            <><CheckCircle2 className="w-5 h-5 text-green-500" /><span className="text-xs text-green-400">Done — tap to undo</span></>
          ) : set.status === 'skipped' ? (
            <span className="text-xs text-gray-500">Skipped — tap to undo</span>
          ) : (
            <><XCircle className="w-5 h-5 text-red-400" /><span className="text-xs text-red-400">Failed — tap to undo</span></>
          )}
        </button>
      ) : (
        <div className="flex gap-2">
          <button onClick={onDone} className="flex-1 h-11 rounded-xl text-sm font-bold bg-green-600 hover:bg-green-500 active:bg-green-700 text-white transition-colors">
            Done
          </button>
          <button onClick={onSkip} className="h-11 px-4 rounded-xl text-sm text-gray-400 hover:bg-gray-700 transition-colors">
            Skip
          </button>
        </div>
      )}
    </div>
  )
}
