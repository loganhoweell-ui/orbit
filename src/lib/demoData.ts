import type { CompletedSession } from '../types'
import { nanoid } from './nanoid'

export const DEMO_SENTINEL = '__demo__'
export const isDemoSession = (s: CompletedSession): boolean => s.notes === DEMO_SENTINEL

// ── Exercise definitions ───────────────────────────────────────────────────

interface DemoExercise {
  name: string
  baseWeight: number   // starting weight
  increment: number    // per-progression step
}

function exercises(unit: 'imperial' | 'metric'): DemoExercise[] {
  const lb = unit === 'imperial'
  return [
    { name: 'Barbell Squat',    baseWeight: lb ? 135 : 60,   increment: lb ? 5   : 2.5  },
    { name: 'Bench Press',      baseWeight: lb ? 95  : 42.5, increment: lb ? 2.5 : 1.25 },
    { name: 'Deadlift',         baseWeight: lb ? 155 : 70,   increment: lb ? 5   : 2.5  },
    { name: 'Overhead Press',   baseWeight: lb ? 65  : 30,   increment: lb ? 2.5 : 1.25 },
    { name: 'Barbell Row',      baseWeight: lb ? 95  : 42.5, increment: lb ? 2.5 : 1.25 },
    { name: 'Dumbbell Curl',    baseWeight: lb ? 25  : 12,   increment: lb ? 2.5 : 1.25 },
    { name: 'Tricep Pushdown',  baseWeight: lb ? 40  : 18,   increment: lb ? 2.5 : 1.25 },
    { name: 'Lat Pulldown',     baseWeight: lb ? 70  : 32,   increment: lb ? 5   : 2.5  },
    { name: 'Leg Press',        baseWeight: lb ? 180 : 80,   increment: lb ? 10  : 5    },
    { name: 'Cable Row',        baseWeight: lb ? 60  : 27.5, increment: lb ? 5   : 2.5  },
  ]
}

// Three rotating workout slots
const WORKOUT_TEMPLATES = [
  { name: 'Push',  exIndexes: [1, 3, 6] },   // Bench, OHP, Tricep
  { name: 'Pull',  exIndexes: [4, 7, 5, 9] }, // Row, Lat, Curl, Cable Row
  { name: 'Legs',  exIndexes: [0, 2, 8] },    // Squat, Deadlift, Leg Press
]

// ── Progression curve ─────────────────────────────────────────────────────
//
// 52 weeks divided into 4 phases:
//   Wk  1-12  → linear gains every session
//   Wk 13-24  → slower (every other session), one 4-week plateau wk 18-21
//   Wk 25-36  → regression (deload wk 25, setback wk 27-30, recovery wk 31-36)
//   Wk 37-52  → solid gains, PRs set near end

function progressionMultiplier(week: number): number {
  if (week <= 12) return 1           // fast gains
  if (week <= 17) return 0.5         // slower
  if (week <= 21) return 0           // plateau
  if (week <= 24) return 0.5         // recovering pre-regression
  if (week === 25) return -3         // deload: big drop
  if (week <= 30) return -0.5        // regression / injury
  if (week <= 33) return 0.3         // recovery
  if (week <= 36) return 0.7         // ramping back
  if (week <= 44) return 1           // strong gains
  return 1.5                         // peak — PRs in final stretch
}

// ── Seeded PRNG (deterministic so re-running gives same data) ────────────

function seededRand(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return (s >>> 0) / 0xffffffff
  }
}

// ── Main generator ────────────────────────────────────────────────────────

export function generateDemoSessions(unit: 'imperial' | 'metric'): CompletedSession[] {
  const rand = seededRand(0xdeadbeef)
  const exDefs = exercises(unit)
  const sessions: CompletedSession[] = []

  const now = Date.now()
  const yearMs = 365 * 24 * 60 * 60 * 1000
  const startMs = now - yearMs

  // Current weight multiplier per exercise, tracked across all sessions
  const currentWeights = exDefs.map((e) => e.baseWeight)

  let workoutRotation = 0    // cycles through WORKOUT_TEMPLATES
  let sessionsThisWeek = 0
  let lastWeek = -1

  // Walk day by day, emit sessions on Mon / Wed / Fri (with ±6h time jitter)
  for (let dayOffset = 0; dayOffset < 365; dayOffset++) {
    const dayMs = startMs + dayOffset * 86_400_000
    const d = new Date(dayMs)
    const dow = d.getDay() // 0 = Sun, 1 = Mon … 6 = Sat
    const weekNumber = Math.floor(dayOffset / 7)

    // Reset per-week counter
    if (weekNumber !== lastWeek) {
      sessionsThisWeek = 0
      lastWeek = weekNumber
    }

    // Only train Mon / Wed / Fri; cap at 3 sessions/week
    if (dow !== 1 && dow !== 3 && dow !== 5) continue
    if (sessionsThisWeek >= 3) continue

    // Deload weeks (every 4th, starting at week 4): 2 sessions max, reduced volume
    const isDeload = weekNumber % 4 === 3
    if (isDeload && sessionsThisWeek >= 2) continue

    // Missed session probability: 10% normal, 40% deload
    const skipProb = isDeload ? 0.4 : 0.1
    if (rand() < skipProb) continue

    // Apply weekly progression to all exercises once at the start of each week
    if (dow === 1) {
      const mult = progressionMultiplier(weekNumber)
      exDefs.forEach((ex, i) => {
        if (mult !== 0) {
          const delta = ex.increment * mult
          currentWeights[i] = Math.max(ex.baseWeight * 0.6, Math.round((currentWeights[i] + delta) * 4) / 4)
        }
      })
    }

    const template = WORKOUT_TEMPLATES[workoutRotation % 3]
    workoutRotation++
    sessionsThisWeek++

    // Session time: 6 AM–8 PM with random jitter
    const sessionHour = 6 + Math.floor(rand() * 14)
    const sessionMin = Math.floor(rand() * 60)
    const sessionStartMs = new Date(dayMs).setHours(sessionHour, sessionMin, 0, 0)
    const durationSeconds = Math.round(2400 + rand() * 2400) // 40–80 min

    const deloadFactor = isDeload ? 0.8 : 1

    const exerciseData = template.exIndexes.map((exIdx) => {
      const def = exDefs[exIdx]
      const baseW = currentWeights[exIdx] * deloadFactor
      // Round to nearest increment
      const roundedW = Math.round(baseW / def.increment) * def.increment

      const sets = Array.from({ length: isDeload ? 2 : 3 }).map((_, setIdx) => {
        // Very slight weight variation per set (fatigue)
        const w = setIdx === 0 ? roundedW : Math.max(def.baseWeight * 0.5, roundedW - def.increment * setIdx * 0.5)
        const finalW = Math.round(w / def.increment) * def.increment
        const reps = 6 + Math.floor(rand() * 5) // 6–10

        // Status: 85% done, 10% failed, 5% skipped
        const r = rand()
        const status = r > 0.15 ? 'done' : r > 0.05 ? 'failed' : 'skipped'

        return { weight: finalW, reps, status } as { weight: number; reps: number; status: 'done' | 'skipped' | 'failed' }
      })

      return {
        exerciseId: `demo-${exIdx}`,
        exerciseName: def.name,
        sets,
      }
    })

    const startedAt = new Date(sessionStartMs).toISOString()
    const finishedAt = new Date(sessionStartMs + durationSeconds * 1000).toISOString()

    sessions.push({
      id: nanoid(),
      planId: 'demo-plan',
      workoutId: `demo-workout-${template.name.toLowerCase()}`,
      planName: 'Demo Plan',
      workoutName: template.name,
      unit,
      startedAt,
      finishedAt,
      durationSeconds,
      exercises: exerciseData,
      notes: DEMO_SENTINEL,
    })
  }

  return sessions
}
