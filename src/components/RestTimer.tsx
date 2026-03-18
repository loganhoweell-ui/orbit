import { useEffect } from 'react'
import { Timer, X } from 'lucide-react'

interface RestTimerProps {
  seconds: number
  onTick: (remaining: number) => void
  onDismiss: () => void
}

export default function RestTimer({ seconds, onTick, onDismiss }: RestTimerProps) {
  useEffect(() => {
    if (seconds <= 0) {
      onDismiss()
      return
    }
    const t = setTimeout(() => onTick(seconds - 1), 1000)
    return () => clearTimeout(t)
  }, [seconds, onTick, onDismiss])

  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  const label = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 bg-gray-800 border border-gray-600 rounded-full px-5 py-2.5 shadow-xl">
      <Timer className="w-4 h-4 text-brand-400 flex-shrink-0" />
      <span className="text-sm font-mono text-white font-medium">{label}</span>
      <span className="text-xs text-gray-400">rest</span>
      <button
        onClick={onDismiss}
        className="ml-1 text-gray-500 hover:text-gray-300 transition-colors"
        title="Skip rest"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}
