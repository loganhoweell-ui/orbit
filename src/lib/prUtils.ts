import type { CompletedSession } from '../types'

export interface PR {
  exerciseName: string
  maxWeight: number
  achievedAt: string // ISO datetime
}

export function epley(weight: number, reps: number): number {
  return reps <= 1 ? weight : weight * (1 + reps / 30)
}

export function derivePRs(sessions: CompletedSession[]): PR[] {
  const map = new Map<string, { weight: number; date: string }>()
  for (const s of sessions) {
    for (const ex of s.exercises) {
      const done = ex.sets.filter((set) => set.status === 'done')
      if (done.length === 0) continue
      const best = Math.max(...done.map((set) => set.weight))
      const existing = map.get(ex.exerciseName)
      if (!existing || best > existing.weight) {
        map.set(ex.exerciseName, { weight: best, date: s.finishedAt })
      }
    }
  }
  return [...map.entries()]
    .map(([exerciseName, { weight, date }]): PR => ({
      exerciseName,
      maxWeight: weight,
      achievedAt: date,
    }))
    .sort((a, b) => new Date(b.achievedAt).getTime() - new Date(a.achievedAt).getTime())
}

export function derive1RMPRs(sessions: CompletedSession[]): PR[] {
  const map = new Map<string, { weight: number; date: string }>()
  for (const s of sessions) {
    for (const ex of s.exercises) {
      const done = ex.sets.filter((set) => set.status === 'done')
      if (done.length === 0) continue
      const best = Math.max(...done.map((set) => epley(set.weight, set.reps)))
      const existing = map.get(ex.exerciseName)
      if (!existing || best > existing.weight) {
        map.set(ex.exerciseName, { weight: best, date: s.finishedAt })
      }
    }
  }
  return [...map.entries()]
    .map(([exerciseName, { weight, date }]): PR => ({
      exerciseName,
      maxWeight: Math.round(weight * 2) / 2, // round to nearest 0.5
      achievedAt: date,
    }))
    .sort((a, b) => new Date(b.achievedAt).getTime() - new Date(a.achievedAt).getTime())
}
