import type { WorkoutPlan } from '../types'

export interface PlanTemplate extends WorkoutPlan {
  tag: string         // short label: "Bodyweight", "Barbell", etc.
  description: string // subtitle shown on card
}

// Helper so we don't repeat equipmentId/warmupSets boilerplate
function ex(
  id: string,
  exerciseName: string,
  workingWeight: number,
  workingReps: number,
  sets: number
) {
  return { id, exerciseName, equipmentId: '', warmupSets: [], workingWeight, workingReps, sets }
}

const TS = '2024-01-01T00:00:00.000Z'

export const PLAN_TEMPLATES: PlanTemplate[] = [
  // ── 1. Bodyweight Basics ─────────────────────────────────────────────────
  {
    id: 'tmpl-bw',
    name: 'Bodyweight Basics',
    tag: 'Bodyweight',
    description: 'Zero equipment. Push, pull, and legs using only your body.',
    unit: 'imperial',
    repRange: { min: 8, max: 20 },
    defaultSets: 3,
    createdAt: TS, updatedAt: TS,
    workouts: [
      {
        id: 'tmpl-bw-push', name: 'Push',
        exercises: [
          ex('tmpl-bw-p1', 'Pushups',           0, 15, 3),
          ex('tmpl-bw-p2', 'Wide Pushups',       0, 12, 3),
          ex('tmpl-bw-p3', 'Diamond Pushups',    0, 10, 3),
          ex('tmpl-bw-p4', 'Dips',               0, 10, 3),
        ]
      },
      {
        id: 'tmpl-bw-pull', name: 'Pull',
        exercises: [
          ex('tmpl-bw-u1', 'Pull-ups',           0,  8, 3),
          ex('tmpl-bw-u2', 'Chin-ups',           0, 10, 3),
          ex('tmpl-bw-u3', 'Hanging Leg Raise',  0, 12, 3),
        ]
      },
      {
        id: 'tmpl-bw-legs', name: 'Legs',
        exercises: [
          ex('tmpl-bw-l1', 'Lunges',             0, 15, 3),
          ex('tmpl-bw-l2', 'Glute Bridge',       0, 20, 3),
          ex('tmpl-bw-l3', 'Calf Raises',        0, 25, 3),
          ex('tmpl-bw-l4', 'Nordic Curl',        0,  6, 3),
        ]
      },
    ]
  },

  // ── 2. Starting Strength ─────────────────────────────────────────────────
  {
    id: 'tmpl-ss',
    name: 'Starting Strength',
    tag: 'Barbell',
    description: '3-day A/B alternating. The classic beginner barbell program.',
    unit: 'imperial',
    repRange: { min: 5, max: 5 },
    defaultSets: 3,
    createdAt: TS, updatedAt: TS,
    workouts: [
      {
        id: 'tmpl-ss-a', name: 'Workout A',
        exercises: [
          ex('tmpl-ss-a1', 'Back Squat',         95,  5, 3),
          ex('tmpl-ss-a2', 'Barbell Bench Press', 75,  5, 3),
          ex('tmpl-ss-a3', 'Deadlift',           135,  5, 1),
        ]
      },
      {
        id: 'tmpl-ss-b', name: 'Workout B',
        exercises: [
          ex('tmpl-ss-b1', 'Back Squat',         95,  5, 3),
          ex('tmpl-ss-b2', 'Overhead Press',      55,  5, 3),
          ex('tmpl-ss-b3', 'Barbell Row',         75,  5, 3),
        ]
      },
    ]
  },

  // ── 3. Home Dumbbell ─────────────────────────────────────────────────────
  {
    id: 'tmpl-db',
    name: 'Home Dumbbell',
    tag: 'Dumbbells',
    description: 'Upper/lower split for home gyms. Dumbbells only.',
    unit: 'imperial',
    repRange: { min: 8, max: 15 },
    defaultSets: 3,
    createdAt: TS, updatedAt: TS,
    workouts: [
      {
        id: 'tmpl-db-ua', name: 'Upper Push',
        exercises: [
          ex('tmpl-db-ua1', 'Dumbbell Bench Press',   30, 10, 3),
          ex('tmpl-db-ua2', 'Incline Dumbbell Press', 25, 10, 3),
          ex('tmpl-db-ua3', 'Seated Dumbbell Press',  20, 10, 3),
          ex('tmpl-db-ua4', 'Lateral Raises',         10, 15, 3),
          ex('tmpl-db-ua5', 'Overhead Tricep Extension', 20, 12, 3),
        ]
      },
      {
        id: 'tmpl-db-ub', name: 'Upper Pull',
        exercises: [
          ex('tmpl-db-ub1', 'Single-Arm Dumbbell Row', 35, 10, 3),
          ex('tmpl-db-ub2', 'Chest-Supported Row',     25, 12, 3),
          ex('tmpl-db-ub3', 'Dumbbell Curl',           20, 12, 3),
          ex('tmpl-db-ub4', 'Hammer Curl',             20, 12, 3),
          ex('tmpl-db-ub5', 'Rear Delt Fly',           10, 15, 3),
        ]
      },
      {
        id: 'tmpl-db-lo', name: 'Lower',
        exercises: [
          ex('tmpl-db-lo1', 'Goblet Squat',           40, 12, 3),
          ex('tmpl-db-lo2', 'Romanian Deadlift',       45, 10, 3),
          ex('tmpl-db-lo3', 'Bulgarian Split Squat',   20, 10, 3),
          ex('tmpl-db-lo4', 'Step-ups',               25, 12, 3),
          ex('tmpl-db-lo5', 'Calf Raises',             0, 20, 3),
        ]
      },
    ]
  },

  // ── 4. Push / Pull / Legs ────────────────────────────────────────────────
  {
    id: 'tmpl-ppl',
    name: 'Push / Pull / Legs',
    tag: 'Full Gym',
    description: 'The classic PPL split. Run it 3 or 6 days a week.',
    unit: 'imperial',
    repRange: { min: 8, max: 15 },
    defaultSets: 3,
    createdAt: TS, updatedAt: TS,
    workouts: [
      {
        id: 'tmpl-ppl-push', name: 'Push',
        exercises: [
          ex('tmpl-ppl-p1', 'Barbell Bench Press',    115,  8, 4),
          ex('tmpl-ppl-p2', 'Incline Dumbbell Press',  35, 10, 3),
          ex('tmpl-ppl-p3', 'Overhead Press',          65,  8, 3),
          ex('tmpl-ppl-p4', 'Lateral Raises',          15, 15, 3),
          ex('tmpl-ppl-p5', 'Tricep Pushdown',         50, 12, 3),
        ]
      },
      {
        id: 'tmpl-ppl-pull', name: 'Pull',
        exercises: [
          ex('tmpl-ppl-u1', 'Barbell Row',             95,  8, 4),
          ex('tmpl-ppl-u2', 'Lat Pulldown',            80, 10, 3),
          ex('tmpl-ppl-u3', 'Seated Cable Row',        70, 12, 3),
          ex('tmpl-ppl-u4', 'Face Pull',               40, 15, 3),
          ex('tmpl-ppl-u5', 'Dumbbell Curl',           25, 12, 3),
        ]
      },
      {
        id: 'tmpl-ppl-legs', name: 'Legs',
        exercises: [
          ex('tmpl-ppl-l1', 'Back Squat',             135,  8, 4),
          ex('tmpl-ppl-l2', 'Romanian Deadlift',       115, 10, 3),
          ex('tmpl-ppl-l3', 'Leg Press',              180, 12, 3),
          ex('tmpl-ppl-l4', 'Leg Curl',                60, 12, 3),
          ex('tmpl-ppl-l5', 'Calf Raises',            100, 15, 4),
        ]
      },
    ]
  },

  // ── 5. Upper / Lower ─────────────────────────────────────────────────────
  {
    id: 'tmpl-ul',
    name: 'Upper / Lower',
    tag: 'Barbell + DBs',
    description: '4-day strength + hypertrophy split. Great for intermediates.',
    unit: 'imperial',
    repRange: { min: 5, max: 12 },
    defaultSets: 4,
    createdAt: TS, updatedAt: TS,
    workouts: [
      {
        id: 'tmpl-ul-ua', name: 'Upper Strength',
        exercises: [
          ex('tmpl-ul-ua1', 'Barbell Bench Press', 135,  5, 4),
          ex('tmpl-ul-ua2', 'Barbell Row',         115,  5, 4),
          ex('tmpl-ul-ua3', 'Overhead Press',        75,  5, 3),
          ex('tmpl-ul-ua4', 'Pull-ups',               0,  5, 3),
        ]
      },
      {
        id: 'tmpl-ul-ub', name: 'Upper Hypertrophy',
        exercises: [
          ex('tmpl-ul-ub1', 'Incline Dumbbell Press',  35, 10, 3),
          ex('tmpl-ul-ub2', 'Seated Cable Row',        70, 12, 3),
          ex('tmpl-ul-ub3', 'Lateral Raises',          15, 15, 3),
          ex('tmpl-ul-ub4', 'Overhead Tricep Extension', 30, 12, 3),
          ex('tmpl-ul-ub5', 'Dumbbell Curl',           25, 12, 3),
        ]
      },
      {
        id: 'tmpl-ul-la', name: 'Lower Strength',
        exercises: [
          ex('tmpl-ul-la1', 'Back Squat',             155,  5, 4),
          ex('tmpl-ul-la2', 'Romanian Deadlift',       135,  5, 3),
          ex('tmpl-ul-la3', 'Bulgarian Split Squat',    30,  6, 3),
        ]
      },
      {
        id: 'tmpl-ul-lb', name: 'Lower Hypertrophy',
        exercises: [
          ex('tmpl-ul-lb1', 'Leg Press',              200, 10, 4),
          ex('tmpl-ul-lb2', 'Leg Curl',                70, 12, 3),
          ex('tmpl-ul-lb3', 'Leg Extension',           70, 12, 3),
          ex('tmpl-ul-lb4', 'Calf Raises',            100, 15, 4),
        ]
      },
    ]
  },

  // ── 6. 3-Day Full Body ───────────────────────────────────────────────────
  {
    id: 'tmpl-fb3',
    name: '3-Day Full Body',
    tag: 'Full Gym',
    description: 'Mon/Wed/Fri full body. Three varied sessions to avoid boredom.',
    unit: 'imperial',
    repRange: { min: 5, max: 10 },
    defaultSets: 3,
    createdAt: TS, updatedAt: TS,
    workouts: [
      {
        id: 'tmpl-fb3-a', name: 'Full Body A',
        exercises: [
          ex('tmpl-fb3-a1', 'Back Squat',             135, 5, 3),
          ex('tmpl-fb3-a2', 'Barbell Bench Press',     95, 5, 3),
          ex('tmpl-fb3-a3', 'Barbell Row',             95, 5, 3),
          ex('tmpl-fb3-a4', 'Overhead Press',          65, 8, 3),
        ]
      },
      {
        id: 'tmpl-fb3-b', name: 'Full Body B',
        exercises: [
          ex('tmpl-fb3-b1', 'Deadlift',               155, 5, 3),
          ex('tmpl-fb3-b2', 'Incline Dumbbell Press',  35, 8, 3),
          ex('tmpl-fb3-b3', 'Pull-ups',                  0, 8, 3),
          ex('tmpl-fb3-b4', 'Lateral Raises',           15, 12, 3),
        ]
      },
      {
        id: 'tmpl-fb3-c', name: 'Full Body C',
        exercises: [
          ex('tmpl-fb3-c1', 'Front Squat',             95, 5, 3),
          ex('tmpl-fb3-c2', 'Dumbbell Bench Press',    35, 8, 3),
          ex('tmpl-fb3-c3', 'Single-Arm Dumbbell Row', 40, 8, 3),
          ex('tmpl-fb3-c4', 'Romanian Deadlift',      115, 8, 3),
        ]
      },
    ]
  },

  // ── 7. Machine Only ──────────────────────────────────────────────────────
  {
    id: 'tmpl-mach',
    name: 'Machine Circuit',
    tag: 'Machines',
    description: 'Selectorized machines only. Ideal for commercial gyms.',
    unit: 'imperial',
    repRange: { min: 10, max: 15 },
    defaultSets: 3,
    createdAt: TS, updatedAt: TS,
    workouts: [
      {
        id: 'tmpl-mach-up', name: 'Upper Body',
        exercises: [
          ex('tmpl-mach-u1', 'Machine Chest Press',    80, 12, 3),
          ex('tmpl-mach-u2', 'Lat Pulldown',           70, 12, 3),
          ex('tmpl-mach-u3', 'Machine Shoulder Press', 60, 12, 3),
          ex('tmpl-mach-u4', 'Machine Row',            70, 12, 3),
          ex('tmpl-mach-u5', 'Pec Deck',               55, 15, 3),
          ex('tmpl-mach-u6', 'Machine Curl',           40, 15, 3),
        ]
      },
      {
        id: 'tmpl-mach-lo', name: 'Lower Body',
        exercises: [
          ex('tmpl-mach-l1', 'Leg Press',             160, 12, 4),
          ex('tmpl-mach-l2', 'Leg Curl',               60, 12, 3),
          ex('tmpl-mach-l3', 'Leg Extension',          60, 12, 3),
          ex('tmpl-mach-l4', 'Seated Calf Raises',     80, 15, 4),
          ex('tmpl-mach-l5', 'Hip Abductor Machine',   50, 15, 3),
        ]
      },
    ]
  },

  // ── 8. 5-Day Bro Split ───────────────────────────────────────────────────
  {
    id: 'tmpl-bro',
    name: '5-Day Bro Split',
    tag: 'Full Gym',
    description: 'One muscle group per day. The classic bodybuilder split.',
    unit: 'imperial',
    repRange: { min: 8, max: 12 },
    defaultSets: 4,
    createdAt: TS, updatedAt: TS,
    workouts: [
      {
        id: 'tmpl-bro-chest', name: 'Chest',
        exercises: [
          ex('tmpl-bro-c1', 'Barbell Bench Press',    115,  8, 4),
          ex('tmpl-bro-c2', 'Incline Dumbbell Press',  35, 10, 3),
          ex('tmpl-bro-c3', 'Decline Barbell Press',   95, 10, 3),
          ex('tmpl-bro-c4', 'Cable Fly',               30, 15, 3),
          ex('tmpl-bro-c5', 'Dips',                     0, 12, 3),
        ]
      },
      {
        id: 'tmpl-bro-back', name: 'Back',
        exercises: [
          ex('tmpl-bro-b1', 'Deadlift',               185,  5, 4),
          ex('tmpl-bro-b2', 'Barbell Row',             115,  8, 4),
          ex('tmpl-bro-b3', 'Lat Pulldown',             80, 10, 3),
          ex('tmpl-bro-b4', 'Seated Cable Row',         70, 12, 3),
          ex('tmpl-bro-b5', 'Face Pull',                40, 15, 3),
        ]
      },
      {
        id: 'tmpl-bro-shldr', name: 'Shoulders',
        exercises: [
          ex('tmpl-bro-s1', 'Overhead Press',          75,  8, 4),
          ex('tmpl-bro-s2', 'Seated Dumbbell Press',   30, 10, 3),
          ex('tmpl-bro-s3', 'Lateral Raises',          15, 15, 4),
          ex('tmpl-bro-s4', 'Rear Delt Fly',           12, 15, 3),
          ex('tmpl-bro-s5', 'Shrugs',                  95, 12, 3),
        ]
      },
      {
        id: 'tmpl-bro-arms', name: 'Arms',
        exercises: [
          ex('tmpl-bro-ar1', 'Barbell Curl',           55, 10, 4),
          ex('tmpl-bro-ar2', 'Incline Dumbbell Curl',  20, 12, 3),
          ex('tmpl-bro-ar3', 'Hammer Curl',            25, 12, 3),
          ex('tmpl-bro-ar4', 'Close-Grip Bench Press', 95,  8, 4),
          ex('tmpl-bro-ar5', 'Skullcrushers',          55, 12, 3),
          ex('tmpl-bro-ar6', 'Tricep Pushdown',        50, 12, 3),
        ]
      },
      {
        id: 'tmpl-bro-legs', name: 'Legs',
        exercises: [
          ex('tmpl-bro-l1', 'Back Squat',             155,  8, 4),
          ex('tmpl-bro-l2', 'Romanian Deadlift',       135, 10, 3),
          ex('tmpl-bro-l3', 'Leg Press',              200, 12, 3),
          ex('tmpl-bro-l4', 'Leg Extension',           70, 12, 3),
          ex('tmpl-bro-l5', 'Leg Curl',                70, 12, 3),
          ex('tmpl-bro-l6', 'Calf Raises',            120, 15, 4),
        ]
      },
    ]
  },
]
