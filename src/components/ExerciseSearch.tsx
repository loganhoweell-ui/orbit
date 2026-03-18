import { useState, useMemo, useRef } from 'react'
import Fuse from 'fuse.js'
import { EXERCISES, CATEGORIES, type Exercise } from '../data/exercises'
import { useStore } from '../store/useStore'
import { Search, BookmarkPlus, Trash2 } from 'lucide-react'

interface Props {
  value: string
  onChange: (name: string) => void
}

export default function ExerciseSearch({ value, onChange }: Props) {
  const { customExercises, addCustomExercise, removeCustomExercise, saveToStore } = useStore()
  const [query, setQuery] = useState(value)
  const [showResults, setShowResults] = useState(true)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Merge custom exercises into the searchable library
  const allExercises: Exercise[] = useMemo(() => [
    ...customExercises.map((e) => ({ ...e, equipment: ['Custom'] })),
    ...EXERCISES
  ], [customExercises])

  const fuse = useMemo(() => new Fuse(allExercises, {
    keys: ['name', 'category', 'muscles'],
    threshold: 0.35,
    includeScore: true
  }), [allExercises])

  const allCategories = useMemo(() => {
    const cats = new Set(CATEGORIES)
    if (customExercises.length > 0) cats.add('Custom')
    return Array.from(cats)
  }, [customExercises])

  const results = useMemo(() => {
    if (!query.trim()) {
      const source = activeCategory
        ? allExercises.filter((e) => e.category === activeCategory)
        : allExercises.slice(0, 20)
      return source
    }
    const fuseResults = fuse.search(query)
    return fuseResults
      .filter((r) => !activeCategory || r.item.category === activeCategory)
      .slice(0, 25)
      .map((r) => r.item)
  }, [query, activeCategory, fuse, allExercises])

  const selectExercise = (ex: Exercise) => {
    onChange(ex.name)
    setQuery(ex.name)
    setShowResults(false)
  }

  const isCustom = (name: string) => customExercises.some((e) => e.name === name)

  const handleSaveCustom = async () => {
    const name = query.trim()
    if (!name) return
    addCustomExercise({ name, category: 'Custom', muscles: [] })
    await saveToStore()
    onChange(name)
    setShowResults(false)
  }

  const handleRemoveCustom = async (name: string) => {
    removeCustomExercise(name)
    await saveToStore()
  }

  const exactMatch = allExercises.some((e) => e.name.toLowerCase() === query.trim().toLowerCase())
  const queryIsNew = query.trim().length > 1 && !exactMatch

  return (
    <div className="space-y-3">
      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
        <input
          ref={inputRef}
          className="input pl-9"
          placeholder="Search exercises, e.g. 'bench', 'squat', 'curl'…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            onChange(e.target.value)
            setShowResults(true)
          }}
          onFocus={() => setShowResults(true)}
        />
        {value && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <span className="text-brand-500 text-xs font-medium">✓ Selected</span>
          </div>
        )}
      </div>

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setActiveCategory(null)}
          className={`badge cursor-pointer transition-colors ${
            !activeCategory ? 'badge-green' : 'badge-gray hover:bg-gray-600'
          }`}
        >
          All
        </button>
        {allCategories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat === activeCategory ? null : cat)}
            className={`badge cursor-pointer transition-colors ${
              activeCategory === cat ? 'badge-green' : 'badge-gray hover:bg-gray-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results list */}
      {showResults && (
        <div className="max-h-64 overflow-y-auto rounded-lg border border-gray-700 bg-gray-800 divide-y divide-gray-700/50">
          {results.length === 0 || queryIsNew ? (
            <>
              {results.map((ex) => (
                <button
                  key={ex.name}
                  onClick={() => selectExercise(ex)}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-700 transition-colors flex items-center justify-between ${
                    value === ex.name ? 'bg-brand-900/30' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm text-white font-medium">{ex.name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {ex.muscles.slice(0, 3).join(' · ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="badge-gray text-xs">{ex.category}</span>
                    {value === ex.name && <span className="text-brand-500">✓</span>}
                  </div>
                </button>
              ))}
              {queryIsNew && (
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-gray-300">"{query.trim()}"</p>
                    <p className="text-xs text-gray-500">Not in library</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleSaveCustom}
                      className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md bg-brand-900/40 hover:bg-brand-800/50 text-brand-300 border border-brand-700/50 transition-colors"
                      title="Save to your custom exercise library"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      Save &amp; Use
                    </button>
                    <button
                      onClick={() => { onChange(query.trim()); setShowResults(false) }}
                      className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
                    >
                      Use once
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            results.map((ex) => (
              <div
                key={ex.name}
                className={`flex items-center px-4 py-3 hover:bg-gray-700 transition-colors group ${
                  value === ex.name ? 'bg-brand-900/30' : ''
                }`}
              >
                <button className="flex-1 text-left flex items-center justify-between" onClick={() => selectExercise(ex)}>
                  <div className="min-w-0">
                    <div className="text-sm text-white font-medium">{ex.name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {ex.muscles.slice(0, 3).join(' · ') || ex.category}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${ex.category === 'Custom' ? 'bg-brand-900/40 text-brand-400' : 'bg-gray-700 text-gray-400'}`}>
                      {ex.category}
                    </span>
                    {value === ex.name && <span className="text-brand-500">✓</span>}
                  </div>
                </button>
                {isCustom(ex.name) && (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleRemoveCustom(ex.name) }}
                    className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 text-red-500 hover:text-red-400"
                    title="Remove from custom library"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Selected display */}
      {value && !showResults && (
        <div
          className="flex items-center justify-between bg-brand-900/30 border border-brand-800 rounded-lg px-4 py-3 cursor-pointer"
          onClick={() => setShowResults(true)}
        >
          <div>
            <p className="text-brand-300 font-semibold text-sm">{value}</p>
            <p className="text-brand-600 text-xs">Click to change</p>
          </div>
          <span className="text-brand-500 text-lg">✓</span>
        </div>
      )}
    </div>
  )
}
