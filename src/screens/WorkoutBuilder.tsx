import { useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { useState, useRef } from 'react'
import { ArrowLeft, Plus, Pencil, Trash2, GripVertical, Play } from 'lucide-react'
import ExerciseProgressChart from '../components/ExerciseProgressChart'
import UndoToast from '../components/UndoToast'
import type { PlannedExercise, WorkoutPlan } from '../types'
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

export default function WorkoutBuilder() {
  const navigate = useNavigate()
  const { planId, workoutId } = useParams()
  const { plans, updatePlan, saveToStore, equipment } = useStore()
  const [chartExercise, setChartExercise] = useState<{ name: string; weight: number } | null>(null)
  const [undoToast, setUndoToast] = useState<{ message: string; restoredPlan: WorkoutPlan } | null>(null)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const plan = plans.find((p) => p.id === planId)
  const workout = plan?.workouts.find((w) => w.id === workoutId)

  if (!plan || !workout) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-400">Workout not found.</p>
      </div>
    )
  }

  const getEquipmentName = (equipmentId: string) =>
    equipment.find((e) => e.id === equipmentId)?.name ?? 'Unknown Equipment'

  const handleExerciseDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id || !plan || !workout) return

    const oldIdx = workout.exercises.findIndex((ex) => ex.id === active.id)
    const newIdx = workout.exercises.findIndex((ex) => ex.id === over.id)
    const reordered = arrayMove(workout.exercises, oldIdx, newIdx)

    const updatedPlan = {
      ...plan,
      workouts: plan.workouts.map((w) => w.id === workoutId ? { ...w, exercises: reordered } : w),
      updatedAt: new Date().toISOString()
    }
    updatePlan(updatedPlan)
    await saveToStore()
  }

  const removeExercise = (exerciseId: string) => {
    const exerciseName = workout.exercises.find((ex) => ex.id === exerciseId)?.exerciseName ?? 'Exercise'
    const updatedWorkout = {
      ...workout,
      exercises: workout.exercises.filter((ex) => ex.id !== exerciseId)
    }
    const updatedPlan = {
      ...plan,
      workouts: plan.workouts.map((w) => (w.id === workoutId ? updatedWorkout : w)),
      updatedAt: new Date().toISOString()
    }
    updatePlan(updatedPlan)

    setUndoToast({ message: `"${exerciseName}" removed`, restoredPlan: plan })
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    undoTimerRef.current = setTimeout(async () => {
      setUndoToast(null)
      await saveToStore()
    }, 5000)
  }

  const handleUndoDelete = () => {
    if (!undoToast) return
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    updatePlan(undoToast.restoredPlan)
    setUndoToast(null)
  }

  const handleDismissUndo = () => setUndoToast(null)

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <header className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
        <button onClick={() => navigate(`/plans/${planId}/edit`)} className="btn-ghost btn-sm p-1">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <p className="text-xs text-gray-500">{plan.name}</p>
          <h1 className="text-lg font-bold text-white leading-tight">{workout.name}</h1>
        </div>
        <div className="flex items-center gap-2">
          {workout.exercises.length > 0 && (
            <button
              onClick={() => navigate(`/plans/${planId}/workouts/${workoutId}/active`)}
              className="btn-secondary flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              Start
            </button>
          )}
          <button
            onClick={() => navigate(`/plans/${planId}/workouts/${workoutId}/exercises/new`)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Exercise
          </button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 pb-6">
        <div className="max-w-2xl mx-auto space-y-3">
          {workout.exercises.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-4xl mb-3">💪</div>
              <h3 className="text-lg font-semibold text-white mb-2">No exercises yet</h3>
              <p className="text-gray-500 text-sm mb-6">
                Add your first exercise to this workout.
              </p>
              <button
                onClick={() => navigate(`/plans/${planId}/workouts/${workoutId}/exercises/new`)}
                className="btn-primary flex items-center gap-2 mx-auto"
              >
                <Plus className="w-4 h-4" />
                Add First Exercise
              </button>
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleExerciseDragEnd}>
              <SortableContext items={workout.exercises.map((ex) => ex.id)} strategy={verticalListSortingStrategy}>
                {workout.exercises.map((ex, idx) => (
                  <ExerciseCard
                    key={ex.id}
                    exercise={ex}
                    index={idx}
                    equipmentName={getEquipmentName(ex.equipmentId)}
                    planUnit={plan.unit}
                    onEdit={() =>
                      navigate(`/plans/${planId}/workouts/${workoutId}/exercises/${ex.id}/edit`)
                    }
                    onDelete={() => removeExercise(ex.id)}
                    onViewProgress={() => setChartExercise({ name: ex.exerciseName, weight: ex.workingWeight })}
                  />
                ))}
              </SortableContext>
            </DndContext>
          )}
        </div>
      </div>

      {/* Progress chart modal */}
      {chartExercise && (
        <ExerciseProgressChart
          exerciseName={chartExercise.name}
          currentWeight={chartExercise.weight}
          unit={plan.unit}
          onClose={() => setChartExercise(null)}
        />
      )}

      {/* Undo delete toast */}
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

function ExerciseCard({
  exercise,
  index,
  equipmentName,
  planUnit,
  onEdit,
  onDelete,
  onViewProgress
}: {
  exercise: PlannedExercise
  index: number
  equipmentName: string
  planUnit: 'imperial' | 'metric'
  onEdit: () => void
  onDelete: () => void
  onViewProgress: () => void
}) {
  const unit = planUnit === 'imperial' ? 'lbs' : 'kg'
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: exercise.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  return (
    <div ref={setNodeRef} style={style} className="card flex gap-3">
      <button
        {...attributes}
        {...listeners}
        className="flex-shrink-0 flex items-start pt-1 text-gray-600 hover:text-gray-400 cursor-grab active:cursor-grabbing"
        tabIndex={-1}
      >
        <GripVertical className="w-4 h-4 mt-0.5" />
      </button>
      <div className="flex-shrink-0 flex items-start pt-1">
        <span className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center text-xs font-bold text-gray-400">
          {index + 1}
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <button
              onClick={onViewProgress}
              className="text-sm font-semibold text-white hover:text-brand-400 transition-colors text-left"
            >
              {exercise.exerciseName}
            </button>
            <p className="text-xs text-gray-500">{equipmentName}</p>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={onEdit} className="btn-ghost btn-sm p-1">
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button onClick={onDelete} className="btn-ghost btn-sm p-1 text-red-400 hover:text-red-300">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Warmup sets */}
        {exercise.warmupSets.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {exercise.warmupSets.map((wu, i) => (
              <div key={i} className="badge-gray text-xs">
                WU{i + 1}: {wu.weight ?? Math.round(exercise.workingWeight * wu.percentage / 100)}{unit} × {wu.reps}
              </div>
            ))}
          </div>
        )}

        {/* Working set */}
        <div className="flex items-center gap-3 text-xs">
          <div className="badge-green">
            {exercise.workingWeight}{unit} × {exercise.workingReps} reps × {exercise.sets} sets
          </div>
        </div>
      </div>
    </div>
  )
}
