import type { BadgeId } from '../types'

export interface BadgeDef {
  id: BadgeId
  icon: string
  label: string
  desc: string
}

export const ALL_BADGES: BadgeDef[] = [
  { id: 'first_workout', icon: '🏋️', label: 'First Rep',     desc: 'Complete your first workout' },
  { id: 'streak_7',      icon: '🔥', label: '7-Day Streak',  desc: '7 consecutive days of training' },
  { id: 'streak_30',     icon: '⚡', label: '30-Day Streak', desc: '30 consecutive days of training' },
  { id: 'workouts_100',  icon: '💯', label: 'Century',       desc: '100 workouts logged' },
  { id: 'pr_beast',      icon: '🏆', label: 'PR Beast',      desc: 'Set 5 personal records in one session' },
]
