import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { ArrowLeft, Trophy } from 'lucide-react'
import { derive1RMPRs } from '../lib/prUtils'
import ExerciseProgressChart from '../components/ExerciseProgressChart'

export default function PersonalRecordsScreen() {
  const navigate = useNavigate()
  const { personalRecords, workoutLog, profile } = useStore()

  const [show1RM, setShow1RM] = useState(false)
  const [selectedExercise, setSelectedExercise] = useState<string | null>(null)

  const unitSystem = profile?.unit ?? 'imperial'
  const unit = unitSystem === 'metric' ? 'kg' : 'lbs'

  const prs1rm = show1RM ? derive1RMPRs(workoutLog) : []

  const displayPRs = show1RM
    ? prs1rm
    : [...personalRecords].sort((a, b) => new Date(b.achievedAt).getTime() - new Date(a.achievedAt).getTime())

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <header className="flex items-center gap-4 px-5 py-4 border-b border-gray-800">
        <button onClick={() => navigate('/history')} className="p-1 text-gray-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 flex-1">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <h1 className="text-lg font-bold text-white">Personal Records</h1>
        </div>
      </header>

      {/* Toggle */}
      <div className="px-5 pt-4 pb-2">
        <div className="inline-flex bg-gray-800 border border-gray-700 rounded-xl p-1 gap-1">
          <button
            onClick={() => setShow1RM(false)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${!show1RM ? 'bg-brand-600 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            Max Weight
          </button>
          <button
            onClick={() => setShow1RM(true)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${show1RM ? 'bg-brand-600 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            Est. 1RM
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-24 space-y-2 pt-2">
        {displayPRs.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <p className="text-3xl mb-3">🏆</p>
            <p className="text-sm">Complete workouts to start tracking PRs.</p>
          </div>
        ) : (
          displayPRs.map((pr) => (
            <button
              key={pr.exerciseName}
              onClick={() => setSelectedExercise(pr.exerciseName)}
              className="w-full text-left bg-gray-800 border border-gray-700 rounded-2xl px-4 py-3 flex items-center justify-between hover:border-gray-600 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{pr.exerciseName}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {new Date(pr.achievedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
              <div className="text-right flex-shrink-0 ml-3">
                <p className="text-base font-bold text-brand-400">{pr.maxWeight} {unit}</p>
                {show1RM && <p className="text-xs text-gray-500">est. 1RM</p>}
              </div>
            </button>
          ))
        )}
      </div>

      {selectedExercise && (
        <ExerciseProgressChart
          exerciseName={selectedExercise}
          currentWeight={displayPRs.find((p) => p.exerciseName === selectedExercise)?.maxWeight ?? 0}
          unit={unitSystem}
          onClose={() => setSelectedExercise(null)}
        />
      )}
    </div>
  )
}
