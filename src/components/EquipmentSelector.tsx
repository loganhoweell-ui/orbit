import { useState } from 'react'
import { useStore } from '../store/useStore'
import { Plus, Dumbbell, Weight, ArrowLeft, LayoutGrid } from 'lucide-react'
import type { Equipment } from '../types'
import EquipmentForm from './EquipmentForm'
import { EQUIPMENT_TEMPLATES, filterTemplatesByUnit, type EquipmentTemplate } from '../data/equipmentTemplates'

interface Props {
  selected: Equipment | null
  onSelect: (eq: Equipment) => void
}

export default function EquipmentSelector({ selected, onSelect }: Props) {
  const { equipment, profile } = useStore()
  const [showForm, setShowForm] = useState(false)
  const [showTemplateList, setShowTemplateList] = useState(false)
  const [templatePrefill, setTemplatePrefill] = useState<Omit<Equipment, 'id'> | undefined>(undefined)

  const handleCreated = (eq: Equipment) => {
    onSelect(eq)
    setShowForm(false)
    setTemplatePrefill(undefined)
  }

  const handleCancel = () => {
    setShowForm(false)
    setTemplatePrefill(undefined)
  }

  const handleSelectTemplate = (tmpl: EquipmentTemplate) => {
    setTemplatePrefill({ ...tmpl.equipment, name: tmpl.name })
    setShowTemplateList(false)
    setShowForm(true)
  }

  // Template browser
  if (showTemplateList) {
    const unitTemplates = filterTemplatesByUnit(EQUIPMENT_TEMPLATES, profile?.unit ?? 'imperial')
    const byTag = unitTemplates.reduce<Record<string, EquipmentTemplate[]>>((acc, t) => {
      ;(acc[t.tag] ??= []).push(t)
      return acc
    }, {})
    return (
      <div className="space-y-3">
        <button
          onClick={() => setShowTemplateList(false)}
          className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <p className="text-xs text-gray-500">Select a template to pre-fill the form. You can edit everything before saving.</p>
        <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
          {Object.entries(byTag).map(([tag, templates]) => (
            <div key={tag}>
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{tag}</p>
              <div className="space-y-1">
                {templates.map((tmpl) => (
                  <button
                    key={tmpl.templateId}
                    onClick={() => handleSelectTemplate(tmpl)}
                    className="w-full text-left rounded-lg border border-gray-700 bg-gray-800 hover:border-gray-600 px-3 py-2.5 transition-colors"
                  >
                    <p className="text-sm font-medium text-white">{tmpl.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{tmpl.description}</p>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (showForm) {
    return <EquipmentForm prefill={templatePrefill} onSave={handleCreated} onCancel={handleCancel} />
  }

  return (
    <div className="space-y-3">
      {equipment.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-gray-700 rounded-lg">
          <Dumbbell className="w-8 h-8 text-gray-600 mx-auto mb-2" />
          <p className="text-gray-500 text-sm mb-3">No equipment set up yet.</p>
          <div className="flex items-center justify-center gap-2">
            <button onClick={() => setShowForm(true)} className="btn-primary btn-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              Add from scratch
            </button>
            <button onClick={() => setShowTemplateList(true)} className="btn-secondary btn-sm flex items-center gap-1.5">
              <LayoutGrid className="w-4 h-4" />
              Browse templates
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {equipment.map((eq) => (
              <button
                key={eq.id}
                onClick={() => onSelect(eq)}
                className={`w-full text-left rounded-lg border px-4 py-3 transition-colors flex items-center justify-between ${
                  selected?.id === eq.id
                    ? 'border-brand-500 bg-brand-900/30'
                    : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    eq.type === 'plates' ? 'bg-blue-900' : 'bg-purple-900'
                  }`}>
                    {eq.type === 'plates' ? (
                      <Weight className="w-4 h-4 text-blue-400" />
                    ) : (
                      <Dumbbell className="w-4 h-4 text-purple-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{eq.name}</p>
                    <p className="text-xs text-gray-500">
                      {eq.type === 'plates'
                        ? `Plates · Bar: ${eq.barWeight ?? 45} ${profile?.unit === 'metric' ? 'kg' : 'lbs'}`
                        : `Selectorized · ${eq.weights?.length ?? 0} weight steps`}
                    </p>
                  </div>
                </div>
                {selected?.id === eq.id && (
                  <span className="text-brand-500 font-bold">✓</span>
                )}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setShowForm(true)}
              className="btn-ghost flex-1 flex items-center justify-center gap-2 border border-dashed border-gray-700 rounded-lg py-2.5"
            >
              <Plus className="w-4 h-4" />
              Add from scratch
            </button>
            <button
              onClick={() => setShowTemplateList(true)}
              className="btn-ghost flex items-center justify-center gap-2 border border-dashed border-gray-700 rounded-lg py-2.5 px-3"
              title="Browse templates"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
