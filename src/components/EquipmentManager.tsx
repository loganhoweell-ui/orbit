import { useState } from 'react'
import { useStore } from '../store/useStore'
import { X, Plus, Pencil, Trash2, ChevronDown, ChevronRight, BookOpen } from 'lucide-react'
import type { Equipment } from '../types'
import EquipmentForm from './EquipmentForm'
import {
  EQUIPMENT_TEMPLATES,
  EQUIPMENT_TEMPLATE_TAGS,
  filterTemplatesByUnit,
  type EquipmentTemplate,
} from '../data/equipmentTemplates'

interface Props {
  onClose: () => void
}

// Tag colour mapping
const TAG_COLOURS: Record<string, string> = {
  'Adjustable DBs':  'bg-orange-900/60 text-orange-300 border border-orange-700/50',
  'Fixed DBs':       'bg-yellow-900/60 text-yellow-300 border border-yellow-700/50',
  'Barbell':         'bg-blue-900/60  text-blue-300   border border-blue-700/50',
  'Cable / Machine': 'bg-purple-900/60 text-purple-300 border border-purple-700/50',
  'Gym Machines':    'bg-cyan-900/60  text-cyan-300   border border-cyan-700/50',
  'Kettlebells':     'bg-green-900/60 text-green-300  border border-green-700/50',
}

export default function EquipmentManager({ onClose }: Props) {
  const { equipment, profile, removeEquipment, saveToStore } = useStore()

  type View = 'list' | 'create' | 'edit' | 'library' | 'template-form'
  const [view, setView]                   = useState<View>('list')
  const [editing, setEditing]             = useState<Equipment | null>(null)
  const [templatePrefill, setTemplatePrefill] = useState<Omit<Equipment, 'id'> | null>(null)
  const [deletingId, setDeletingId]       = useState<string | null>(null)

  // Library filter — always scoped to the user's unit system first
  const unit = profile?.unit ?? 'imperial'
  const unitTemplates = filterTemplatesByUnit(EQUIPMENT_TEMPLATES, unit)
  const [activeTag, setActiveTag] = useState<string>('All')
  const visibleTemplates = activeTag === 'All'
    ? unitTemplates
    : unitTemplates.filter((t) => t.tag === activeTag)

  const handleDelete = async (id: string) => {
    removeEquipment(id)
    await saveToStore()
    setDeletingId(null)
  }

  const handleOpenTemplate = (tmpl: EquipmentTemplate) => {
    setTemplatePrefill({ ...tmpl.equipment, name: tmpl.name })
    setView('template-form')
  }

  const handleFormSave = () => {
    setView('list')
    setEditing(null)
    setTemplatePrefill(null)
  }

  const handleFormCancel = () => {
    setView(view === 'template-form' ? 'library' : 'list')
    setEditing(null)
    setTemplatePrefill(null)
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-gray-800 rounded-2xl border border-gray-700 w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700 flex-shrink-0">
          <div className="flex items-center gap-2">
            {view !== 'list' && (
              <button
                onClick={() => {
                  if (view === 'template-form') { setView('library'); setTemplatePrefill(null) }
                  else { setView('list'); setEditing(null) }
                }}
                className="btn-ghost btn-sm p-1 -ml-1"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
              </button>
            )}
            <h2 className="text-base font-bold text-white">
              {view === 'list'          && 'Equipment'}
              {view === 'create'        && 'Add Equipment'}
              {view === 'edit'          && 'Edit Equipment'}
              {view === 'library'       && 'Equipment Library'}
              {view === 'template-form' && 'Add from Template'}
            </h2>
          </div>
          <button onClick={onClose} className="btn-ghost p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">

          {/* ── My Equipment list ───────────────────────────────── */}
          {view === 'list' && (
            <div className="space-y-3">
              {equipment.length === 0 && (
                <p className="text-gray-500 text-sm text-center py-6">
                  No equipment yet. Add plates, barbells, machines, or dumbbells.
                </p>
              )}

              {equipment.map((eq) => (
                <div key={eq.id} className="card flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white">{eq.name}</p>
                    <p className="text-xs text-gray-500">
                      {eq.type === 'plates'
                        ? `Plates · Bar: ${eq.barWeight} lbs/kg · ${(eq.availablePlates ?? []).reduce((s, p) => s + p.count, 0)} plates`
                        : `Selectorized · ${eq.weights?.length ?? 0} weight steps`}
                    </p>
                  </div>

                  {deletingId === eq.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-red-400">Delete?</span>
                      <button onClick={() => setDeletingId(null)} className="btn-ghost btn-sm">No</button>
                      <button onClick={() => handleDelete(eq.id)} className="btn-danger btn-sm">Yes</button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => { setEditing(eq); setView('edit') }}
                        className="btn-ghost btn-sm p-1"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeletingId(eq.id)}
                        className="btn-ghost btn-sm p-1 text-red-400 hover:text-red-300"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {/* Action buttons */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setView('create')}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Custom
                </button>
                <button
                  onClick={() => setView('library')}
                  className="btn-secondary flex items-center justify-center gap-2 px-4"
                  title="Browse pre-built equipment templates"
                >
                  <BookOpen className="w-4 h-4" />
                  Library
                </button>
              </div>
            </div>
          )}

          {/* ── Equipment Library ────────────────────────────────── */}
          {view === 'library' && (
            <div className="space-y-4">
              {/* Tag filter pills */}
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...EQUIPMENT_TEMPLATE_TAGS] as const).map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setActiveTag(tag)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                      activeTag === tag
                        ? 'bg-brand-600 border-brand-500 text-white'
                        : 'bg-gray-700/50 border-gray-600 text-gray-400 hover:border-gray-500 hover:text-gray-200'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Template cards */}
              <div className="space-y-2">
                {visibleTemplates.map((tmpl) => (
                  <TemplateRow
                    key={tmpl.templateId}
                    template={tmpl}
                    onAdd={() => handleOpenTemplate(tmpl)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── Create / Edit / Template form ────────────────────── */}
          {(view === 'create' || view === 'edit' || view === 'template-form') && (
            <EquipmentForm
              existing={view === 'edit' ? (editing ?? undefined) : undefined}
              prefill={view === 'template-form' ? (templatePrefill ?? undefined) : undefined}
              onSave={handleFormSave}
              onCancel={handleFormCancel}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function TemplateRow({
  template,
  onAdd,
}: {
  template: EquipmentTemplate
  onAdd: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const tagClass = TAG_COLOURS[template.tag] ?? 'bg-gray-700 text-gray-300 border border-gray-600'

  const weights  = template.equipment.type === 'selectorized' ? template.equipment.weights ?? [] : null
  const isPlates = template.equipment.type === 'plates'

  return (
    <div className="rounded-lg border border-gray-700 bg-gray-900/40 overflow-hidden">
      {/* Main row */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-white">{template.name}</span>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${tagClass}`}>
              {template.tag}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">{template.description}</p>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {/* Preview toggle — only for selectorized */}
          {weights && weights.length > 0 && (
            <button
              onClick={() => setExpanded((e) => !e)}
              className="btn-ghost btn-sm p-1 text-gray-500 hover:text-gray-300"
              title="Preview weights"
            >
              {expanded
                ? <ChevronDown className="w-3.5 h-3.5" />
                : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            onClick={onAdd}
            className="btn-secondary btn-sm flex items-center gap-1 whitespace-nowrap px-3"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>

      {/* Plates hint */}
      {isPlates && (
        <div className="px-4 pb-2.5 -mt-1">
          <p className="text-xs text-yellow-500/80">
            🏋️ Bar weight pre-set · you'll enter your plate inventory on the next screen
          </p>
        </div>
      )}

      {/* Weight preview (expandable) */}
      {expanded && weights && (
        <div className="px-4 pb-3 pt-1 border-t border-gray-700/50">
          <div className="flex flex-wrap gap-1">
            {weights.map((w) => (
              <span key={w} className="badge-gray text-xs">{w}</span>
            ))}
          </div>
          <p className="text-xs text-gray-600 mt-1.5">{weights.length} weight settings</p>
        </div>
      )}
    </div>
  )
}
