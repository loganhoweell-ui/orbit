import { useMemo } from 'react'
import { calcPlates } from '../lib/plateCalc'
import type { Equipment } from '../types'

interface Props {
  totalWeight: number
  equipment: Equipment
  unit: 'imperial' | 'metric'
  /** Compact inline mode — no card wrapper, smaller plates */
  compact?: boolean
  /** Optional label shown top-left in compact mode */
  label?: string
}

// Plate colors for visual distinction
const PLATE_COLORS: Record<number, { bg: string; border: string; text: string }> = {
  // Imperial
  45:   { bg: '#1e3a5f', border: '#3b82f6', text: '#93c5fd' },
  35:   { bg: '#4a1942', border: '#a855f7', text: '#d8b4fe' },
  25:   { bg: '#1a3a2a', border: '#22c55e', text: '#86efac' },
  15:   { bg: '#3a2a1a', border: '#f59e0b', text: '#fcd34d' },
  10:   { bg: '#3a1a1a', border: '#ef4444', text: '#fca5a5' },
  5:    { bg: '#2a2a2a', border: '#9ca3af', text: '#e5e7eb' },
  2.5:  { bg: '#1a2a3a', border: '#06b6d4', text: '#67e8f9' },
  // Metric
  20:   { bg: '#1e3a5f', border: '#3b82f6', text: '#93c5fd' },
  1.25: { bg: '#1a2a3a', border: '#06b6d4', text: '#67e8f9' },
}

const DEFAULT_PLATE_STYLE = { bg: '#2a2a2a', border: '#6b7280', text: '#d1d5db' }

function getPlateStyle(weight: number) {
  return PLATE_COLORS[weight] ?? DEFAULT_PLATE_STYLE
}

/**
 * Plate heights — fixed per weight class, no broken compound conditions.
 * Compact mode uses 0.82 scale so plates are still clearly readable in-workout.
 */
function getPlateHeight(weight: number, compact: boolean): number {
  const scale = compact ? 0.82 : 1
  let h: number
  if      (weight >= 45) h = 96   // 45 lbs / 20 kg
  else if (weight >= 35) h = 82   // 35 lbs
  else if (weight >= 25) h = 70   // 25 lbs
  else if (weight >= 15) h = 58   // 15 lbs / 10 kg
  else if (weight >= 10) h = 52   // 10 lbs
  else if (weight >= 5)  h = 44   // 5 lbs / 2.5 kg
  else                   h = 36   // 2.5 lbs / 1.25 kg
  return Math.round(h * scale)
}

/** Plate width — wider in full mode for legibility */
function getPlateWidth(compact: boolean): number {
  return compact ? 22 : 28
}

function PlateStrip({
  platesPerSide,
  compact,
  unitLabel,
  reverse
}: {
  platesPerSide: Array<{ weight: number; count: number }>
  compact: boolean
  unitLabel: string
  reverse: boolean
}) {
  const plateW = getPlateWidth(compact)

  const items = platesPerSide.flatMap((p, i) =>
    Array.from({ length: p.count }).map((_, j) => {
      const style = getPlateStyle(p.weight)
      const height = getPlateHeight(p.weight, compact)
      const fontSize = compact
        ? (p.weight >= 10 ? 10 : 9)
        : (p.weight >= 10 ? 12 : 10)

      return (
        <div
          key={`${i}-${j}`}
          className="flex items-center justify-center font-bold rounded-sm cursor-default select-none flex-shrink-0"
          style={{
            width: plateW,
            height,
            backgroundColor: style.bg,
            border: `2px solid ${style.border}`,
            color: style.text,
            writingMode: 'vertical-lr',
            fontSize,
            lineHeight: 1,
            // No negative margin — plates sit flush, no overlap
          }}
          title={`${p.weight} ${unitLabel}`}
        >
          {p.weight}
        </div>
      )
    })
  )

  return (
    <div className={`flex items-center ${reverse ? 'flex-row-reverse' : ''}`} style={{ gap: 1 }}>
      {items}
    </div>
  )
}

export default function PlateVisualizer({ totalWeight, equipment, unit, compact = false, label }: Props) {
  const barWeight = equipment.barWeight ?? (unit === 'imperial' ? 45 : 20)
  const available = equipment.availablePlates ?? []

  const result = useMemo(
    () => calcPlates(totalWeight, barWeight, available),
    [totalWeight, barWeight, available]
  )

  const unitLabel = unit === 'imperial' ? 'lbs' : 'kg'
  const barW  = compact ? 80  : 110
  const barH  = compact ? 14  : 18
  const barFz = compact ? 10  : 12

  const barbell = (
    <div className="overflow-x-auto">
      <div
        className="flex items-center justify-center min-w-max mx-auto"
        style={{ gap: 0, paddingBlock: compact ? 4 : 8 }}
      >
        <PlateStrip platesPerSide={result.platesPerSide} compact={compact} unitLabel={unitLabel} reverse />

        {/* Bar */}
        <div
          className="flex items-center justify-center flex-shrink-0"
          style={{
            width: barW,
            height: barH,
            backgroundColor: '#374151',
            border: '2px solid #6b7280',
            borderRadius: 4,
            zIndex: 1,
          }}
        >
          <span style={{ fontSize: barFz }} className="text-gray-300 font-semibold">
            {barWeight}{unitLabel}
          </span>
        </div>

        <PlateStrip platesPerSide={result.platesPerSide} compact={compact} unitLabel={unitLabel} reverse={false} />
      </div>
    </div>
  )

  const perSideBadges = result.platesPerSide.length > 0 ? (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className={`text-gray-500 font-medium ${compact ? 'text-xs' : 'text-xs'}`}>Per side:</span>
      {result.platesPerSide.map((p) => {
        const style = getPlateStyle(p.weight)
        return (
          <span
            key={p.weight}
            className={`font-bold rounded px-1.5 ${compact ? 'text-xs py-0.5' : 'text-sm py-0.5'}`}
            style={{ backgroundColor: style.bg, border: `1px solid ${style.border}`, color: style.text }}
          >
            {p.count}×{p.weight}
          </span>
        )
      })}
      {!result.achievable && (
        <span className={`text-yellow-500 ${compact ? 'text-[10px]' : 'text-xs'}`}>⚠ approx</span>
      )}
    </div>
  ) : (
    <p className={`text-gray-500 text-center ${compact ? 'text-xs' : 'text-xs'}`}>Bar only</p>
  )

  /* ── Compact mode — inline panel inside exercise card ──────────────────── */
  if (compact) {
    return (
      <div className="rounded-xl bg-gray-900/70 border border-gray-700/60 px-3 py-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
            {label ?? 'Load'}
          </span>
          <span className="text-base font-bold text-white">{totalWeight} {unitLabel}</span>
        </div>
        {barbell}
        {perSideBadges}
      </div>
    )
  }

  /* ── Full card mode ─────────────────────────────────────────────────────── */
  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Plate Setup</p>
        <div className="text-right">
          <span className="text-lg font-bold text-white">{totalWeight} {unitLabel}</span>
          <p className="text-xs text-gray-500">Bar: {barWeight} {unitLabel}</p>
        </div>
      </div>

      {!result.achievable && (
        <p className="text-yellow-400 text-xs">
          ⚠ Can't make exactly {totalWeight} {unitLabel} with your plates.
          {result.remainder > 0 && ` Short by ${result.remainder} ${unitLabel} per side.`}
        </p>
      )}

      {barbell}
      {perSideBadges}
    </div>
  )
}
