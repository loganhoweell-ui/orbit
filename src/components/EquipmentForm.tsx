import { useState } from 'react'
import { useStore } from '../store/useStore'
import { nanoid } from '../lib/nanoid'
import {
  generateSelectorizedWeights,
  parseCustomWeights,
  standardPlates
} from '../lib/plateCalc'
import type { Equipment, PlateCount } from '../types'
import { Info } from 'lucide-react'

interface Props {
  onSave: (eq: Equipment) => void
  onCancel: () => void
  existing?: Equipment                    // edit mode — has an id
  prefill?: Omit<Equipment, 'id'>        // from template — no id, creates new
}

export default function EquipmentForm({ onSave, onCancel, existing, prefill }: Props) {
  const { addEquipment, updateEquipment, saveToStore, profile, equipment: allEquipment } = useStore()
  const unit = profile?.unit ?? 'imperial'

  // Resolve initial values: existing > prefill > defaults
  const initName    = existing?.name    ?? prefill?.name    ?? ''
  const initType    = existing?.type    ?? prefill?.type    ?? 'plates'
  const initWeights = existing?.weights ?? prefill?.weights

  const [name, setName] = useState(initName)
  const [type, setType] = useState<'plates' | 'selectorized'>(initType)

  // Plates state — always show all standard sizes, pre-populate counts from existing equipment.
  // For new equipment: inherit plate counts from the first existing plates item (same plates, different bar)
  const templatePlates = !existing
    ? ((prefill?.availablePlates?.length ? prefill.availablePlates : undefined)
       ?? allEquipment.find((e) => e.type === 'plates')?.availablePlates)
    : undefined

  const defaultBar = unit === 'imperial' ? 45 : 20
  const initBarWeight = existing?.barWeight ?? prefill?.barWeight ?? defaultBar

  const [barWeight, setBarWeight] = useState(String(initBarWeight))
  const [plateInventory, setPlateInventory] = useState<PlateCount[]>(
    standardPlates(unit).map((w) => ({
      weight: w,
      count:
        existing?.availablePlates?.find((p) => p.weight === w)?.count ??
        prefill?.availablePlates?.find((p) => p.weight === w)?.count ??
        templatePlates?.find((p) => p.weight === w)?.count ??
        0
    }))
  )

  // Selectorized state — detect if existing/prefill weights look like a custom (non-uniform) list
  const initStart     = initWeights?.[0]                          ?? (unit === 'imperial' ? 5   : 2.5)
  const initMax       = initWeights?.[initWeights.length - 1]     ?? (unit === 'imperial' ? 100 : 50)
  const isUniform = (ws: number[]) => {
    if (ws.length < 2) return true
    const diff = ws[1] - ws[0]
    return ws.every((w, i) => i === 0 || Math.abs(w - ws[i - 1] - diff) < 0.001)
  }
  const initMode: 'range' | 'custom' =
    initWeights && initWeights.length > 0 && !isUniform(initWeights) ? 'custom' : 'range'
  const initIncrement = initWeights && initWeights.length > 1 ? initWeights[1] - initWeights[0] : 2.5

  const [selectorMode, setSelectorMode]     = useState<'range' | 'custom'>(initMode)
  const [rangeStart, setRangeStart]         = useState(String(initStart))
  const [rangeIncrement, setRangeIncrement] = useState(String(initIncrement))
  const [rangeMax, setRangeMax]             = useState(String(initMax))
  const [customInput, setCustomInput]       = useState(initWeights?.join(', ') ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const getPreviewWeights = (): number[] | null => {
    if (type !== 'selectorized') return null
    if (selectorMode === 'range') {
      const start = parseFloat(rangeStart)
      const inc   = parseFloat(rangeIncrement)
      const max   = parseFloat(rangeMax)
      if (isNaN(start) || isNaN(inc) || isNaN(max) || inc <= 0 || start > max) return null
      return generateSelectorizedWeights(start, inc, max)
    }
    return parseCustomWeights(customInput)
  }

  const previewWeights = getPreviewWeights()

  const validate = () => {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'Equipment name is required.'
    if (name.length > 20) e.name = 'Name must be 20 characters or less.'
    if (type === 'selectorized') {
      if (!previewWeights || previewWeights.length === 0)
        e.weights = 'Could not parse weights. Check your input.'
    }
    if (type === 'plates') {
      const bar = parseFloat(barWeight)
      if (isNaN(bar) || bar < 0) e.barWeight = 'Enter a valid bar weight.'
    }
    return e
  }

  const handleSave = async () => {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }

    const eq: Equipment = {
      id: existing?.id ?? nanoid(),
      name: name.trim(),
      type,
      ...(type === 'plates'
        ? {
            barWeight: parseFloat(barWeight),
            availablePlates: plateInventory.filter((p) => p.count > 0)
          }
        : { weights: previewWeights! })
    }

    if (existing) {
      updateEquipment(eq)
    } else {
      addEquipment(eq)
    }
    await saveToStore()

    onSave(eq)
  }

  const fromTemplate = !existing && !!prefill

  return (
    <div className="space-y-5">
      <h3 className="text-base font-semibold text-white">
        {existing ? 'Edit Equipment' : fromTemplate ? `Add from Template` : 'New Equipment'}
      </h3>

      {fromTemplate && (
        <p className="text-xs text-brand-400 flex items-center gap-1.5 -mt-2">
          <Info className="w-3.5 h-3.5 flex-shrink-0" />
          Pre-filled from template — rename or adjust before saving.
        </p>
      )}

      {/* Name */}
      <div>
        <label className="label">Equipment Name <span className="text-gray-500 font-normal">(max 20 chars)</span></label>
        <input
          className="input"
          placeholder="e.g. My Barbell, Bowflex DB, Cable Machine"
          value={name}
          maxLength={20}
          onChange={(e) => setName(e.target.value)}
        />
        {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
      </div>

      {/* Type */}
      <div>
        <label className="label">Equipment Type</label>
        <div className="grid grid-cols-2 gap-2">
          {(['plates', 'selectorized'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`py-3 rounded-lg border text-sm font-medium transition-colors ${
                type === t
                  ? 'border-brand-500 bg-brand-900 text-brand-300'
                  : 'border-gray-700 bg-gray-800 text-gray-400 hover:border-gray-600'
              }`}
            >
              {t === 'plates' ? '🏋️ Plates / Barbell' : '🔢 Selectorized'}
            </button>
          ))}
        </div>
        <p className="text-gray-500 text-xs mt-1.5">
          {type === 'plates'
            ? 'Olympic barbell, cable machine with weight plates, etc.'
            : 'Adjustable dumbbells, pin-select machines, etc.'}
        </p>
      </div>

      {/* PLATES setup */}
      {type === 'plates' && (
        <div className="space-y-4">
          <div>
            <label className="label">Bar / Machine Base Weight ({unit === 'imperial' ? 'lbs' : 'kg'})</label>
            <input
              className="input"
              type="number"
              min="0"
              step="any"
              value={barWeight}
              onChange={(e) => setBarWeight(e.target.value)}
            />
            <p className="text-gray-500 text-xs mt-1">
              Standard Olympic bar = {unit === 'imperial' ? '45 lbs' : '20 kg'}. Use 0 for cables.
            </p>
            {errors.barWeight && <p className="text-red-400 text-xs mt-1">{errors.barWeight}</p>}
          </div>

          <div>
            <label className="label">How many of each plate do you have?</label>
            {fromTemplate && (
              <p className="text-xs text-yellow-400 mb-2 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 flex-shrink-0" />
                Enter your plate inventory below — count both sides total.
              </p>
            )}
            {!fromTemplate && templatePlates && !existing && (
              <p className="text-xs text-brand-400 mb-2 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 flex-shrink-0" />
                Pre-filled from your existing plate setup — adjust as needed.
              </p>
            )}
            <div className="space-y-2">
              {plateInventory.map((plate, idx) => (
                <div key={plate.weight} className="flex items-center gap-3">
                  <span className="w-16 text-right text-sm text-gray-300 font-medium">
                    {plate.weight} {unit === 'imperial' ? 'lb' : 'kg'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPlateInventory((prev) =>
                        prev.map((p, i) => i === idx ? { ...p, count: Math.max(0, p.count - 2) } : p)
                      )}
                      className="w-8 h-8 rounded bg-gray-700 text-white hover:bg-gray-600 font-bold"
                    >−</button>
                    <span className="w-8 text-center text-white font-medium">{plate.count}</span>
                    <button
                      onClick={() => setPlateInventory((prev) =>
                        prev.map((p, i) => i === idx ? { ...p, count: p.count + 2 } : p)
                      )}
                      className="w-8 h-8 rounded bg-gray-700 text-white hover:bg-gray-600 font-bold"
                    >+</button>
                  </div>
                  <span className="text-gray-500 text-xs">plates total</span>
                </div>
              ))}
            </div>
            <p className="text-gray-500 text-xs mt-2 flex items-start gap-1">
              <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              Count both sides — e.g. if you have 2 pairs of 45 lb plates, enter 4.
            </p>
          </div>
        </div>
      )}

      {/* SELECTORIZED setup */}
      {type === 'selectorized' && (
        <div className="space-y-4">
          {/* Mode toggle */}
          <div>
            <label className="label">How do you want to enter the weights?</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setSelectorMode('range')}
                className={`py-2.5 rounded-lg border text-sm transition-colors ${
                  selectorMode === 'range'
                    ? 'border-brand-500 bg-brand-900 text-brand-300'
                    : 'border-gray-700 bg-gray-800 text-gray-400 hover:border-gray-600'
                }`}
              >
                Uniform Range
              </button>
              <button
                onClick={() => setSelectorMode('custom')}
                className={`py-2.5 rounded-lg border text-sm transition-colors ${
                  selectorMode === 'custom'
                    ? 'border-brand-500 bg-brand-900 text-brand-300'
                    : 'border-gray-700 bg-gray-800 text-gray-400 hover:border-gray-600'
                }`}
              >
                Custom List
              </button>
            </div>
          </div>

          {selectorMode === 'range' && (
            <div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label text-xs">Start ({unit === 'imperial' ? 'lbs' : 'kg'})</label>
                  <input className="input text-center" type="number" min="0" step="any"
                    value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} />
                </div>
                <div>
                  <label className="label text-xs">Increment</label>
                  <input className="input text-center" type="number" min="0.5" step="any"
                    value={rangeIncrement} onChange={(e) => setRangeIncrement(e.target.value)} />
                </div>
                <div>
                  <label className="label text-xs">Max</label>
                  <input className="input text-center" type="number" min="0" step="any"
                    value={rangeMax} onChange={(e) => setRangeMax(e.target.value)} />
                </div>
              </div>
              <p className="text-gray-500 text-xs mt-1.5">
                e.g. Start: 5 · Increment: 2.5 · Max: 100 → generates 5, 7.5, 10, … 100
              </p>
            </div>
          )}

          {selectorMode === 'custom' && (
            <div>
              <label className="label">Enter weights separated by commas</label>
              <input
                className="input"
                placeholder="e.g. 5, 7.5, 10, 12.5, 15, 17.5, 20, 25, 30, 35, 40, 45, 50, 52.5"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
              />
              <p className="text-gray-500 text-xs mt-1">
                Tip: Great for equipment like Bowflex dumbbells with non-uniform steps.
              </p>
            </div>
          )}

          {/* Preview */}
          {previewWeights && previewWeights.length > 0 && (
            <div className="bg-gray-700/50 rounded-lg p-3">
              <p className="text-xs font-medium text-gray-400 mb-2">
                Preview ({previewWeights.length} weights):
              </p>
              <div className="flex flex-wrap gap-1">
                {previewWeights.slice(0, 30).map((w) => (
                  <span key={w} className="badge-gray">{w}</span>
                ))}
                {previewWeights.length > 30 && (
                  <span className="badge-gray">+{previewWeights.length - 30} more</span>
                )}
              </div>
            </div>
          )}
          {errors.weights && <p className="text-red-400 text-xs">{errors.weights}</p>}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <button onClick={onCancel} className="btn-ghost flex-1">Cancel</button>
        <button onClick={handleSave} className="btn-primary flex-1">
          {existing ? 'Save Changes' : 'Add Equipment'}
        </button>
      </div>
    </div>
  )
}
