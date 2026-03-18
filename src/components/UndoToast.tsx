import { useEffect, useState } from 'react'
import { Undo2, X } from 'lucide-react'

interface Props {
  message: string
  onUndo: () => void
  onDismiss: () => void
  duration?: number // ms, default 5000
}

export default function UndoToast({ message, onUndo, onDismiss, duration = 5000 }: Props) {
  const [progress, setProgress] = useState(100)

  useEffect(() => {
    const start = Date.now()
    const interval = setInterval(() => {
      const elapsed = Date.now() - start
      const pct = Math.max(0, 100 - (elapsed / duration) * 100)
      setProgress(pct)
      if (pct === 0) clearInterval(interval)
    }, 50)

    const timeout = setTimeout(onDismiss, duration)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [duration, onDismiss])

  return (
    <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 w-[360px] max-w-[90vw]">
      <div className="bg-gray-800 border border-gray-600 rounded-xl shadow-2xl overflow-hidden">
        {/* Progress bar */}
        <div
          className="h-0.5 bg-brand-500 transition-none"
          style={{ width: `${progress}%` }}
        />
        <div className="flex items-center gap-3 px-4 py-3">
          <p className="text-sm text-gray-200 flex-1 truncate">{message}</p>
          <button
            onClick={onUndo}
            className="flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors flex-shrink-0 px-2 py-1 rounded hover:bg-brand-900/30"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            onClick={onDismiss}
            className="text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
