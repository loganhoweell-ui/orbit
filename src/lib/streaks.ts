import type { CompletedSession } from '../types'

export function computeStreak(log: CompletedSession[]): { current: number; longest: number } {
  if (log.length === 0) return { current: 0, longest: 0 }

  // Extract unique calendar dates (YYYY-MM-DD) sorted descending
  const dateSet = new Set(log.map((s) => s.finishedAt.split('T')[0]))
  const dates = [...dateSet].sort((a, b) => (a < b ? 1 : -1))

  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().split('T')[0]

  // Compute current streak — must include today or yesterday to be "live"
  let current = 0
  if (dates[0] === today || dates[0] === yesterday) {
    let prev = dates[0]
    current = 1
    for (let i = 1; i < dates.length; i++) {
      const expected = new Date(new Date(prev).getTime() - 86_400_000).toISOString().split('T')[0]
      if (dates[i] === expected) {
        current++
        prev = dates[i]
      } else {
        break
      }
    }
  }

  // Compute longest streak
  let longest = 0
  let run = 1
  for (let i = 1; i < dates.length; i++) {
    const expected = new Date(new Date(dates[i - 1]).getTime() - 86_400_000).toISOString().split('T')[0]
    if (dates[i] === expected) {
      run++
    } else {
      if (run > longest) longest = run
      run = 1
    }
  }
  if (run > longest) longest = run

  return { current, longest }
}
