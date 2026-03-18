import type { WarmupSet } from '../types'

interface Props {
  warmupSets: WarmupSet[]
  onChange: (sets: WarmupSet[]) => void
  workingWeight: number
  unit: 'imperial' | 'metric'
}

export default function WarmupConfig({ warmupSets, onChange, workingWeight, unit }: Props) {
  const unitLabel = unit === 'imperial' ? 'lbs' : 'kg'
  const wu = warmupSets[0] ?? null

  const update = (field: 'percentage' | 'reps', val: number) => {
    if (!wu) return
    onChange([{ ...wu, [field]: val }])
  }

  const calcWeight = workingWeight > 0 && wu
    ? Math.round(workingWeight * wu.percentage / 100 * 10) / 10
    : null

  const btnCls = 'w-8 h-8 rounded bg-gray-700 hover:bg-gray-600 active:bg-gray-500 text-gray-200 flex items-center justify-center text-lg leading-none select-none'

  return (
    <div className="space-y-3">
      {wu === null ? (
        <button
          onClick={() => onChange([{ percentage: 50, reps: 10 }])}
          className="btn-ghost w-full border border-dashed border-gray-700 rounded-lg py-2 text-sm text-gray-500"
        >
          + Add warm-up
        </button>
      ) : (
        <div className="flex items-center gap-3 bg-gray-800 rounded-lg px-3 py-2.5 border border-gray-700 flex-wrap">

          {/* Percentage stepper */}
          <div className="flex items-center gap-1.5">
            <button
              className={btnCls}
              onClick={() => update('percentage', Math.max(10, wu.percentage - 5))}
            >−</button>
            <span className="w-12 text-center text-sm font-medium text-white">{wu.percentage}%</span>
            <button
              className={btnCls}
              onClick={() => update('percentage', Math.min(95, wu.percentage + 5))}
            >+</button>
          </div>

          {/* Calculated weight */}
          {calcWeight !== null && (
            <span className="text-brand-400 text-sm font-medium whitespace-nowrap">
              = {calcWeight} {unitLabel}
            </span>
          )}

          <span className="text-gray-600 text-sm">×</span>

          {/* Reps stepper */}
          <div className="flex items-center gap-1.5">
            <button
              className={btnCls}
              onClick={() => update('reps', Math.max(1, wu.reps - 1))}
            >−</button>
            <span className="w-8 text-center text-sm font-medium text-white">{wu.reps}</span>
            <button
              className={btnCls}
              onClick={() => update('reps', Math.min(30, wu.reps + 1))}
            >+</button>
            <span className="text-gray-500 text-sm">reps</span>
          </div>

          {/* Remove warmup */}
          <button
            onClick={() => onChange([])}
            className="ml-auto text-xs text-gray-500 hover:text-gray-400 transition-colors"
          >
            Remove
          </button>

        </div>
      )}
    </div>
  )
}
