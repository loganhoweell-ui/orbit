import type { CompletedSession } from '../types'
import { nanoid } from './nanoid'

// ── Expected CSV format ────────────────────────────────────────────────────
//
// Required columns (case-insensitive, any order):
//   date       — ISO date or any JS-parseable date  e.g. 2024-01-15
//   exercise   — exercise name                       e.g. Bench Press
//   weight     — numeric, in the unit column's unit  e.g. 135
//   reps       — integer                             e.g. 8
//
// Optional columns:
//   workout    — session/workout name (rows with same date+workout → one session)
//                default: "Imported Workout"
//   set        — integer set number (used for ordering; inferred if absent)
//   unit       — "lbs" or "kg"  (per-row; default: user's profile unit)
//   status     — "done" | "failed" | "skipped"  (default: "done")
//
// Rows with the same date + workout are grouped into one CompletedSession.
// Rows with the same date + workout + exercise are grouped into one exercise entry.
//
// Example:
//   date,workout,exercise,set,weight,reps,unit
//   2024-01-15,Push,Bench Press,1,135,8,lbs
//   2024-01-15,Push,Bench Press,2,135,8,lbs
//   2024-01-15,Push,Overhead Press,1,85,10,lbs
//   2024-01-17,Pull,Barbell Row,1,115,8,lbs

export interface CsvImportResult {
  sessions: CompletedSession[]
  warnings: string[]
  skippedRows: number
  totalRows: number
}

// ── CSV tokeniser (handles quoted fields with commas) ────────────────────

function parseCsvLine(line: string): string[] {
  const fields: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++ }
      else inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  fields.push(current.trim())
  return fields
}

// ── Column normaliser — maps common aliases to our canonical names ────────

const COLUMN_ALIASES: Record<string, string> = {
  // date variants
  date: 'date', day: 'date', datetime: 'date', timestamp: 'date',
  start_time: 'date', 'workout date': 'date',
  // workout/session name
  workout: 'workout', 'workout name': 'workout', session: 'workout',
  'session name': 'workout', title: 'workout',
  // exercise name
  exercise: 'exercise', 'exercise name': 'exercise', 'exercise title': 'exercise',
  movement: 'exercise', lift: 'exercise',
  // set number
  set: 'set', 'set order': 'set', 'set number': 'set', setnumber: 'set',
  set_order: 'set',
  // weight
  weight: 'weight', 'weight (lbs)': 'weight', 'weight (kg)': 'weight',
  weight_lbs: 'weight', weight_kg: 'weight', load: 'weight',
  // reps
  reps: 'reps', repetitions: 'reps', rep_count: 'reps',
  // unit
  unit: 'unit', units: 'unit',
  // status
  status: 'status',
}

function normaliseHeader(h: string): string {
  return (COLUMN_ALIASES[h.toLowerCase().replace(/_/g, ' ')] ?? h.toLowerCase())
}

// ── Date normaliser ───────────────────────────────────────────────────────

function parseDate(raw: string): Date | null {
  if (!raw) return null
  // Try ISO first (most common)
  const d = new Date(raw)
  if (!isNaN(d.getTime())) return d
  // Try DD/MM/YYYY
  const dmy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (dmy) return new Date(`${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`)
  return null
}

// ── Main parser ───────────────────────────────────────────────────────────

export function parseCsvHistory(
  csvText: string,
  defaultUnit: 'imperial' | 'metric'
): CsvImportResult {
  const warnings: string[] = []
  let skippedRows = 0

  // Split into non-empty lines, strip BOM
  const raw = csvText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const lines = raw.split('\n').filter((l) => l.trim())

  if (lines.length < 2) {
    return { sessions: [], warnings: ['File appears empty or has no data rows.'], skippedRows: 0, totalRows: 0 }
  }

  const headerFields = parseCsvLine(lines[0]).map(normaliseHeader)
  const totalRows = lines.length - 1

  // Validate required columns
  const required = ['date', 'exercise', 'weight', 'reps']
  const missing = required.filter((r) => !headerFields.includes(r))
  if (missing.length > 0) {
    return {
      sessions: [],
      warnings: [`Missing required column(s): ${missing.join(', ')}. Check the format guide.`],
      skippedRows: totalRows,
      totalRows,
    }
  }

  // Index of each column
  const col = (name: string) => headerFields.indexOf(name)

  // ── Parsed rows ──────────────────────────────────────────────────────────

  interface ParsedRow {
    dateKey: string           // YYYY-MM-DD for grouping
    dateObj: Date
    workout: string
    exercise: string
    set: number
    weight: number
    reps: number
    unit: 'imperial' | 'metric'
    status: 'done' | 'skipped' | 'failed'
  }

  const rows: ParsedRow[] = []
  const exerciseSetCounters = new Map<string, number>() // "dateKey|workout|exercise" → count

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    const fields = parseCsvLine(line)
    const get = (name: string) => fields[col(name)]?.trim() ?? ''

    const rawDate = get('date')
    const rawWeight = get('weight')
    const rawReps = get('reps')
    const rawExercise = get('exercise')

    // Parse date
    const dateObj = parseDate(rawDate)
    if (!dateObj) {
      warnings.push(`Row ${i + 1}: unrecognised date "${rawDate}" — skipped`)
      skippedRows++
      continue
    }

    // Parse weight
    const weight = parseFloat(rawWeight)
    if (isNaN(weight) || weight < 0) {
      warnings.push(`Row ${i + 1}: invalid weight "${rawWeight}" — skipped`)
      skippedRows++
      continue
    }

    // Parse reps
    const reps = parseInt(rawReps, 10)
    if (isNaN(reps) || reps < 0) {
      warnings.push(`Row ${i + 1}: invalid reps "${rawReps}" — skipped`)
      skippedRows++
      continue
    }

    // Exercise name
    if (!rawExercise) {
      warnings.push(`Row ${i + 1}: empty exercise name — skipped`)
      skippedRows++
      continue
    }

    // Optional fields
    const workout = get('workout') || 'Imported Workout'
    const dateKey = dateObj.toISOString().slice(0, 10)
    const counterKey = `${dateKey}|${workout}|${rawExercise}`
    const inferredSet = (exerciseSetCounters.get(counterKey) ?? 0) + 1
    exerciseSetCounters.set(counterKey, inferredSet)

    const rawSet = col('set') >= 0 ? parseInt(get('set'), 10) : NaN
    const setNum = isNaN(rawSet) ? inferredSet : rawSet

    // Unit: per-row override, or fallback to column header hint, or default
    let rowUnit = defaultUnit
    if (col('unit') >= 0) {
      const u = get('unit').toLowerCase()
      if (u === 'kg' || u === 'metric') rowUnit = 'metric'
      else if (u === 'lbs' || u === 'lb' || u === 'imperial') rowUnit = 'imperial'
    }

    // Also detect unit from weight column header (e.g. "weight (lbs)")
    const weightHeader = headerFields[col('weight')] ?? ''
    if (weightHeader.includes('kg')) rowUnit = 'metric'
    else if (weightHeader.includes('lbs') || weightHeader.includes('lb')) rowUnit = 'imperial'

    // Status
    let status: ParsedRow['status'] = 'done'
    if (col('status') >= 0) {
      const s = get('status').toLowerCase()
      if (s === 'failed') status = 'failed'
      else if (s === 'skipped') status = 'skipped'
    }

    rows.push({ dateKey, dateObj, workout, exercise: rawExercise, set: setNum, weight, reps, unit: rowUnit, status })
  }

  if (rows.length === 0) {
    return { sessions: [], warnings: [...warnings, 'No valid rows found.'], skippedRows, totalRows }
  }

  // ── Group rows → sessions ────────────────────────────────────────────────
  //
  // Key: dateKey + workout name
  // Within each session, further group by exercise name

  type SessionKey = string

  const sessionMap = new Map<SessionKey, {
    dateObj: Date
    workout: string
    unit: 'imperial' | 'metric'
    exercises: Map<string, Array<{ set: number; weight: number; reps: number; status: 'done' | 'skipped' | 'failed' }>>
  }>()

  for (const row of rows) {
    const key: SessionKey = `${row.dateKey}||${row.workout}`
    let session = sessionMap.get(key)
    if (!session) {
      session = { dateObj: row.dateObj, workout: row.workout, unit: row.unit, exercises: new Map() }
      sessionMap.set(key, session)
    }
    let sets = session.exercises.get(row.exercise)
    if (!sets) { sets = []; session.exercises.set(row.exercise, sets) }
    sets.push({ set: row.set, weight: row.weight, reps: row.reps, status: row.status })
  }

  // ── Build CompletedSession objects ───────────────────────────────────────

  const sessions: CompletedSession[] = []

  for (const { dateObj, workout, unit, exercises } of sessionMap.values()) {
    const startMs = dateObj.setHours(9, 0, 0, 0)
    const durationSeconds = 3000 + Math.floor(Math.random() * 1800) // 50–80 min placeholder

    const exerciseEntries = [...exercises.entries()].map(([exerciseName, sets]) => ({
      exerciseId: `imported-${exerciseName.replace(/\s+/g, '-').toLowerCase()}`,
      exerciseName,
      sets: sets
        .sort((a, b) => a.set - b.set)
        .map(({ weight, reps, status }) => ({ weight, reps, status })),
    }))

    sessions.push({
      id: nanoid(),
      planId: 'imported',
      workoutId: `imported-${workout.replace(/\s+/g, '-').toLowerCase()}`,
      planName: 'Imported',
      workoutName: workout,
      unit,
      startedAt: new Date(startMs).toISOString(),
      finishedAt: new Date(startMs + durationSeconds * 1000).toISOString(),
      durationSeconds,
      exercises: exerciseEntries,
      notes: '',
    })
  }

  // Sort sessions chronologically
  sessions.sort((a, b) => new Date(a.finishedAt).getTime() - new Date(b.finishedAt).getTime())

  return { sessions, warnings, skippedRows, totalRows }
}
