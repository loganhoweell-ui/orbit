import type { Equipment } from '../types'

/** Generate a uniform weight range: start → max (inclusive) in `inc` increments. */
function r(start: number, inc: number, max: number): number[] {
  const out: number[] = []
  for (let w = start; w <= max + 0.001; w = Math.round((w + inc) * 1000) / 1000) {
    out.push(w)
  }
  return out
}

export interface EquipmentTemplate {
  templateId: string
  name: string            // display name (max 20 chars — used verbatim as Equipment.name)
  tag: string             // category badge
  description: string     // one-line hint shown on the card
  equipment: Omit<Equipment, 'id' | 'name'>
}

// ─── Adjustable Dumbbells ────────────────────────────────────────────────────

const BOWFLEX_552: EquipmentTemplate = {
  templateId: 'bowflex-552',
  name: 'Bowflex 552 DBs',
  tag: 'Adjustable DBs',
  description: 'SelectTech 552 · 5–52.5 lbs · mixed 2.5/5 lb steps',
  equipment: {
    type: 'selectorized',
    weights: [5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 30, 35, 40, 45, 50, 52.5],
  },
}

const POWERBLOCK_50: EquipmentTemplate = {
  templateId: 'powerblock-elite-50',
  name: 'PowerBlock Elite 50',
  tag: 'Adjustable DBs',
  description: 'Elite 50 · 5–50 lbs · 2.5 lb steps to 25, 5 lb steps to 50',
  equipment: {
    type: 'selectorized',
    weights: [5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 30, 35, 40, 45, 50],
  },
}

// kg — mixed step pattern mirrors the Bowflex 552 profile
const ADJ_DB_KG: EquipmentTemplate = {
  templateId: 'adj-db-kg',
  name: 'Adj DBs (2–24 kg)',
  tag: 'Adjustable DBs',
  description: 'Adjustable DBs · 2–24 kg · mixed 1/2 kg steps',
  equipment: {
    type: 'selectorized',
    weights: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24],
  },
}

// ─── Fixed Dumbbells ─────────────────────────────────────────────────────────

const FIXED_DUMBBELLS_50: EquipmentTemplate = {
  templateId: 'fixed-db-50',
  name: 'Fixed DBs (5–50)',
  tag: 'Fixed DBs',
  description: 'Dumbbell rack · 5 to 50 lbs · 5 lb steps',
  equipment: {
    type: 'selectorized',
    weights: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50],
  },
}

const FIXED_DUMBBELLS_100: EquipmentTemplate = {
  templateId: 'fixed-db-100',
  name: 'Fixed DBs (5–100)',
  tag: 'Fixed DBs',
  description: 'Full dumbbell rack · 5 to 100 lbs · 5 lb steps',
  equipment: {
    type: 'selectorized',
    weights: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100],
  },
}

const FIXED_DUMBBELLS_KG: EquipmentTemplate = {
  templateId: 'fixed-db-kg',
  name: 'Fixed DBs (2–50 kg)',
  tag: 'Fixed DBs',
  description: 'Dumbbell rack · 2 to 50 kg · 2 kg steps',
  equipment: {
    type: 'selectorized',
    weights: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50],
  },
}

// ─── Barbells ────────────────────────────────────────────────────────────────

const OLYMPIC_BARBELL: EquipmentTemplate = {
  templateId: 'olympic-bar',
  name: 'Olympic Barbell',
  tag: 'Barbell',
  description: "Men's Olympic bar · 45 lbs",
  equipment: { type: 'plates', barWeight: 45, availablePlates: [] },
}

const OLYMPIC_BARBELL_KG: EquipmentTemplate = {
  templateId: 'olympic-bar-kg',
  name: 'Olympic Bar (kg)',
  tag: 'Barbell',
  description: "Men's Olympic bar · 20 kg",
  equipment: { type: 'plates', barWeight: 20, availablePlates: [] },
}

const WOMENS_BARBELL: EquipmentTemplate = {
  templateId: 'womens-bar',
  name: "Women's Barbell",
  tag: 'Barbell',
  description: "Women's Olympic bar · 35 lbs · 25 mm grip",
  equipment: { type: 'plates', barWeight: 35, availablePlates: [] },
}

const WOMENS_BARBELL_KG: EquipmentTemplate = {
  templateId: 'womens-bar-kg',
  name: "Women's Bar (kg)",
  tag: 'Barbell',
  description: "Women's Olympic bar · 15 kg · 25 mm grip",
  equipment: { type: 'plates', barWeight: 15, availablePlates: [] },
}

const EZ_CURL_BAR: EquipmentTemplate = {
  templateId: 'ez-curl-bar',
  name: 'EZ-Curl Bar',
  tag: 'Barbell',
  description: 'Cambered curl bar · 25 lbs',
  equipment: { type: 'plates', barWeight: 25, availablePlates: [] },
}

const EZ_CURL_BAR_KG: EquipmentTemplate = {
  templateId: 'ez-curl-bar-kg',
  name: 'EZ-Curl Bar (kg)',
  tag: 'Barbell',
  description: 'Cambered curl bar · 10 kg',
  equipment: { type: 'plates', barWeight: 10, availablePlates: [] },
}

const SAFETY_SQUAT_BAR: EquipmentTemplate = {
  templateId: 'safety-squat-bar',
  name: 'Safety Squat Bar',
  tag: 'Barbell',
  description: 'SSB / yoke bar · ~60 lbs',
  equipment: { type: 'plates', barWeight: 60, availablePlates: [] },
}

const SAFETY_SQUAT_BAR_KG: EquipmentTemplate = {
  templateId: 'safety-squat-bar-kg',
  name: 'Safety Squat (kg)',
  tag: 'Barbell',
  description: 'SSB / yoke bar · ~27 kg',
  equipment: { type: 'plates', barWeight: 27, availablePlates: [] },
}

const TRAP_BAR: EquipmentTemplate = {
  templateId: 'trap-bar',
  name: 'Trap / Hex Bar',
  tag: 'Barbell',
  description: 'Trap bar for deadlifts · ~45 lbs',
  equipment: { type: 'plates', barWeight: 45, availablePlates: [] },
}

const TRAP_BAR_KG: EquipmentTemplate = {
  templateId: 'trap-bar-kg',
  name: 'Trap Bar (kg)',
  tag: 'Barbell',
  description: 'Trap bar for deadlifts · ~20 kg',
  equipment: { type: 'plates', barWeight: 20, availablePlates: [] },
}

const SWISS_BAR: EquipmentTemplate = {
  templateId: 'swiss-bar',
  name: 'Swiss / Multi-Grip',
  tag: 'Barbell',
  description: 'Multi-grip neutral press bar · ~35 lbs',
  equipment: { type: 'plates', barWeight: 35, availablePlates: [] },
}

const SWISS_BAR_KG: EquipmentTemplate = {
  templateId: 'swiss-bar-kg',
  name: 'Swiss Bar (kg)',
  tag: 'Barbell',
  description: 'Multi-grip neutral press bar · ~16 kg',
  equipment: { type: 'plates', barWeight: 16, availablePlates: [] },
}

const SMITH_MACHINE: EquipmentTemplate = {
  templateId: 'smith-machine',
  name: 'Smith Machine',
  tag: 'Barbell',
  description: 'Counterbalanced bar · ~15–20 lbs effective',
  equipment: { type: 'plates', barWeight: 15, availablePlates: [] },
}

const SMITH_MACHINE_KG: EquipmentTemplate = {
  templateId: 'smith-machine-kg',
  name: 'Smith Machine (kg)',
  tag: 'Barbell',
  description: 'Counterbalanced bar · ~7 kg effective',
  equipment: { type: 'plates', barWeight: 7, availablePlates: [] },
}

// ─── Cable & Machines ────────────────────────────────────────────────────────
// One plate-loaded template (unit-agnostic, barWeight 0) + generic stacks
// for the three most common lbs increments and their kg equivalents.

const PLATE_LOADED_MACHINE: EquipmentTemplate = {
  templateId: 'plate-loaded-machine',
  name: 'Plate-Loaded Mach.',
  tag: 'Cable / Machine',
  description: 'Leg press, lat pulldown, etc. · no sled tare',
  equipment: { type: 'plates', barWeight: 0, availablePlates: [] },
}

const MACHINE_STACK_2_5: EquipmentTemplate = {
  templateId: 'machine-stack-2-5',
  name: 'Machine (2.5 lb)',
  tag: 'Cable / Machine',
  description: 'Fine-adjust stack · 2.5 lb steps · 2.5–150 lbs',
  equipment: { type: 'selectorized', weights: r(2.5, 2.5, 150) },
}

const MACHINE_STACK_5: EquipmentTemplate = {
  templateId: 'machine-stack-5',
  name: 'Machine (5 lb)',
  tag: 'Cable / Machine',
  description: 'Standard stack · 5 lb steps · 5–250 lbs',
  equipment: { type: 'selectorized', weights: r(5, 5, 250) },
}

const MACHINE_STACK_10: EquipmentTemplate = {
  templateId: 'machine-stack-10',
  name: 'Machine (10 lb)',
  tag: 'Cable / Machine',
  description: 'Heavy stack · 10 lb steps · 10–300 lbs',
  equipment: { type: 'selectorized', weights: r(10, 10, 300) },
}

const MACHINE_STACK_1_25_KG: EquipmentTemplate = {
  templateId: 'machine-stack-1-25-kg',
  name: 'Machine (1.25 kg)',
  tag: 'Cable / Machine',
  description: 'Fine-adjust stack · 1.25 kg steps · 1.25–70 kg',
  equipment: { type: 'selectorized', weights: r(1.25, 1.25, 70) },
}

const MACHINE_STACK_2_5_KG: EquipmentTemplate = {
  templateId: 'machine-stack-2-5-kg',
  name: 'Machine (2.5 kg)',
  tag: 'Cable / Machine',
  description: 'Standard stack · 2.5 kg steps · 2.5–120 kg',
  equipment: { type: 'selectorized', weights: r(2.5, 2.5, 120) },
}

const MACHINE_STACK_5_KG: EquipmentTemplate = {
  templateId: 'machine-stack-5-kg',
  name: 'Machine (5 kg)',
  tag: 'Cable / Machine',
  description: 'Heavy stack · 5 kg steps · 5–150 kg',
  equipment: { type: 'selectorized', weights: r(5, 5, 150) },
}

// ─── Kettlebells ─────────────────────────────────────────────────────────────

const KETTLEBELLS_LBS: EquipmentTemplate = {
  templateId: 'kettlebells-lbs',
  name: 'Kettlebells (lbs)',
  tag: 'Kettlebells',
  description: 'Standard kettlebell set · 18–88 lbs',
  equipment: {
    type: 'selectorized',
    weights: [18, 26, 35, 44, 53, 62, 70, 79, 88],
  },
}

const KETTLEBELLS_KG: EquipmentTemplate = {
  templateId: 'kettlebells-kg',
  name: 'Kettlebells (kg)',
  tag: 'Kettlebells',
  description: 'Standard kettlebell set · 8–40 kg',
  equipment: {
    type: 'selectorized',
    weights: [8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 40],
  },
}

// ─── All templates (ordered) ─────────────────────────────────────────────────

export const EQUIPMENT_TEMPLATES: EquipmentTemplate[] = [
  // Adjustable dumbbells
  BOWFLEX_552,
  POWERBLOCK_50,
  ADJ_DB_KG,
  // Fixed dumbbells
  FIXED_DUMBBELLS_50,
  FIXED_DUMBBELLS_100,
  FIXED_DUMBBELLS_KG,
  // Barbells — lbs then kg paired
  OLYMPIC_BARBELL,
  OLYMPIC_BARBELL_KG,
  WOMENS_BARBELL,
  WOMENS_BARBELL_KG,
  EZ_CURL_BAR,
  EZ_CURL_BAR_KG,
  SAFETY_SQUAT_BAR,
  SAFETY_SQUAT_BAR_KG,
  TRAP_BAR,
  TRAP_BAR_KG,
  SWISS_BAR,
  SWISS_BAR_KG,
  SMITH_MACHINE,
  SMITH_MACHINE_KG,
  // Cable & machines — plate-loaded + lbs stacks then kg stacks
  PLATE_LOADED_MACHINE,
  MACHINE_STACK_2_5,
  MACHINE_STACK_5,
  MACHINE_STACK_10,
  MACHINE_STACK_1_25_KG,
  MACHINE_STACK_2_5_KG,
  MACHINE_STACK_5_KG,
  // Kettlebells
  KETTLEBELLS_LBS,
  KETTLEBELLS_KG,
]

/**
 * Return only templates that match the user's unit system.
 * Templates whose name+description mention neither "kg" nor "lb/lbs" are
 * unit-agnostic (e.g. Plate-Loaded Machine) and are always included.
 */
export function filterTemplatesByUnit(
  templates: EquipmentTemplate[],
  unit: 'imperial' | 'metric'
): EquipmentTemplate[] {
  return templates.filter((t) => {
    const text = `${t.name} ${t.description}`
    const hasKg = /\bkg\b/i.test(text)
    const hasLb = /\blbs?\b/i.test(text)
    if (!hasKg && !hasLb) return true // unit-agnostic — always show
    return unit === 'metric' ? hasKg : hasLb
  })
}

export const EQUIPMENT_TEMPLATE_TAGS = [
  'Adjustable DBs',
  'Fixed DBs',
  'Barbell',
  'Cable / Machine',
  'Kettlebells',
] as const
