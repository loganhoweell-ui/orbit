export interface UserProfile {
  name: string
  unit: 'imperial' | 'metric'
  repRange: { min: number; max: number }
  defaultSets: number
  restDuration?: number // seconds, default 90
}

export interface PlateCount {
  weight: number
  count: number
}

export interface Equipment {
  id: string
  name: string // max 20 chars
  type: 'selectorized' | 'plates'
  // Selectorized
  weights?: number[]
  // Plates
  barWeight?: number
  availablePlates?: PlateCount[]
}

export interface WarmupSet {
  percentage: number
  reps: number
  weight?: number // calculated from working weight
}

export interface PlannedExercise {
  id: string
  exerciseName: string
  equipmentId: string
  equipmentName?: string
  equipmentType?: 'selectorized' | 'plates'
  warmupSets: WarmupSet[]
  workingWeight: number
  workingReps: number
  sets: number
}

export interface Workout {
  id: string
  name: string
  exercises: PlannedExercise[]
}

export interface WorkoutPlan {
  id: string
  name: string // max 20 chars
  unit: 'imperial' | 'metric'
  repRange: { min: number; max: number }
  defaultSets: number
  workouts: Workout[]
  createdAt: string
  updatedAt: string
}

// ── Live workout session ──────────────────────────────────────────────────

export interface ActiveSet {
  planned: { weight: number; reps: number }
  weight: number   // editable actual (pre-filled from planned)
  reps: number     // editable actual (pre-filled from planned)
  status: 'pending' | 'done' | 'skipped' | 'failed'
  isWarmup?: boolean
}

export interface ActiveExercise {
  exerciseId: string
  exerciseName: string
  equipmentId: string
  equipmentName: string
  warmupSets: WarmupSet[]
  plannedWeight: number
  plannedReps: number
  sets: ActiveSet[]
}

export interface ActiveSession {
  id: string
  planId: string
  workoutId: string
  planName: string
  workoutName: string
  unit: 'imperial' | 'metric'
  repRange: { min: number; max: number }
  startedAt: string
  exercises: ActiveExercise[]
}

export interface CompletedSession {
  id: string
  planId: string
  workoutId: string
  planName: string
  workoutName: string
  unit: 'imperial' | 'metric'  // unit system used during this session
  startedAt: string
  finishedAt: string
  durationSeconds: number
  exercises: {
    exerciseId: string
    exerciseName: string
    sets: { weight: number; reps: number; status: 'done' | 'skipped' | 'failed' }[]
  }[]
  notes: string
}

export interface CustomExercise {
  name: string
  category: string  // user-defined, default 'Custom'
  muscles: string[]
}

// ── Body weight ───────────────────────────────────────────────────────────

export interface BodyWeightEntry {
  id: string
  date: string   // YYYY-MM-DD
  weight: number // in user's unit
}

// ── Nutrition ─────────────────────────────────────────────────────────────

export interface NutritionEntry {
  id: string
  date: string   // YYYY-MM-DD
  mealName: string
  calories: number
  protein: number // grams
  carbs: number   // grams
  fat: number     // grams
}

// ── Personal records ──────────────────────────────────────────────────────

export interface PersonalRecord {
  exerciseName: string
  maxWeight: number
  achievedAt: string // ISO datetime
  sessionId: string
}

// ── Badges ────────────────────────────────────────────────────────────────

export type BadgeId =
  | 'first_workout'
  | 'streak_7'
  | 'streak_30'
  | 'workouts_100'
  | 'pr_beast'

export interface EarnedBadge {
  id: BadgeId
  earnedAt: string // ISO datetime
}

export interface AppState {
  profile: UserProfile | null
  equipment: Equipment[]
  plans: WorkoutPlan[]
  customExercises: CustomExercise[]
  equipmentSetupDone: boolean
  activeSession: ActiveSession | null
  workoutLog: CompletedSession[]
  bodyWeightLog: BodyWeightEntry[]
  nutritionLog: NutritionEntry[]
  personalRecords: PersonalRecord[]
  earnedBadges: EarnedBadge[]
  currentStreak: number
  longestStreak: number
}
