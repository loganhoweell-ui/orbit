import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import {
  Plus, Pencil, Trash2, Check, Weight, Dumbbell,
  BookOpen, ChevronDown, ChevronRight, ArrowLeft,
} from 'lucide-react'
import EquipmentForm from '../components/EquipmentForm'
import type { Equipment } from '../types'
import {
  EQUIPMENT_TEMPLATES,
  EQUIPMENT_TEMPLATE_TAGS,
  filterTemplatesByUnit,
  type EquipmentTemplate,
} from '../data/equipmentTemplates'

// Tag colour mapping (same as EquipmentManager)
const TAG_COLOURS: Record<string, string> = {
  'Adjustable DBs':  'bg-orange-900/60 text-orange-300 border border-orange-700/50',
  'Fixed DBs':       'bg-yellow-900/60 text-yellow-300 border border-yellow-700/50',
  'Barbell':         'bg-blue-900/60  text-blue-300   border border-blue-700/50',
  'Cable / Machine': 'bg-purple-900/60 text-purple-300 border border-purple-700/50',
  'Kettlebells':     'bg-green-900/60 text-green-300  border border-green-700/50',
}

type View = 'list' | 'library' | 'form'

export default function EquipmentSetup() {
  const navigate = useNavigate()
  const {
    equipment,
    profile,
    removeEquipment,
    saveToStore,
    setEquipmentSetupDone,
  } = useStore()

  const unit = profile?.unit ?? 'imperial'

  const [view, setView]                       = useState<View>('list')
  const [editing, setEditing]                 = useState<Equipment | null>(null)
  const [templatePrefill, setTemplatePrefill] = useState<Omit<Equipment, 'id'> | null>(null)
  const [deletingId, setDeletingId]           = useState<string | null>(null)
  const [activeTag, setActiveTag]             = useState<string>('All')

  const unitTemplates   = filterTemplatesByUnit(EQUIPMENT_TEMPLATES, unit)
  const visibleTemplates = activeTag === 'All'
    ? unitTemplates
    : unitTemplates.filter((t) => t.tag === activeTag)

  const handleDelete = async (id: string) => {
    removeEquipment(id)
    await saveToStore()
    setDeletingId(null)
  }

  const handleDone = async () => {
    setEquipmentSetupDone(true)
    await saveToStore()
    navigate('/dashboard')
  }

  const openTemplate = (tmpl: EquipmentTemplate) => {
    setTemplatePrefill({ ...tmpl.equipment, name: tmpl.name })
    setView('form')
  }

  const handleFormSave = () => {
    setView('list')
    setEditing(null)
    setTemplatePrefill(null)
  }

  const handleFormCancel = () => {
    if (templatePrefill) setView('library')
    else setView('list')
    setEditing(null)
    setTemplatePrefill(null)
  }

  const viewTitle =
    view === 'library' ? 'Equipment Library' :
    view === 'form' && editing ? 'Edit Equipment' :
    view === 'form' && templatePrefill ? 'Add from Template' :
    view === 'form' ? 'Add Equipment' :
    null

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <header className="px-6 py-5 border-b border-gray-800">
        <div className="max-w-2xl mx-auto">
          {view === 'list' ? (
            <>
              <p className="text-xs text-brand-500 font-semibold uppercase tracking-wider mb-1">Step 2 of 2</p>
              <h1 className="text-2xl font-bold text-white">Set up your equipment</h1>
              <p className="text-gray-400 text-sm mt-1">Add the bars, machines, and dumbbells you have access to.</p>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={handleFormCancel}
                className="btn-ghost p-1 -ml-1"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-xl font-bold text-white">{viewTitle}</h1>
            </div>
          )}
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 pb-6">
        <div className="max-w-2xl mx-auto space-y-4">

          {/* ── List view ─────────────────────────────────────── */}
          {view === 'list' && (
            <>
              {/* Action buttons */}
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditing(null); setTemplatePrefill(null); setView('form') }}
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

              {/* Equipment list */}
              {equipment.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Your Equipment ({equipment.length})
                  </p>
                  {equipment.map((eq) => (
                    <div key={eq.id} className="card flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        eq.type === 'plates' ? 'bg-blue-900' : 'bg-purple-900'
                      }`}>
                        {eq.type === 'plates'
                          ? <Weight className="w-4 h-4 text-blue-400" />
                          : <Dumbbell className="w-4 h-4 text-purple-400" />
                        }
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white">{eq.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {eq.type === 'plates'
                            ? `Plates · Bar ${eq.barWeight} lbs/kg · ${(eq.availablePlates ?? []).reduce((s, p) => s + p.count, 0)} plates total`
                            : `Selectorized · ${eq.weights?.length ?? 0} weight steps · ${eq.weights?.[0]}–${eq.weights?.[eq.weights.length - 1]} lbs/kg`
                          }
                        </p>
                      </div>

                      {deletingId === eq.id ? (
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-xs text-red-400">Delete?</span>
                          <button onClick={() => setDeletingId(null)} className="btn-ghost btn-sm">No</button>
                          <button onClick={() => handleDelete(eq.id)} className="btn-danger btn-sm">Yes</button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => { setEditing(eq); setTemplatePrefill(null); setView('form') }}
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
                </div>
              )}

              {equipment.length === 0 && (
                <div className="text-center py-8 text-gray-600 text-sm">
                  No equipment added yet. Use <strong className="text-gray-500">Library</strong> to pick from presets or <strong className="text-gray-500">Add Custom</strong> to build your own.
                </div>
              )}
            </>
          )}

          {/* ── Library view ──────────────────────────────────── */}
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

              {/* Template rows */}
              <div className="space-y-2">
                {visibleTemplates.map((tmpl) => (
                  <TemplateRow
                    key={tmpl.templateId}
                    template={tmpl}
                    onAdd={() => openTemplate(tmpl)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── Form view ─────────────────────────────────────── */}
          {view === 'form' && (
            <div className="card">
              <EquipmentForm
                existing={editing ?? undefined}
                prefill={templatePrefill ?? undefined}
                onSave={handleFormSave}
                onCancel={handleFormCancel}
              />
            </div>
          )}

        </div>
      </div>

      {/* Footer — only shown on list view */}
      {view === 'list' && (
        <div className="border-t border-gray-800 px-6 py-4 flex items-center justify-between">
          <button onClick={handleDone} className="btn-ghost text-gray-500">
            Skip for now
          </button>
          <button
            onClick={handleDone}
            disabled={equipment.length === 0}
            className="btn-primary flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            Done — Go to Dashboard
          </button>
        </div>
      )}
    </div>
  )
}

// ── TemplateRow (same as EquipmentManager) ─────────────────────────────────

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

      {isPlates && (
        <div className="px-4 pb-2.5 -mt-1">
          <p className="text-xs text-yellow-500/80">
            🏋️ Bar weight pre-set · you'll enter your plate inventory on the next screen
          </p>
        </div>
      )}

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
