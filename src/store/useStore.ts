import { create } from 'zustand'
import { storage } from '../lib/storage'
import { computeStreak } from '../lib/streaks'
import { derivePRs } from '../lib/prUtils'
import type {
  AppState,
  Equipment,
  UserProfile,
  WorkoutPlan,
  ActiveSession,
  CompletedSession,
  CustomExercise,
  BodyWeightEntry,
  NutritionEntry,
  PersonalRecord,
  EarnedBadge,
  BadgeId,
} from '../types'

interface SaveSideEffectsResult {
  newPRs: PersonalRecord[]
  newBadges: EarnedBadge[]
}

interface Actions {
  setProfile: (profile: UserProfile) => void
  setEquipmentSetupDone: (v: boolean) => void

  // Equipment
  addEquipment: (eq: Equipment) => void
  updateEquipment: (eq: Equipment) => void
  removeEquipment: (id: string) => void
  setEquipment: (list: Equipment[]) => void

  // Plans
  addPlan: (plan: WorkoutPlan) => void
  updatePlan: (plan: WorkoutPlan) => void
  removePlan: (id: string) => void
  setPlans: (plans: WorkoutPlan[]) => void

  // Custom exercises
  addCustomExercise: (ex: CustomExercise) => void
  removeCustomExercise: (name: string) => void

  // Active session
  setActiveSession: (s: ActiveSession | null) => void
  addCompletedSession: (s: CompletedSession) => void
  removeCompletedSession: (id: string) => void

  // Body weight
  addBodyWeightEntry: (entry: BodyWeightEntry) => void
  removeBodyWeightEntry: (id: string) => void

  // Nutrition
  addNutritionEntry: (entry: NutritionEntry) => void
  removeNutritionEntry: (id: string) => void

  // Session save with side effects (PR detection, streak, badges)
  saveSessionWithSideEffects: (session: CompletedSession) => Promise<SaveSideEffectsResult>

  // Persist
  saveToStore: () => Promise<void>
  loadFromStore: () => Promise<void>
}

type Store = Omit<AppState, 'tokens' | 'sheetId' | 'credentialsLoaded' | 'sync'> & Actions

const ALL_BADGE_IDS: BadgeId[] = [
  'first_workout',
  'streak_7',
  'streak_30',
  'workouts_100',
  'pr_beast',
]

function evaluateBadges(
  workoutLog: CompletedSession[],
  currentStreak: number,
  earnedBadges: EarnedBadge[],
  newPRsCount: number,
): EarnedBadge[] {
  const earnedIds = new Set(earnedBadges.map((b) => b.id))
  const now = new Date().toISOString()
  const newBadges: EarnedBadge[] = []

  const check = (id: BadgeId, condition: boolean) => {
    if (condition && !earnedIds.has(id)) {
      newBadges.push({ id, earnedAt: now })
    }
  }

  check('first_workout', workoutLog.length >= 1)
  check('streak_7', currentStreak >= 7)
  check('streak_30', currentStreak >= 30)
  check('workouts_100', workoutLog.length >= 100)
  check('pr_beast', newPRsCount >= 5)

  return newBadges
}

export const useStore = create<Store>((set, get) => ({
  profile: null,
  equipment: [],
  plans: [],
  customExercises: [],
  equipmentSetupDone: false,
  activeSession: null,
  workoutLog: [],
  bodyWeightLog: [],
  nutritionLog: [],
  personalRecords: [],
  earnedBadges: [],
  currentStreak: 0,
  longestStreak: 0,

  setProfile: (profile) => set({ profile }),
  setEquipmentSetupDone: (v) => set({ equipmentSetupDone: v }),

  addEquipment: (eq) => set((s) => ({ equipment: [...s.equipment, eq] })),
  updateEquipment: (eq) =>
    set((s) => ({ equipment: s.equipment.map((e) => (e.id === eq.id ? eq : e)) })),
  removeEquipment: (id) => set((s) => ({ equipment: s.equipment.filter((e) => e.id !== id) })),
  setEquipment: (list) => set({ equipment: list }),

  addPlan: (plan) => set((s) => ({ plans: [...s.plans, plan] })),
  updatePlan: (plan) =>
    set((s) => ({ plans: s.plans.map((p) => (p.id === plan.id ? plan : p)) })),
  removePlan: (id) => set((s) => ({ plans: s.plans.filter((p) => p.id !== id) })),
  setPlans: (plans) => set({ plans }),

  addCustomExercise: (ex) =>
    set((s) => ({
      customExercises: s.customExercises.find((e) => e.name === ex.name)
        ? s.customExercises
        : [...s.customExercises, ex]
    })),
  removeCustomExercise: (name) =>
    set((s) => ({ customExercises: s.customExercises.filter((e) => e.name !== name) })),

  setActiveSession: (s) => set({ activeSession: s }),
  addCompletedSession: (s) => set((state) => ({ workoutLog: [s, ...state.workoutLog] })),
  removeCompletedSession: (id) =>
    set((state) => ({ workoutLog: state.workoutLog.filter((s) => s.id !== id) })),

  addBodyWeightEntry: (entry) =>
    set((s) => ({ bodyWeightLog: [entry, ...s.bodyWeightLog] })),
  removeBodyWeightEntry: (id) =>
    set((s) => ({ bodyWeightLog: s.bodyWeightLog.filter((e) => e.id !== id) })),

  addNutritionEntry: (entry) =>
    set((s) => ({ nutritionLog: [entry, ...s.nutritionLog] })),
  removeNutritionEntry: (id) =>
    set((s) => ({ nutritionLog: s.nutritionLog.filter((e) => e.id !== id) })),

  saveSessionWithSideEffects: async (session) => {
    const state = get()

    // 1. Append session
    const newLog = [session, ...state.workoutLog]

    // 2. Recompute PRs
    const derivedPRs = derivePRs(newLog)
    const newPRs: PersonalRecord[] = []
    const oldPRMap = new Map(state.personalRecords.map((pr) => [pr.exerciseName, pr.maxWeight]))

    const personalRecords: PersonalRecord[] = derivedPRs.map((pr) => {
      const oldMax = oldPRMap.get(pr.exerciseName)
      if (oldMax === undefined || pr.maxWeight > oldMax) {
        newPRs.push({
          exerciseName: pr.exerciseName,
          maxWeight: pr.maxWeight,
          achievedAt: pr.achievedAt,
          sessionId: session.id,
        })
      }
      return {
        exerciseName: pr.exerciseName,
        maxWeight: pr.maxWeight,
        achievedAt: pr.achievedAt,
        sessionId: session.id,
      }
    })

    // 3. Recompute streak
    const { current: currentStreak, longest: longestStreak } = computeStreak(newLog)

    // 4. Evaluate badges
    const newBadges = evaluateBadges(newLog, currentStreak, state.earnedBadges, newPRs.length)
    const earnedBadges = [...state.earnedBadges, ...newBadges]

    // 5. Commit state
    set({ workoutLog: newLog, personalRecords, currentStreak, longestStreak, earnedBadges })

    // 6. Persist
    await get().saveToStore()

    return { newPRs, newBadges }
  },

  saveToStore: async () => {
    const {
      profile, equipment, plans, equipmentSetupDone, workoutLog, customExercises,
      bodyWeightLog, nutritionLog, personalRecords, earnedBadges, currentStreak, longestStreak,
    } = get()
    await storage.set('profile', profile)
    await storage.set('equipment', equipment)
    await storage.set('plans', plans)
    await storage.set('equipmentSetupDone', equipmentSetupDone)
    await storage.set('workoutLog', workoutLog)
    await storage.set('customExercises', customExercises)
    await storage.set('bodyWeightLog', bodyWeightLog)
    await storage.set('nutritionLog', nutritionLog)
    await storage.set('personalRecords', personalRecords)
    await storage.set('earnedBadges', earnedBadges)
    await storage.set('currentStreak', currentStreak)
    await storage.set('longestStreak', longestStreak)
  },

  loadFromStore: async () => {
    const profile = ((await storage.get('profile')) as UserProfile | null) ?? null
    const equipment = ((await storage.get('equipment')) as Equipment[]) ?? []
    const plans = ((await storage.get('plans')) as WorkoutPlan[]) ?? []
    const equipmentSetupDone = ((await storage.get('equipmentSetupDone')) as boolean) ?? false
    const workoutLog = ((await storage.get('workoutLog')) as CompletedSession[]) ?? []
    const customExercises = ((await storage.get('customExercises')) as CustomExercise[]) ?? []
    const bodyWeightLog = ((await storage.get('bodyWeightLog')) as BodyWeightEntry[]) ?? []
    const nutritionLog = ((await storage.get('nutritionLog')) as NutritionEntry[]) ?? []
    const personalRecords = ((await storage.get('personalRecords')) as PersonalRecord[]) ?? []
    const earnedBadges = ((await storage.get('earnedBadges')) as EarnedBadge[]) ?? []
    const currentStreak = ((await storage.get('currentStreak')) as number) ?? 0
    const longestStreak = ((await storage.get('longestStreak')) as number) ?? 0
    set({
      profile, equipment, plans, equipmentSetupDone, workoutLog, customExercises,
      bodyWeightLog, nutritionLog, personalRecords, earnedBadges, currentStreak, longestStreak,
    })
  }
}))

// Export ALL_BADGE_IDS for use in other files
export { ALL_BADGE_IDS }
