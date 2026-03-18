import { useState, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import {
  ArrowLeft, ChevronDown, ChevronUp, Trash2, Dumbbell,
  FlaskConical, Trash, TrendingUp, Trophy, Upload
} from 'lucide-react'
import UndoToast from '../components/UndoToast'
import VolumeChart from '../components/VolumeChart'
import FrequencyHeatmap from '../components/FrequencyHeatmap'
import ExerciseProgressChart from '../components/ExerciseProgressChart'
import HistoryImport from '../components/HistoryImport'
import { generateDemoSessions, isDemoSession, DEMO_SENTINEL } from '../lib/demoData'
import { derivePRs, derive1RMPRs } from '../lib/prUtils'
import type { CompletedSession } from '../types'

// ── Time range ─────────────────────────────────────────────────────────────

type Range = '1m' | '3m' | '6m' | '1y' | 'all'

const RANGE_OPTIONS: { id: Range; label: string; days: number }[] = [
  { id: '1m',  label: '1M',  days: 30   },
  { id: '3m',  label: '3M',  days: 90   },
  { id: '6m',  label: '6M',  days: 182  },
  { id: '1y',  label: '1Y',  days: 365  },
  { id: 'all', label: 'All', days: Infinity },
]

function cutoffMs(range: Range): number {
  const opt = RANGE_OPTIONS.find((r) => r.id === range)!
  if (opt.days === Infinity) return 0
  return Date.now() - opt.days * 86_400_000
}

// ── Helpers ────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  })
}

function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m === 0) return `${s}s`
  if (s === 0) return `${m}m`
  return `${m}m ${s}s`
}

function calcVolume(session: CompletedSession): number {
  return session.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.status === 'done').reduce((a, b) => a + b.weight * b.reps, 0),
    0
  )
}

function fmtVol(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k`
  return `${Math.round(n)}`
}

// Deterministic color from a string
function nameColor(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) & 0xffffffff
  const hue = Math.abs(hash) % 360
  return `hsl(${hue}, 60%, 50%)`
}

// ── Derived stats ─────────────────────────────────────────────────────────

interface Stats {
  sessionCount: number
  totalVolume: number
  avgDurationSeconds: number
  completionPct: number
}

function deriveStats(sessions: CompletedSession[]): Stats {
  if (sessions.length === 0) {
    return { sessionCount: 0, totalVolume: 0, avgDurationSeconds: 0, completionPct: 0 }
  }
  let totalVolume = 0
  let totalDone = 0
  let totalSets = 0
  let totalDuration = 0
  for (const s of sessions) {
    totalVolume += calcVolume(s)
    totalDuration += s.durationSeconds
    for (const ex of s.exercises) {
      totalSets += ex.sets.length
      totalDone += ex.sets.filter((set) => set.status === 'done').length
    }
  }
  return {
    sessionCount: sessions.length,
    totalVolume,
    avgDurationSeconds: Math.round(totalDuration / sessions.length),
    completionPct: totalSets > 0 ? Math.round((totalDone / totalSets) * 100) : 0,
  }
}

interface TopExercise {
  name: string
  volume: number
  sessions: number
}

function deriveTopExercises(sessions: CompletedSession[]): TopExercise[] {
  const map = new Map<string, { volume: number; sessions: Set<string> }>()
  for (const s of sessions) {
    for (const ex of s.exercises) {
      const vol = ex.sets.filter((set) => set.status === 'done').reduce((a, b) => a + b.weight * b.reps, 0)
      const existing = map.get(ex.exerciseName)
      if (existing) {
        existing.volume += vol
        existing.sessions.add(s.id)
      } else {
        map.set(ex.exerciseName, { volume: vol, sessions: new Set([s.id]) })
      }
    }
  }
  return [...map.entries()]
    .map(([name, { volume, sessions }]) => ({ name, volume, sessions: sessions.size }))
    .sort((a, b) => b.volume - a.volume)
}

// ── Stat tile ─────────────────────────────────────────────────────────────

function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-gray-800 border border-gray-700/60 px-4 py-3 flex flex-col gap-0.5">
      <p className="text-[11px] text-gray-500 uppercase tracking-wide font-medium">{label}</p>
      <p className="text-xl font-bold text-white leading-tight">{value}</p>
      {sub && <p className="text-[11px] text-gray-600">{sub}</p>}
    </div>
  )
}

// ── Completion ring ───────────────────────────────────────────────────────

function CompletionRing({ pct }: { pct: number }) {
  const r = 18
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ
  return (
    <div className="rounded-2xl bg-gray-800 border border-gray-700/60 px-4 py-3 flex items-center gap-3">
      <div className="flex flex-col gap-0.5 flex-1 min-w-0">
        <p className="text-[11px] text-gray-500 uppercase tracking-wide font-medium">Completion</p>
        <p className="text-xl font-bold text-white leading-tight">{pct}%</p>
        <p className="text-[11px] text-gray-600">of planned sets done</p>
      </div>
      <svg width={44} height={44} className="flex-shrink-0 -rotate-90">
        <circle cx={22} cy={22} r={r} fill="none" stroke="#374151" strokeWidth={4} />
        <circle
          cx={22} cy={22} r={r}
          fill="none"
          stroke={pct >= 90 ? '#22c55e' : pct >= 70 ? '#f59e0b' : '#ef4444'}
          strokeWidth={4}
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

// ── Demo confirm modal ────────────────────────────────────────────────────

function DemoModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onCancel}>
      <div
        className="bg-gray-800 rounded-2xl border border-gray-700 w-full max-w-sm shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-900/40 border border-brand-700/40 flex items-center justify-center flex-shrink-0">
            <FlaskConical className="w-5 h-5 text-brand-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Seed Demo Data?</h3>
            <p className="text-xs text-gray-500 mt-0.5">~200 sessions over 365 days</p>
          </div>
        </div>
        <p className="text-sm text-gray-400">
          This adds realistic workout sessions with progressive overload spread across the last year.
          Your real data is unaffected. Demo sessions can be cleared at any time.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="btn-ghost flex-1">Cancel</button>
          <button onClick={onConfirm} className="btn-primary flex-1">Seed 1 year</button>
        </div>
      </div>
    </div>
  )
}

// ── Main screen ───────────────────────────────────────────────────────────

export default function WorkoutHistory() {
  const navigate = useNavigate()
  const { workoutLog, profile, removeCompletedSession, addCompletedSession, saveToStore } = useStore()

  const unit = profile?.unit ?? 'imperial'
  const unitLabel = unit === 'imperial' ? 'lbs' : 'kg'

  const [range, setRange] = useState<Range>('3m')
  const [show1RM, setShow1RM] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [undoToast, setUndoToast] = useState<{ session: CompletedSession; message: string } | null>(null)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [showDemoModal, setShowDemoModal] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [prChart, setPrChart] = useState<{ name: string; weight: number } | null>(null)

  // ── Derived data (all memoised) ─────────────────────────────────────────

  const allSorted = useMemo(
    () => [...workoutLog].sort((a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime()),
    [workoutLog]
  )

  const hasDemoData = useMemo(() => workoutLog.some(isDemoSession), [workoutLog])

  const filtered = useMemo(() => {
    const cutoff = cutoffMs(range)
    return allSorted.filter((s) => new Date(s.finishedAt).getTime() >= cutoff)
  }, [allSorted, range])

  const stats   = useMemo(() => deriveStats(filtered),    [filtered])
  const prs     = useMemo(() => derivePRs(filtered),     [filtered])
  const prs1rm  = useMemo(() => derive1RMPRs(filtered),  [filtered])
  const displayPRs = show1RM ? prs1rm : prs
  const topEx  = useMemo(() => deriveTopExercises(filtered), [filtered])
  const maxTopVol = topEx.length > 0 ? topEx[0].volume : 1

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleDelete = useCallback((session: CompletedSession) => {
    removeCompletedSession(session.id)
    if (expandedId === session.id) setExpandedId(null)
    setUndoToast({ session, message: `"${session.workoutName}" deleted` })
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    undoTimerRef.current = setTimeout(async () => {
      setUndoToast(null)
      await saveToStore()
    }, 5000)
  }, [removeCompletedSession, expandedId, saveToStore])

  const handleUndoDelete = useCallback(async () => {
    if (!undoToast) return
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    addCompletedSession(undoToast.session)
    setUndoToast(null)
    await saveToStore()
  }, [undoToast, addCompletedSession, saveToStore])

  const handleDismissUndo = useCallback(async () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    setUndoToast(null)
    await saveToStore()
  }, [saveToStore])

  const handleSeedDemo = async () => {
    setShowDemoModal(false)
    const sessions = generateDemoSessions(unit)
    for (const s of sessions) addCompletedSession(s)
    await saveToStore()
  }

  const handleCsvImport = async (sessions: CompletedSession[]) => {
    for (const s of sessions) addCompletedSession(s)
    await saveToStore()
  }

  const handleClearDemo = async () => {
    const demoIds = workoutLog.filter(isDemoSession).map((s) => s.id)
    for (const id of demoIds) removeCompletedSession(id)
    await saveToStore()
  }

  // ── Empty state ─────────────────────────────────────────────────────────

  if (workoutLog.length === 0) {
    return (
      <div className="flex flex-col h-full bg-gray-900">
        <header className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
          <button onClick={() => navigate('/dashboard')} className="btn-ghost btn-sm p-1">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-white flex-1">Workout History</h1>
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-300 hover:bg-gray-700 transition-colors font-medium"
          >
            <Upload className="w-3.5 h-3.5" />
            Import CSV
          </button>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center gap-5 px-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-800">
            <Dumbbell className="w-8 h-8 text-gray-600" />
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold text-white mb-1">No workouts logged yet</h3>
            <p className="text-gray-500 text-sm max-w-xs mx-auto">
              Complete your first workout to start tracking your progress.
            </p>
          </div>
          <button
            onClick={() => setShowDemoModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-brand-700/60 bg-brand-900/20 text-brand-400 hover:bg-brand-900/40 transition-colors text-sm font-medium"
          >
            <FlaskConical className="w-4 h-4" />
            Generate sample data to preview analytics
          </button>
          <button onClick={() => navigate('/dashboard')} className="btn-ghost text-sm">
            Back to Dashboard
          </button>
        </div>
        {showDemoModal && <DemoModal onConfirm={handleSeedDemo} onCancel={() => setShowDemoModal(false)} />}
        {showImport && (
          <HistoryImport
            defaultUnit={unit}
            onImport={handleCsvImport}
            onClose={() => setShowImport(false)}
          />
        )}
      </div>
    )
  }

  // ── Full dashboard ──────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <header className="flex items-center gap-3 px-6 py-4 border-b border-gray-800 flex-shrink-0">
        <button onClick={() => navigate('/dashboard')} className="btn-ghost btn-sm p-1">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-white flex-1">Workout History</h1>
        <button
          onClick={() => setShowImport(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-gray-300 hover:bg-gray-700 transition-colors font-medium"
        >
          <Upload className="w-3.5 h-3.5" />
          Import CSV
        </button>
        {hasDemoData && (
          <button
            onClick={handleClearDemo}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-red-400 hover:bg-red-900/20 transition-colors"
            title="Remove all seeded demo sessions"
          >
            <Trash className="w-3.5 h-3.5" />
            Clear Demo
          </button>
        )}
        <button
          onClick={() => setShowDemoModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-gray-400 hover:bg-gray-700 transition-colors"
          title="Seed a year of demo data"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          Seed Demo
        </button>
      </header>

      {/* Time-range filter */}
      <div className="flex items-center gap-1.5 px-6 py-3 border-b border-gray-800 flex-shrink-0">
        {RANGE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            onClick={() => setRange(opt.id)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
              range === opt.id
                ? 'bg-brand-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-gray-600">
          {filtered.length} / {allSorted.length} sessions
        </span>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto pb-20">
        <div className="max-w-2xl mx-auto px-6 py-6 space-y-8">

          {/* ── Stats strip ────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-3">
            <StatTile
              label="Sessions"
              value={`${stats.sessionCount}`}
              sub={stats.sessionCount === 1 ? 'workout' : 'workouts'}
            />
            <StatTile
              label="Total Volume"
              value={fmtVol(stats.totalVolume)}
              sub={unitLabel}
            />
            <StatTile
              label="Avg Duration"
              value={stats.avgDurationSeconds > 0 ? formatDuration(stats.avgDurationSeconds) : '—'}
              sub="per session"
            />
            <CompletionRing pct={stats.completionPct} />
          </div>

          {/* ── Volume chart ────────────────────────────────────────────── */}
          {filtered.length >= 2 && (
            <div className="rounded-2xl bg-gray-800 border border-gray-700/60 px-5 py-4">
              <VolumeChart sessions={filtered} unit={unit} />
            </div>
          )}

          {/* ── PRs + Top exercises (side by side on wider screens) ─────── */}
          {prs.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <p className="text-sm font-bold text-white">Personal Records</p>
                  <span className="text-xs text-gray-600 ml-1">tap any · {prs.length} exercise{prs.length !== 1 ? 's' : ''}</span>
                </div>
                <div className="flex rounded-md overflow-hidden border border-gray-700 text-xs">
                  <button
                    onClick={() => setShow1RM(false)}
                    className={`px-2.5 py-1 transition-colors ${!show1RM ? 'bg-gray-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                  >
                    Max Wt
                  </button>
                  <button
                    onClick={() => setShow1RM(true)}
                    className={`px-2.5 py-1 transition-colors ${show1RM ? 'bg-gray-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                  >
                    Est. 1RM
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {displayPRs.map((pr) => (
                  <button
                    key={pr.exerciseName}
                    onClick={() => setPrChart({ name: pr.exerciseName, weight: pr.maxWeight })}
                    className="rounded-xl bg-gray-800 border border-gray-700/60 hover:border-gray-600 px-3 py-2.5 text-left transition-colors group"
                  >
                    <div className="mb-1">
                      <p className="text-xs font-semibold text-gray-200 leading-tight line-clamp-2 group-hover:text-white transition-colors">
                        {pr.exerciseName}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-brand-400">{pr.maxWeight} {unitLabel}</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">{show1RM ? 'est. 1RM' : 'max weight'}</p>
                    <p className="text-[10px] text-gray-600">{formatDateShort(pr.achievedAt)}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Top exercises by volume ─────────────────────────────────── */}
          {topEx.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4 text-brand-400" />
                <p className="text-sm font-bold text-white">Exercises by Volume</p>
                <span className="text-xs text-gray-600 ml-1">{topEx.length} exercise{topEx.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="rounded-2xl bg-gray-800 border border-gray-700/60 overflow-hidden">
                {topEx.map((ex, i) => (
                  <div
                    key={ex.name}
                    className={`flex items-center gap-3 px-4 py-3 ${i < topEx.length - 1 ? 'border-b border-gray-700/60' : ''}`}
                  >
                    <span className="text-xs font-bold text-gray-600 w-4 flex-shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-xs font-semibold text-gray-200 truncate">{ex.name}</p>
                        <p className="text-xs text-gray-500 flex-shrink-0 ml-2">{fmtVol(ex.volume)} {unitLabel}</p>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-700 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.round((ex.volume / maxTopVol) * 100)}%`,
                            backgroundColor: nameColor(ex.name),
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-600 flex-shrink-0">{ex.sessions}×</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Frequency heatmap (3M+) ─────────────────────────────────── */}
          {(range === '3m' || range === '6m' || range === '1y' || range === 'all') && filtered.length > 0 && (
            <div className="rounded-2xl bg-gray-800 border border-gray-700/60 px-5 py-4">
              <FrequencyHeatmap sessions={filtered} />
            </div>
          )}

          {/* ── Session list ────────────────────────────────────────────── */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Sessions
              {filtered.length !== allSorted.length && (
                <span className="text-gray-600 font-normal ml-1">
                  · showing {filtered.length} of {allSorted.length}
                </span>
              )}
            </p>
            <div className="space-y-2">
              {filtered.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-gray-500 text-sm">No sessions in this time range.</p>
                </div>
              ) : (
                filtered.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    expanded={expandedId === session.id}
                    onToggle={() => setExpandedId(expandedId === session.id ? null : session.id)}
                    onDelete={() => handleDelete(session)}
                  />
                ))
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Overlays */}
      {undoToast && (
        <UndoToast
          message={undoToast.message}
          onUndo={handleUndoDelete}
          onDismiss={handleDismissUndo}
        />
      )}
      {showDemoModal && (
        <DemoModal onConfirm={handleSeedDemo} onCancel={() => setShowDemoModal(false)} />
      )}
      {showImport && (
        <HistoryImport
          defaultUnit={unit}
          onImport={handleCsvImport}
          onClose={() => setShowImport(false)}
        />
      )}
      {prChart && (
        <ExerciseProgressChart
          exerciseName={prChart.name}
          currentWeight={prChart.weight}
          unit={unit}
          onClose={() => setPrChart(null)}
        />
      )}
    </div>
  )
}

// ── Session card ─────────────────────────────────────────────────────────

function SessionCard({
  session, expanded, onToggle, onDelete,
}: {
  session: CompletedSession
  expanded: boolean
  onToggle: () => void
  onDelete: () => void
}) {
  const volume = calcVolume(session)
  const doneSets = session.exercises.reduce((n, ex) => n + ex.sets.filter((s) => s.status === 'done').length, 0)
  const totalSets = session.exercises.reduce((n, ex) => n + ex.sets.length, 0)
  const unit = session.unit === 'metric' ? 'kg' : 'lbs'
  const isDemo = isDemoSession(session)

  return (
    <div className={`card ${isDemo ? 'border-brand-900/60' : ''}`}>
      <div className="flex items-start gap-3">
        <button className="flex-1 text-left min-w-0" onClick={onToggle}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                <h3 className="text-sm font-semibold text-white truncate">{session.workoutName}</h3>
                <span className="badge-gray text-xs flex-shrink-0">{session.planName}</span>
                {isDemo && (
                  <span className="text-[10px] text-brand-600 font-medium flex-shrink-0">demo</span>
                )}
              </div>
              <p className="text-xs text-gray-500">{formatDate(session.finishedAt)}</p>
            </div>
            {expanded ? (
              <ChevronUp className="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-500 flex-shrink-0 mt-0.5" />
            )}
          </div>
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
            <span className="text-green-400 font-medium">{doneSets}/{totalSets} sets</span>
            {volume > 0 && <span>{volume.toLocaleString()} {unit} vol</span>}
            <span>{formatDuration(session.durationSeconds)}</span>
          </div>
        </button>

        <button
          onClick={onDelete}
          className="btn-ghost btn-sm p-1 text-red-400 hover:text-red-300 flex-shrink-0"
          title="Delete session"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-gray-700 space-y-4">
          {session.notes && session.notes !== DEMO_SENTINEL && (
            <p className="text-xs text-gray-400 italic">"{session.notes}"</p>
          )}
          {session.exercises.map((ex) => {
            const done = ex.sets.filter((s) => s.status === 'done')
            return (
              <div key={ex.exerciseId}>
                <p className="text-xs font-semibold text-gray-300 mb-1.5">{ex.exerciseName}</p>
                <div className="space-y-1">
                  {ex.sets.map((s, i) => (
                    <div key={i} className="flex items-center gap-3 text-xs">
                      <span className="w-12 text-gray-600">Set {i + 1}</span>
                      <span className={
                        s.status === 'done' ? 'text-green-400' :
                        s.status === 'failed' ? 'text-red-400' :
                        'text-gray-600'
                      }>
                        {s.weight} {unit} × {s.reps} reps
                      </span>
                      {s.status !== 'done' && (
                        <span className="text-gray-600 capitalize">{s.status}</span>
                      )}
                    </div>
                  ))}
                  {done.length > 0 && (
                    <p className="text-xs text-gray-600 mt-1">
                      Volume: {done.reduce((n, s) => n + s.weight * s.reps, 0).toLocaleString()} {unit}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
