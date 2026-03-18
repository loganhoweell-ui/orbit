import type { Equipment, PlateCount } from '../types'

export interface PlateResult {
  platesPerSide: Array<{ weight: number; count: number }>
  remainder: number
  achievable: boolean
}

const STANDARD_LB = [45, 35, 25, 15, 10, 5, 2.5]
const STANDARD_KG = [20, 15, 10, 5, 2.5, 1.25]

export function standardPlates(unit: 'imperial' | 'metric'): number[] {
  return unit === 'imperial' ? STANDARD_LB : STANDARD_KG
}

export function calcPlates(
  totalWeight: number,
  barWeight: number,
  available: Array<{ weight: number; count: number }>
): PlateResult {
  const perSide = (totalWeight - barWeight) / 2
  if (perSide < 0) {
    return { platesPerSide: [], remainder: perSide, achievable: false }
  }

  // Sort descending
  const sorted = [...available].sort((a, b) => b.weight - a.weight)
  const platesPerSide: Array<{ weight: number; count: number }> = []
  let remaining = perSide

  for (const { weight, count } of sorted) {
    const maxUsable = Math.min(count, Math.floor(remaining / weight))
    if (maxUsable > 0) {
      platesPerSide.push({ weight, count: maxUsable })
      remaining = Math.round((remaining - maxUsable * weight) * 1000) / 1000
    }
  }

  return {
    platesPerSide,
    remainder: remaining,
    achievable: remaining < 0.01
  }
}

export function nearestAchievable(
  targetWeight: number,
  barWeight: number,
  available: Array<{ weight: number; count: number }>,
  unit: 'imperial' | 'metric'
): number {
  // Snap down to the nearest achievable weight
  const increment = unit === 'imperial' ? 2.5 : 1.25
  let w = targetWeight
  for (let attempts = 0; attempts < 200; attempts++) {
    const result = calcPlates(w, barWeight, available)
    if (result.achievable) return w
    w = Math.round((w - increment) * 1000) / 1000
    if (w < barWeight) return barWeight
  }
  return barWeight
}

export function generateSelectorizedWeights(
  start: number,
  increment: number,
  max: number
): number[] {
  const weights: number[] = []
  let current = start
  while (current <= max + 0.001) {
    weights.push(Math.round(current * 100) / 100)
    current = Math.round((current + increment) * 100) / 100
  }
  return weights
}

export function parseCustomWeights(input: string): number[] | null {
  try {
    const parts = input.split(',').map((s) => s.trim()).filter(Boolean)
    const nums = parts.map(Number)
    if (nums.some(isNaN) || nums.some((n) => n <= 0)) return null
    return nums.sort((a, b) => a - b)
  } catch {
    return null
  }
}

/** Standard gym equipment presets based on unit system */
export function gymEquipmentPreset(unit: 'imperial' | 'metric'): Omit<Equipment, 'id'>[] {
  if (unit === 'imperial') {
    const plates: PlateCount[] = [
      { weight: 45, count: 6 }, { weight: 35, count: 4 }, { weight: 25, count: 4 },
      { weight: 15, count: 4 }, { weight: 10, count: 4 }, { weight: 5, count: 4 },
      { weight: 2.5, count: 4 }
    ]
    return [
      { name: 'Gym Barbell', type: 'plates', barWeight: 45, availablePlates: [...plates] },
      { name: 'Cable Machine', type: 'plates', barWeight: 0, availablePlates: [...plates] },
      { name: 'Dumbbells', type: 'selectorized', weights: generateSelectorizedWeights(5, 5, 100) }
    ]
  } else {
    const plates: PlateCount[] = [
      { weight: 20, count: 6 }, { weight: 15, count: 4 }, { weight: 10, count: 4 },
      { weight: 5, count: 4 }, { weight: 2.5, count: 4 }, { weight: 1.25, count: 4 }
    ]
    return [
      { name: 'Gym Barbell', type: 'plates', barWeight: 20, availablePlates: [...plates] },
      { name: 'Cable Machine', type: 'plates', barWeight: 0, availablePlates: [...plates] },
      { name: 'Dumbbells', type: 'selectorized', weights: generateSelectorizedWeights(2.5, 2.5, 50) }
    ]
  }
}

/** Find the closest available weight on a selectorized machine */
export function snapToSelectorized(target: number, weights: number[]): number {
  if (weights.length === 0) return target
  return weights.reduce((best, w) => (Math.abs(w - target) < Math.abs(best - target) ? w : best))
}
