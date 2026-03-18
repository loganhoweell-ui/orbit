export function nextWeight(current: number, unit: 'imperial' | 'metric'): number {
  if (unit === 'imperial') {
    if (current <= 15) return current + 1
    if (current <= 25) return current + 2.5
    if (current <= 100) return current + 5
    return current + 10
  } else {
    if (current <= 7) return current + 0.5
    if (current <= 12) return current + 1
    if (current <= 45) return current + 2.5
    return current + 5
  }
}

/**
 * Range-based weight adjustment — 3 ranges per unit system.
 *
 * Imperial:
 *   Light    ≤ 100 lbs  → progress +2.5  | deload −5
 *   Moderate 101–200    → progress +5    | deload −5
 *   Heavy    > 200      → progress +10   | deload −10
 *
 * Metric:
 *   Light    ≤ 45 kg    → progress +1.25 | deload −2.5
 *   Moderate 46–90 kg   → progress +2.5  | deload −2.5
 *   Heavy    > 90 kg    → progress +5    | deload −5
 */
export function adjustWeight(
  current: number,
  direction: 'progress' | 'deload',
  unit: 'imperial' | 'metric'
): number {
  if (unit === 'imperial') {
    if (direction === 'progress') {
      const delta = current <= 100 ? 2.5 : current <= 200 ? 5 : 10
      return current + delta
    } else {
      const delta = current <= 200 ? 5 : 10
      return Math.max(0, current - delta)
    }
  } else {
    if (direction === 'progress') {
      const delta = current <= 45 ? 1.25 : current <= 90 ? 2.5 : 5
      return current + delta
    } else {
      const delta = current <= 90 ? 2.5 : 5
      return Math.max(0, current - delta)
    }
  }
}

/**
 * Analyse working-set performance from the last session.
 * Threshold: ≥ 50 % of completed sets must qualify.
 */
export function analyzeExercise(
  doneSets: Array<{ reps: number }>,
  repRange: { min: number; max: number }
): 'progress' | 'deload' | 'hold' {
  if (doneSets.length === 0) return 'hold'
  const threshold = Math.ceil(doneSets.length / 2)
  const hitMax = doneSets.filter((s) => s.reps >= repRange.max).length
  const missedMin = doneSets.filter((s) => s.reps < repRange.min).length
  if (hitMax >= threshold) return 'progress'
  if (missedMin >= threshold) return 'deload'
  return 'hold'
}

/** Human-readable range label for a given weight. */
export function weightRangeLabel(weight: number, unit: 'imperial' | 'metric'): string {
  if (unit === 'imperial') {
    if (weight <= 100) return 'Light'
    if (weight <= 200) return 'Moderate'
    return 'Heavy'
  } else {
    if (weight <= 45) return 'Light'
    if (weight <= 90) return 'Moderate'
    return 'Heavy'
  }
}

/**
 * Weight-adjustment delta based on current weight.
 *
 * Imperial:  0–25 lbs   → 2.5 lb
 *            26–50 lbs  → 5 lb
 *            51+ lbs    → 10 lb
 *
 * Metric:    0–12.5 kg  → 1.25 kg
 *            12.6–25 kg → 2.5 kg
 *            26+ kg     → 5 kg
 */
export function tierDelta(current: number, unit: 'imperial' | 'metric'): number {
  if (unit === 'imperial') {
    if (current <= 25) return 2.5
    if (current <= 50) return 5
    return 10
  } else {
    if (current <= 12.5) return 1.25
    if (current <= 25)   return 2.5
    return 5
  }
}

/**
 * Analyse last session's working sets and return a weight adjustment.
 *
 * Rules (threshold = ≥50% of completed sets):
 *   Miss min reps  → lower weight by tierDelta
 *   Exceed max reps → raise weight by tierDelta
 *   Otherwise       → no change (null)
 */
export interface TierResult {
  direction: 'progress' | 'deload' | 'add-rep'
  delta: number        // weight delta magnitude (always positive)
  weightDelta: number  // signed weight change (0 for add-rep)
  repsDelta: number    // signed rep change (0 for weight adjustments)
  newReps: number      // suggested workingReps for next session
  reason: string
}

export function analyzeTier(
  doneSets: Array<{ reps: number }>,
  repRange: { min: number; max: number },
  currentWeight: number,
  currentReps: number,
  unit: 'imperial' | 'metric'
): TierResult | null {
  if (doneSets.length === 0) return null

  const missedMin = doneSets.filter((s) => s.reps < repRange.min).length
  const hitMax    = doneSets.filter((s) => s.reps >= repRange.max).length
  const metGoal   = doneSets.filter((s) => s.reps >= currentReps).length
  const total     = doneSets.length

  const delta = tierDelta(currentWeight, unit)

  // 1. Deload — ANY set missed minimum reps
  if (missedMin > 0) {
    return {
      direction: 'deload',
      delta,
      weightDelta: -delta,
      repsDelta: 0,
      newReps: currentReps,
      reason: `${missedMin} of ${total} set${total !== 1 ? 's' : ''} missed ${repRange.min}+ reps`
    }
  }

  // 2. Weight progress — EVERY set exceeded max reps
  if (hitMax === total) {
    return {
      direction: 'progress',
      delta,
      weightDelta: delta,
      repsDelta: 0,
      newReps: currentReps,
      reason: `All ${total} set${total !== 1 ? 's' : ''} exceeded ${repRange.max} reps`
    }
  }

  // 3. Add rep — EVERY set met goal reps
  if (metGoal === total) {
    const newReps = Math.min(currentReps + 1, repRange.max)
    if (newReps === currentReps) return null   // already at max; weight jump will handle it
    return {
      direction: 'add-rep',
      delta: 0,
      weightDelta: 0,
      repsDelta: 1,
      newReps,
      reason: `All ${total} set${total !== 1 ? 's' : ''} hit goal reps`
    }
  }

  return null
}

export function suggestWarmups(
  workingWeight: number,
  unit: 'imperial' | 'metric',
  repRange: { min: number; max: number } = { min: 8, max: 12 }
): Array<{ percentage: number; weight: number; reps: number }> {
  const increment = unit === 'imperial' ? 2.5 : 1.25
  const round = (w: number) => Math.round(w / increment) * increment
  const reps = Math.round((repRange.min + repRange.max) / 2)
  return [{ percentage: 75, weight: round(workingWeight * 0.75), reps }]
}
