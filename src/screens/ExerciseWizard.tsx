import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { ArrowLeft, Check } from 'lucide-react'
import ExerciseSearch from '../components/ExerciseSearch'
import EquipmentSelector from '../components/EquipmentSelector'
import WarmupConfig from '../components/WarmupConfig'
import PlateVisualizer from '../components/PlateVisualizer'
import { nanoid } from '../lib/nanoid'
import { snapToSelectorized } from '../lib/plateCalc'
import type { PlannedExercise, WarmupSet, Equipment } from '../types'

type Step = 'exercise' | 'equipment' | 'working'

export default function ExerciseWizard() {
  const navigate = useNavigate()
  const { planId, workoutId, exerciseId } = useParams()
  const { plans, equipment, profile, updatePlan, saveToStore } = useStore()

  const plan = plans.find((p) => p.id === planId)
  const workout = plan?.workouts.find((w) => w.id === workoutId)
  const existingExercise = workout?.exercises.find((e) => e.id === exerciseId)

  const [step, setStep] = useState<Step>('exercise')
  const [exerciseName, setExerciseName] = useState(existingExercise?.exerciseName ?? '')
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(
    equipment.find((e) => e.id === existingExercise?.equipmentId) ?? null
  )
  const [warmupSets, setWarmupSets] = useState<WarmupSet[]>(
    existingExercise?.warmupSets ??
    [{ percentage: 75, reps: Math.round(((plan?.repRange.min ?? 8) + (plan?.repRange.max ?? 12)) / 2) }]
  )

  const [workingWeight, setWorkingWeight] = useState(String(existingExercise?.workingWeight ?? ''))
  const [workingReps, setWorkingReps] = useState(String(existingExercise?.workingReps ?? plan?.repRange.min ?? '8'))
  const [sets, setSets] = useState(String(existingExercise?.sets ?? plan?.defaultSets ?? '3'))

  const [saving, setSaving] = useState(false)

  const unit = profile?.unit ?? plan?.unit ?? 'imperial'
  const unitLabel = unit === 'imperial' ? 'lbs' : 'kg'

  const parsedWorkingWeight = parseFloat(workingWeight) || 0

  const snapWeight = (w: number): number => {
    if (!selectedEquipment) return w
    if (selectedEquipment.type === 'selectorized' && selectedEquipment.weights?.length) {
      return snapToSelectorized(w, selectedEquipment.weights)
    }
    return w
  }

  const handleSave = async () => {
    if (!plan || !workout) return
    setSaving(true)

    const eq = selectedEquipment
    const exercise: PlannedExercise = {
      id: existingExercise?.id ?? nanoid(),
      exerciseName,
      equipmentId: eq?.id ?? '',
      equipmentName: eq?.name ?? '',
      equipmentType: eq?.type,
      warmupSets: warmupSets.map((wu) => ({
        ...wu,
        weight: Math.round(parsedWorkingWeight * wu.percentage / 100 * 10) / 10
      })),
      workingWeight: snapWeight(parsedWorkingWeight),
      workingReps: parseInt(workingReps) || plan.repRange.min,
      sets: parseInt(sets) || plan.defaultSets
    }

    const updatedExercises = existingExercise
      ? workout.exercises.map((ex) => (ex.id === exerciseId ? exercise : ex))
      : [...workout.exercises, exercise]

    const updatedPlan = {
      ...plan,
      workouts: plan.workouts.map((w) =>
        w.id === workoutId ? { ...w, exercises: updatedExercises } : w
      ),
      updatedAt: new Date().toISOString()
    }

    updatePlan(updatedPlan)
    await saveToStore()

    setSaving(false)
    navigate(`/plans/${planId}/workouts/${workoutId}`)
  }

  const canProceed = (): boolean => {
    if (step === 'exercise') return exerciseName.trim().length > 0
    if (step === 'equipment') return true
    if (step === 'working') return parsedWorkingWeight > 0
    return false
  }

  const STEPS: Step[] = ['exercise', 'equipment', 'working']

  const nextStep = () => {
    const idx = STEPS.indexOf(step)
    if (idx < STEPS.length - 1) setStep(STEPS[idx + 1])
  }

  const prevStep = () => {
    const idx = STEPS.indexOf(step)
    if (idx > 0) setStep(STEPS[idx - 1])
  }

  const STEP_LABELS: Record<Step, string> = {
    exercise: 'Choose Exercise',
    equipment: 'Select Equipment',
    working: 'Working Weight'
  }

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <header className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
        <button
          onClick={() => step === 'exercise' ? navigate(-1) : prevStep()}
          className="btn-ghost btn-sm p-1"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <p className="text-xs text-gray-500">{workout?.name} · {existingExercise ? 'Edit' : 'New'} Exercise</p>
          <h1 className="text-base font-bold text-white">{STEP_LABELS[step]}</h1>
        </div>
      </header>

      {/* Progress dots */}
      <div className="flex items-center justify-center gap-2 py-3 border-b border-gray-800">
        {STEPS.map((s, i) => {
          const currentIdx = STEPS.indexOf(step)
          return (
            <button
              key={s}
              onClick={() => { if (i < currentIdx) setStep(s) }}
              disabled={i >= currentIdx}
              className={`h-2 rounded-full transition-all ${
                s === step ? 'w-8 bg-brand-500' : 'w-2 bg-gray-600'
              } disabled:cursor-default`}
            />
          )
        })}
      </div>

      {/* Step content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 pb-6">
        <div className="max-w-xl mx-auto">

          {/* ── Step 1: Exercise ── */}
          {step === 'exercise' && (
            <div className="space-y-4">
              <p className="text-gray-400 text-sm">Search for an exercise from the built-in library.</p>
              <ExerciseSearch value={exerciseName} onChange={setExerciseName} />
            </div>
          )}

          {/* ── Step 2: Equipment ── */}
          {step === 'equipment' && (
            <div className="space-y-4">
              <p className="text-gray-400 text-sm">
                Select which equipment you'll use for <strong className="text-white">{exerciseName}</strong>. Skip if bodyweight or no equipment.
              </p>
              <EquipmentSelector selected={selectedEquipment} onSelect={setSelectedEquipment} />
            </div>
          )}

          {/* ── Step 3: Working Weight + Warmup ── */}
          {step === 'working' && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-3 sm:col-span-1">
                  <label className="label">Weight ({unitLabel})</label>
                  <input
                    className="input text-center text-lg font-bold"
                    type="number"
                    min="0"
                    step="any"
                    placeholder="e.g. 100"
                    value={workingWeight}
                    onChange={(e) => setWorkingWeight(e.target.value)}
                  />
                  {selectedEquipment?.type === 'selectorized' && parsedWorkingWeight > 0 && (
                    <p className="text-xs text-brand-400 mt-1">
                      → Snaps to {snapWeight(parsedWorkingWeight)}{unitLabel}
                    </p>
                  )}
                </div>
                <div>
                  <label className="label">Reps</label>
                  <input
                    className="input text-center"
                    type="number"
                    min="1"
                    value={workingReps}
                    onChange={(e) => setWorkingReps(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Sets</label>
                  <input
                    className="input text-center"
                    type="number"
                    min="1"
                    max="10"
                    value={sets}
                    onChange={(e) => setSets(e.target.value)}
                  />
                </div>
              </div>

              {/* Plate visualizer */}
              {selectedEquipment?.type === 'plates' && parsedWorkingWeight > 0 && (
                <PlateVisualizer
                  totalWeight={snapWeight(parsedWorkingWeight)}
                  equipment={selectedEquipment}
                  unit={unit}
                />
              )}

              {/* Warm-up */}
              <div className="border-t border-gray-800 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-300">Warm-up</span>
                </div>
                <WarmupConfig
                  warmupSets={warmupSets}
                  onChange={setWarmupSets}
                  workingWeight={parsedWorkingWeight}
                  unit={unit}
                />
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-800 px-6 py-4 flex items-center justify-between">
        <button
          onClick={() => step === 'exercise' ? navigate(-1) : prevStep()}
          className="btn-ghost"
        >
          {step === 'exercise' ? 'Cancel' : '← Back'}
        </button>

        {step === 'working' ? (
          <button
            onClick={handleSave}
            disabled={!canProceed() || saving}
            className="btn-primary flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            {saving ? 'Saving…' : existingExercise ? 'Save Changes' : 'Add Exercise'}
          </button>
        ) : (
          <button
            onClick={nextStep}
            disabled={!canProceed()}
            className="btn-primary flex items-center gap-2"
          >
            {step === 'equipment' && !selectedEquipment ? 'Skip →' : 'Next →'}
          </button>
        )}
      </div>
    </div>
  )
}
