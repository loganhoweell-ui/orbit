import { useEffect } from 'react'
import { Trophy } from 'lucide-react'

interface PRItem {
  exerciseName: string
  weight: number
}

interface Props {
  prs: PRItem[]
  onDismiss: () => void
}

export default function PRToast({ prs, onDismiss }: Props) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 3000)
    return () => clearTimeout(t)
  }, [onDismiss])

  if (prs.length === 0) return null

  return (
    <div className="fixed top-safe left-0 right-0 z-50 flex justify-center px-4 pt-3 pointer-events-none">
      <div className="bg-yellow-500 text-gray-900 rounded-2xl px-4 py-3 shadow-2xl max-w-xs w-full pointer-events-auto animate-slide-down">
        <div className="flex items-center gap-2 mb-1">
          <Trophy className="w-5 h-5 flex-shrink-0" />
          <span className="font-bold text-sm">New PR{prs.length > 1 ? 's' : ''}!</span>
        </div>
        <div className="space-y-0.5">
          {prs.map((pr, i) => (
            <p key={i} className="text-xs font-medium truncate">
              {pr.exerciseName} — {pr.weight}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}
