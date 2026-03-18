import { useCallback, useRef, useState } from 'react'
import { Upload, X, CheckCircle2, AlertCircle, AlertTriangle, FileText, Copy, Check } from 'lucide-react'
import { parseCsvHistory } from '../lib/csvImport'
import type { CompletedSession } from '../types'

interface Props {
  defaultUnit: 'imperial' | 'metric'
  onImport: (sessions: CompletedSession[]) => void
  onClose: () => void
}

const EXAMPLE_CSV = `date,workout,exercise,set,weight,reps,unit
2024-01-15,Push,Bench Press,1,135,8,lbs
2024-01-15,Push,Bench Press,2,135,8,lbs
2024-01-15,Push,Bench Press,3,130,7,lbs
2024-01-15,Push,Overhead Press,1,85,10,lbs
2024-01-15,Push,Overhead Press,2,85,9,lbs
2024-01-17,Pull,Barbell Row,1,115,8,lbs
2024-01-17,Pull,Barbell Row,2,115,8,lbs
2024-01-17,Pull,Lat Pulldown,1,120,10,lbs`

const COLUMNS = [
  { name: 'date',     required: true,  type: 'date',   note: 'Any parseable format: 2024-01-15, Jan 15 2024, 15/01/2024' },
  { name: 'exercise', required: true,  type: 'text',   note: 'Exercise name exactly as you want it to appear' },
  { name: 'weight',   required: true,  type: 'number', note: 'Numeric weight used for the set' },
  { name: 'reps',     required: true,  type: 'integer',note: 'Number of reps completed' },
  { name: 'workout',  required: false, type: 'text',   note: 'Session/workout name — rows with same date+workout become one session. Default: "Imported Workout"' },
  { name: 'set',      required: false, type: 'integer',note: 'Set number — inferred from row order if omitted' },
  { name: 'unit',     required: false, type: 'text',   note: '"lbs" or "kg" per row. Defaults to your profile setting if omitted' },
  { name: 'status',   required: false, type: 'text',   note: '"done" (default), "failed", or "skipped"' },
]

type Step = 'guide' | 'upload' | 'preview' | 'done'

export default function HistoryImport({ defaultUnit, onImport, onClose }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<Step>('guide')
  const [dragging, setDragging] = useState(false)
  const [parsing, setParsing] = useState(false)
  const [copied, setCopied] = useState(false)

  const [result, setResult] = useState<{
    sessions: CompletedSession[]
    warnings: string[]
    skippedRows: number
    totalRows: number
  } | null>(null)
  const [parseError, setParseError] = useState('')

  // ── File handling ─────────────────────────────────────────────────────

  const processFile = useCallback((file: File) => {
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv' && file.type !== 'text/plain') {
      setParseError('Please select a .csv file.')
      return
    }
    setParsing(true)
    setParseError('')
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      try {
        const r = parseCsvHistory(text, defaultUnit)
        setResult(r)
        setStep('preview')
      } catch (err) {
        setParseError(`Failed to parse file: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        setParsing(false)
      }
    }
    reader.onerror = () => { setParseError('Could not read file.'); setParsing(false) }
    reader.readAsText(file)
  }, [defaultUnit])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }, [processFile])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processFile(file)
    e.target.value = ''
  }

  const handleConfirmImport = () => {
    if (!result) return
    onImport(result.sessions)
    setStep('done')
  }

  const handleCopyExample = async () => {
    await navigator.clipboard.writeText(EXAMPLE_CSV)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // ── Guide step ─────────────────────────────────────────────────────────

  const GuideStep = () => (
    <div className="space-y-5">
      <p className="text-sm text-gray-400">
        Import workout sessions from any app that exports CSV — Strong, Hevy, Google Sheets, or a custom spreadsheet.
      </p>

      {/* Column reference */}
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Column reference</p>
        <div className="rounded-xl border border-gray-700 overflow-hidden">
          {COLUMNS.map((col, i) => (
            <div
              key={col.name}
              className={`flex items-start gap-3 px-3 py-2.5 ${i < COLUMNS.length - 1 ? 'border-b border-gray-700/60' : ''}`}
            >
              <div className="flex items-center gap-1.5 flex-shrink-0 w-32">
                <code className="text-xs font-mono text-brand-400">{col.name}</code>
                {col.required
                  ? <span className="text-[10px] text-red-400 font-semibold">required</span>
                  : <span className="text-[10px] text-gray-600">optional</span>
                }
              </div>
              <p className="text-[11px] text-gray-500 leading-relaxed">{col.note}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Example */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Example CSV</p>
          <button
            onClick={handleCopyExample}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        <pre className="bg-gray-900 rounded-xl border border-gray-700 p-3 text-[10px] font-mono text-gray-400 overflow-x-auto leading-relaxed">
          {EXAMPLE_CSV}
        </pre>
      </div>

      <div className="bg-gray-700/30 rounded-lg px-3 py-2">
        <p className="text-[11px] text-gray-500">
          <span className="text-gray-400 font-medium">Tip:</span> Column names are case-insensitive and common aliases are recognised
          (e.g. "Exercise Title", "Weight (lbs)", "Start Time"). Column order doesn't matter.
        </p>
      </div>

      <button onClick={() => setStep('upload')} className="btn-primary w-full">
        Continue to Upload
      </button>
    </div>
  )

  // ── Upload step ────────────────────────────────────────────────────────

  const UploadStep = () => (
    <div className="space-y-4">
      <div
        className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors cursor-pointer py-12 gap-3
          ${dragging ? 'border-brand-500 bg-brand-900/20' : 'border-gray-600 hover:border-gray-500 hover:bg-gray-700/30'}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
      >
        <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={handleFileChange} />
        {parsing ? (
          <div className="w-8 h-8 rounded-full border-4 border-brand-500 border-t-transparent animate-spin" />
        ) : (
          <>
            <div className="w-12 h-12 rounded-xl bg-gray-700 flex items-center justify-center">
              <FileText className="w-6 h-6 text-gray-400" />
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-300 font-medium">Drop your CSV here</p>
              <p className="text-xs text-gray-500 mt-1">or click to browse</p>
            </div>
            <Upload className="w-4 h-4 text-gray-600" />
          </>
        )}
      </div>

      {parseError && (
        <div className="flex items-start gap-3 bg-red-900/20 border border-red-700/50 rounded-lg px-4 py-3">
          <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-300">{parseError}</p>
        </div>
      )}

      <button onClick={() => setStep('guide')} className="btn-ghost w-full text-sm">
        ← Back to format guide
      </button>
    </div>
  )

  // ── Preview step ───────────────────────────────────────────────────────

  const PreviewStep = () => {
    if (!result) return null
    const { sessions, warnings, skippedRows, totalRows } = result
    const totalSets = sessions.reduce((n, s) => n + s.exercises.reduce((m, e) => m + e.sets.length, 0), 0)

    return (
      <div className="space-y-4">
        {/* Summary */}
        <div className="rounded-xl bg-gray-700/40 border border-gray-600 px-4 py-4 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-400 flex-shrink-0" />
            <span className="text-sm font-semibold text-white">Ready to import</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-gray-800 py-2">
              <p className="text-lg font-bold text-white">{sessions.length}</p>
              <p className="text-[10px] text-gray-500">sessions</p>
            </div>
            <div className="rounded-lg bg-gray-800 py-2">
              <p className="text-lg font-bold text-white">{sessions.reduce((n, s) => n + s.exercises.length, 0)}</p>
              <p className="text-[10px] text-gray-500">exercises</p>
            </div>
            <div className="rounded-lg bg-gray-800 py-2">
              <p className="text-lg font-bold text-white">{totalSets}</p>
              <p className="text-[10px] text-gray-500">sets</p>
            </div>
          </div>
          {skippedRows > 0 && (
            <p className="text-xs text-yellow-400">
              ⚠ {skippedRows} of {totalRows} rows skipped due to errors (see warnings below)
            </p>
          )}
        </div>

        {/* Session list preview */}
        <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-xl bg-gray-900/50 border border-gray-700 p-3">
          {sessions.slice(0, 50).map((s) => (
            <div key={s.id} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-gray-500 flex-shrink-0 font-mono">
                  {new Date(s.finishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
                <span className="text-gray-300 truncate">{s.workoutName}</span>
              </div>
              <span className="text-gray-600 flex-shrink-0 ml-2">
                {s.exercises.length} ex · {s.exercises.reduce((n, e) => n + e.sets.length, 0)} sets
              </span>
            </div>
          ))}
          {sessions.length > 50 && (
            <p className="text-[10px] text-gray-600 text-center pt-1">…and {sessions.length - 50} more</p>
          )}
        </div>

        {/* Warnings */}
        {warnings.length > 0 && (
          <div className="rounded-xl bg-yellow-900/20 border border-yellow-700/40 px-3 py-3 space-y-1 max-h-32 overflow-y-auto">
            <div className="flex items-center gap-1.5 mb-1">
              <AlertTriangle className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0" />
              <p className="text-xs font-semibold text-yellow-400">{warnings.length} warning{warnings.length !== 1 ? 's' : ''}</p>
            </div>
            {warnings.map((w, i) => (
              <p key={i} className="text-[11px] text-yellow-300/70">{w}</p>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={() => setStep('upload')} className="btn-ghost flex-1">
            Upload different file
          </button>
          <button onClick={handleConfirmImport} disabled={sessions.length === 0} className="btn-primary flex-1 disabled:opacity-50">
            Import {sessions.length} sessions
          </button>
        </div>
      </div>
    )
  }

  // ── Done step ──────────────────────────────────────────────────────────

  const DoneStep = () => (
    <div className="flex flex-col items-center gap-4 py-4">
      <div className="w-14 h-14 rounded-full bg-green-900/30 border border-green-700/40 flex items-center justify-center">
        <CheckCircle2 className="w-7 h-7 text-green-400" />
      </div>
      <div className="text-center">
        <p className="text-base font-bold text-white mb-1">Import complete!</p>
        <p className="text-sm text-gray-400">
          {result?.sessions.length} sessions added to your history.
        </p>
      </div>
      <button onClick={onClose} className="btn-primary w-full">
        Done
      </button>
    </div>
  )

  // ── Modal shell ────────────────────────────────────────────────────────

  const STEP_TITLES: Record<Step, string> = {
    guide:   'Import History — Format Guide',
    upload:  'Import History — Select File',
    preview: 'Import History — Preview',
    done:    'Import Complete',
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-gray-800 rounded-2xl border border-gray-700 w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700 sticky top-0 bg-gray-800 z-10">
          <div>
            <h2 className="text-base font-bold text-white">{STEP_TITLES[step]}</h2>
            {step === 'guide' && (
              <p className="text-xs text-gray-500 mt-0.5">Compatible with Strong, Hevy, and custom exports</p>
            )}
          </div>
          <button onClick={onClose} className="btn-ghost p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5">
          {step === 'guide'   && <GuideStep />}
          {step === 'upload'  && <UploadStep />}
          {step === 'preview' && <PreviewStep />}
          {step === 'done'    && <DoneStep />}
        </div>
      </div>
    </div>
  )
}
