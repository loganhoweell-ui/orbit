import { useState, useMemo, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { Plus, Trash2, ArrowLeft, Dumbbell, GripVertical } from 'lucide-react'
import { nanoid } from '../lib/nanoid'
import type { WorkoutPlan, Workout } from '../types'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export default function PlanBuilder() {
  const navigate = useNavigate()
  const { planId } = useParams()
  const { profile, plans, addPlan, updatePlan, saveToStore } = useStore()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const existingPlan = plans.find((p) => p.id === planId)

  const [name, setName] = useState(existingPlan?.name ?? '')
  // Unit always comes from Settings — not editable per-plan
  const unit: 'imperial' | 'metric' = profile?.unit ?? 'imperial'
  const [repMin, setRepMin] = useState(String(existingPlan?.repRange.min ?? profile?.repRange.min ?? 8))
  const [repMax, setRepMax] = useState(String(existingPlan?.repRange.max ?? profile?.repRange.max ?? 12))
  const [defaultSets, setDefaultSets] = useState(String(existingPlan?.defaultSets ?? profile?.defaultSets ?? 3))
  const [workouts, setWorkouts] = useState<Workout[]>(existingPlan?.workouts ?? [])
  const [newWorkoutName, setNewWorkoutName] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false)

  const isDirty = useMemo(() => {
    if (!existingPlan) return name.trim().length > 0 || workouts.length > 0
    return (
      name !== existingPlan.name ||
      repMin !== String(existingPlan.repRange.min) ||
      repMax !== String(existingPlan.repRange.max) ||
      defaultSets !== String(existingPlan.defaultSets) ||
      JSON.stringify(workouts) !== JSON.stringify(existingPlan.workouts)
    )
  }, [name, repMin, repMax, defaultSets, workouts, existingPlan])

  const validate = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Plan name is required.'
    if (name.length > 20) e.name = 'Plan name must be 20 characters or less (for QR code export).'
    const min = parseInt(repMin), max = parseInt(repMax), sets = parseInt(defaultSets)
    if (isNaN(min) || min < 1) e.repMin = 'Enter a valid min rep count.'
    if (isNaN(max) || max < min) e.repMax = 'Max must be ≥ min.'
    if (isNaN(sets) || sets < 1 || sets > 10) e.sets = 'Enter 1–10 sets.'
    return e
  }

  const handleWorkoutDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setWorkouts((ws) => {
        const oldIdx = ws.findIndex((w) => w.id === active.id)
        const newIdx = ws.findIndex((w) => w.id === over.id)
        return arrayMove(ws, oldIdx, newIdx)
      })
    }
  }

  const addWorkout = () => {
    if (!newWorkoutName.trim()) return
    const truncated = newWorkoutName.trim().slice(0, 20)
    setWorkouts((ws) => [
      ...ws,
      { id: nanoid(), name: truncated, exercises: [] }
    ])
    setNewWorkoutName('')
  }

  const removeWorkout = (id: string) => {
    setWorkouts((ws) => ws.filter((w) => w.id !== id))
  }

  const handleSave = async () => {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }

    setSaving(true)
    const plan: WorkoutPlan = {
      id: existingPlan?.id ?? nanoid(),
      name: name.trim(),
      unit,
      repRange: { min: parseInt(repMin), max: parseInt(repMax) },
      defaultSets: parseInt(defaultSets),
      workouts,
      createdAt: existingPlan?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    if (existingPlan) {
      updatePlan(plan)
    } else {
      addPlan(plan)
    }
    await saveToStore()

    setSaving(false)
    navigate('/dashboard')
  }

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <header className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
        <button onClick={() => isDirty ? setShowLeaveConfirm(true) : navigate(-1)} className="btn-ghost btn-sm p-1">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-white flex-1">
          {existingPlan ? 'Edit Plan' : 'New Workout Plan'}
        </h1>
        <button onClick={handleSave} disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save Plan'}
        </button>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 pb-6">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Plan name */}
          <div>
            <label className="label">Plan Name <span className="text-gray-500 font-normal">(max 20 chars)</span></label>
            <input
              className="input"
              placeholder="e.g. Push Pull Legs, My Routine"
              value={name}
              maxLength={20}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="flex justify-between mt-1">
              {errors.name ? (
                <p className="text-red-400 text-xs">{errors.name}</p>
              ) : (
                <span />
              )}
              <span className={`text-xs ${name.length >= 18 ? 'text-yellow-400' : 'text-gray-600'}`}>
                {name.length}/20
              </span>
            </div>
          </div>

          {/* Rep range + sets */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">Min Reps</label>
              <input className="input text-center" type="number" min="1" max="30" value={repMin}
                onChange={(e) => setRepMin(e.target.value)} />
              {errors.repMin && <p className="text-red-400 text-xs mt-1">{errors.repMin}</p>}
            </div>
            <div>
              <label className="label">Max Reps</label>
              <input className="input text-center" type="number" min="1" max="50" value={repMax}
                onChange={(e) => setRepMax(e.target.value)} />
              {errors.repMax && <p className="text-red-400 text-xs mt-1">{errors.repMax}</p>}
            </div>
            <div>
              <label className="label">Default Sets</label>
              <input className="input text-center" type="number" min="1" max="10" value={defaultSets}
                onChange={(e) => setDefaultSets(e.target.value)} />
              {errors.sets && <p className="text-red-400 text-xs mt-1">{errors.sets}</p>}
            </div>
          </div>

          {/* Workouts */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="label mb-0">Workouts in this Plan</label>
              <span className="text-xs text-gray-500">{workouts.length} added</span>
            </div>

            {workouts.length === 0 && (
              <p className="text-gray-500 text-sm py-4 text-center border border-dashed border-gray-700 rounded-lg">
                Add workouts below (e.g. "Push", "Pull", "Monday")
              </p>
            )}

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleWorkoutDragEnd}>
              <SortableContext items={workouts.map((w) => w.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-2 mb-3">
                  {workouts.map((w, idx) => (
                    <SortableWorkoutRow
                      key={w.id}
                      workout={w}
                      index={idx}
                      existingPlanId={existingPlan?.id}
                      onNameChange={(name) =>
                        setWorkouts((ws) => ws.map((x) => x.id === w.id ? { ...x, name } : x))
                      }
                      onRemove={() => removeWorkout(w.id)}
                      onNavigate={() => navigate(`/plans/${existingPlan!.id}/workouts/${w.id}`)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            {/* Add workout input */}
            <div className="flex gap-2">
              <input
                className="input flex-1"
                placeholder='Workout name, e.g. "Push", "Monday", "Pull"'
                value={newWorkoutName}
                maxLength={20}
                onChange={(e) => setNewWorkoutName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addWorkout()}
              />
              <button
                onClick={addWorkout}
                disabled={!newWorkoutName.trim()}
                className="btn-secondary flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
            <p className="text-gray-600 text-xs mt-1">Max 20 characters per workout name</p>
          </div>

          {/* Save hint */}
          {!existingPlan && workouts.length > 0 && (
            <div className="rounded-lg bg-brand-900/30 border border-brand-800 px-4 py-3">
              <p className="text-brand-300 text-sm">
                💡 Save the plan first, then click "Add Exercises" on each workout to add your exercises.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Leave without saving confirmation */}
      {showLeaveConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-2xl border border-gray-700 p-6 w-full max-w-sm shadow-2xl">
            <h2 className="text-base font-bold text-white mb-2">Discard changes?</h2>
            <p className="text-gray-400 text-sm mb-5">You have unsaved changes. Leave without saving?</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowLeaveConfirm(false)}
                className="btn-secondary flex-1"
              >
                Keep Editing
              </button>
              <button
                onClick={() => navigate(-1)}
                className="flex-1 px-4 py-2 rounded-lg bg-red-900/60 hover:bg-red-900 border border-red-700/50 text-red-300 text-sm font-medium transition-colors"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SortableWorkoutRow({
  workout,
  index,
  existingPlanId,
  onNameChange,
  onRemove,
  onNavigate
}: {
  workout: Workout
  index: number
  existingPlanId?: string
  onNameChange: (name: string) => void
  onRemove: () => void
  onNavigate: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: workout.id })
  const [confirming, setConfirming] = useState(false)
  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  }

  const handleDeleteClick = () => {
    if (workout.exercises.length === 0 || confirming) {
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current)
      onRemove()
    } else {
      setConfirming(true)
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current)
      confirmTimerRef.current = setTimeout(() => setConfirming(false), 3000)
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 bg-gray-800 rounded-lg px-3 py-2 border border-gray-700"
    >
      <button
        {...attributes}
        {...listeners}
        className="text-gray-600 hover:text-gray-400 cursor-grab active:cursor-grabbing flex-shrink-0 p-0.5"
        tabIndex={-1}
      >
        <GripVertical className="w-4 h-4" />
      </button>
      <span className="text-gray-600 text-sm w-5 text-right flex-shrink-0">{index + 1}</span>
      <input
        className="input flex-1 py-1.5 text-sm font-medium"
        value={workout.name}
        maxLength={20}
        onChange={(e) => onNameChange(e.target.value)}
      />
      <span className="text-gray-600 text-xs flex-shrink-0 w-16 text-right">
        {workout.exercises.length} ex
      </span>
      {existingPlanId && (
        <button
          onClick={onNavigate}
          className="btn-ghost btn-sm flex items-center gap-1 text-xs flex-shrink-0"
        >
          <Dumbbell className="w-3.5 h-3.5" />
          Exercises
        </button>
      )}
      <button
        onClick={handleDeleteClick}
        className={`btn-ghost btn-sm p-1 flex-shrink-0 transition-colors ${
          confirming ? 'text-red-300 text-xs font-medium px-2' : 'text-red-400 hover:text-red-300'
        }`}
      >
        {confirming ? 'Delete?' : <Trash2 className="w-4 h-4" />}
      </button>
    </div>
  )
}
