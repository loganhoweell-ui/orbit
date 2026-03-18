import type { WorkoutPlan } from '../types'

// ── Payload format ────────────────────────────────────────────────────────
// v1: exercises were plain strings
// v2: exercises are objects with name, reps, sets, and optionally weight

export interface QRExerciseV2 {
  n: string                     // exercise name
  r: number                     // working reps
  s: number                     // sets
  w?: number                    // working weight (omitted if 0)
  wu?: Array<[number, number]>  // warmup sets: [percentage, reps] pairs
}

export interface QRWorkoutV2 {
  n: string           // workout name
  e: QRExerciseV2[]  // exercises
}

export interface QRPayload {
  v: number
  n: string            // plan name
  u?: string           // unit: 'i' = imperial, 'm' = metric
  rr?: [number, number] // rep range [min, max]
  ds?: number          // default sets
  w: Array<{ n: string; e: string[] | QRExerciseV2[] }>
}

// Absolute QR capacity at ECC L, version 40, binary mode
export const QR_CAPACITY_BYTES = 2953

export function encodePlan(plan: WorkoutPlan): string {
  const payload: QRPayload = {
    v: 2,
    n: plan.name.slice(0, 20),
    u: plan.unit === 'imperial' ? 'i' : 'm',
    rr: [plan.repRange.min, plan.repRange.max],
    ds: plan.defaultSets,
    w: plan.workouts.map((w) => ({
      n: w.name.slice(0, 20),
      e: w.exercises.map((ex): QRExerciseV2 => {
        const entry: QRExerciseV2 = {
          n: ex.exerciseName,
          r: ex.workingReps,
          s: ex.sets
        }
        if (ex.workingWeight > 0) entry.w = ex.workingWeight
        if (ex.warmupSets?.length) {
          entry.wu = ex.warmupSets.map((wu) => [wu.percentage, wu.reps])
        }
        return entry
      })
    }))
  }
  return JSON.stringify(payload)
}

export function decodePlan(raw: string): QRPayload | null {
  try {
    const parsed = JSON.parse(raw)
    if (!parsed.n || !Array.isArray(parsed.w)) return null
    if (parsed.v !== 1 && parsed.v !== 2) return null
    return parsed as QRPayload
  } catch {
    return null
  }
}
