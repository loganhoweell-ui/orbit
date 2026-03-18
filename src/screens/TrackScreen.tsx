import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Scale, Utensils } from 'lucide-react'

export default function TrackScreen() {
  const navigate = useNavigate()

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <header className="flex items-center gap-4 px-5 py-4 border-b border-gray-800">
        <button onClick={() => navigate('/dashboard')} className="p-1 text-gray-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-white flex-1">Track</h1>
      </header>

      <div className="flex-1 px-5 py-6 pb-24 space-y-4">
        <button
          onClick={() => navigate('/bodyweight')}
          className="w-full bg-gray-800 border border-gray-700 rounded-2xl px-5 py-6 flex items-center gap-4 hover:border-gray-600 active:bg-gray-750 transition-colors text-left"
        >
          <div className="w-12 h-12 rounded-2xl bg-brand-900/50 border border-brand-700/50 flex items-center justify-center flex-shrink-0">
            <Scale className="w-6 h-6 text-brand-400" />
          </div>
          <div>
            <p className="text-base font-bold text-white">Body Weight</p>
            <p className="text-sm text-gray-500 mt-0.5">Log and chart your weight over time</p>
          </div>
        </button>

        <button
          onClick={() => navigate('/nutrition')}
          className="w-full bg-gray-800 border border-gray-700 rounded-2xl px-5 py-6 flex items-center gap-4 hover:border-gray-600 active:bg-gray-750 transition-colors text-left"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-900/50 border border-blue-700/50 flex items-center justify-center flex-shrink-0">
            <Utensils className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <p className="text-base font-bold text-white">Nutrition</p>
            <p className="text-sm text-gray-500 mt-0.5">Log meals and track macros daily</p>
          </div>
        </button>
      </div>
    </div>
  )
}
