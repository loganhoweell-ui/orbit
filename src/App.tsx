import { useEffect, useState } from 'react'
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { StatusBar, Style } from '@capacitor/status-bar'
import { App as CapApp } from '@capacitor/app'
import { Keyboard } from '@capacitor/keyboard'
import { useStore } from './store/useStore'
import Onboarding from './screens/Onboarding'
import EquipmentSetup from './screens/EquipmentSetup'
import Dashboard from './screens/Dashboard'
import PlanBuilder from './screens/PlanBuilder'
import WorkoutBuilder from './screens/WorkoutBuilder'
import ExerciseWizard from './screens/ExerciseWizard'
import Settings from './screens/Settings'
import ActiveWorkout from './screens/ActiveWorkout'
import WorkoutSummary from './screens/WorkoutSummary'
import WorkoutHistory from './screens/WorkoutHistory'
import TrackScreen from './screens/TrackScreen'
import BodyWeightScreen from './screens/BodyWeightScreen'
import NutritionScreen from './screens/NutritionScreen'
import PersonalRecordsScreen from './screens/PersonalRecordsScreen'
import BottomNav from './components/BottomNav'

function RouterKeyboardDismiss() {
  const location = useLocation()
  useEffect(() => { Keyboard.hide().catch(() => {}) }, [location.pathname])
  return null
}

export default function App() {
  const { profile, equipmentSetupDone, loadFromStore } = useStore()
  const [initializing, setInitializing] = useState(true)

  useEffect(() => {
    StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {})
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {})
    StatusBar.setBackgroundColor({ color: '#111827' }).catch(() => {})

    Keyboard.addListener('keyboardWillShow', () => {
      document.body.classList.add('keyboard-open')
    }).catch(() => {})
    Keyboard.addListener('keyboardWillHide', () => {
      document.body.classList.remove('keyboard-open')
    }).catch(() => {})

    CapApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) window.history.back()
      else CapApp.exitApp()
    }).catch(() => {})

    loadFromStore().finally(() => setInitializing(false))
  }, [])

  if (initializing) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900">
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-2xl">🌌</span>
            <span className="text-xl font-bold text-white">Orbit</span>
          </div>
          <div className="w-8 h-8 rounded-full border-4 border-brand-500 border-t-transparent animate-spin" />
          <p className="text-gray-500 text-xs">Loading…</p>
        </div>
      </div>
    )
  }

  const hasProfile = !!profile
  const needsEquipmentSetup = hasProfile && !equipmentSetupDone

  return (
    <HashRouter>
      <RouterKeyboardDismiss />
      <div className="flex flex-col h-full pt-safe pb-safe">
        <div className="flex-1 overflow-hidden">
          <Routes>
            {/* Onboarding */}
            <Route
              path="/onboarding"
              element={
                hasProfile
                  ? <Navigate to="/equipment-setup" replace />
                  : <Onboarding />
              }
            />

            {/* Equipment setup (step 2 of onboarding) */}
            <Route
              path="/equipment-setup"
              element={
                !hasProfile
                  ? <Navigate to="/onboarding" replace />
                  : <EquipmentSetup />
              }
            />

            {/* Dashboard */}
            <Route
              path="/dashboard"
              element={
                !hasProfile
                  ? <Navigate to="/onboarding" replace />
                  : <Dashboard />
              }
            />

            {/* Plan builder */}
            <Route path="/plans/new" element={<PlanBuilder />} />
            <Route path="/plans/:planId/edit" element={<PlanBuilder />} />
            <Route path="/plans/:planId/workouts/:workoutId" element={<WorkoutBuilder />} />
            <Route path="/plans/:planId/workouts/:workoutId/exercises/new" element={<ExerciseWizard />} />
            <Route path="/plans/:planId/workouts/:workoutId/exercises/:exerciseId/edit" element={<ExerciseWizard />} />
            <Route path="/plans/:planId/workouts/:workoutId/active" element={<ActiveWorkout />} />
            <Route path="/plans/:planId/workouts/:workoutId/summary" element={<WorkoutSummary />} />
            <Route path="/history" element={<WorkoutHistory />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/track" element={!hasProfile ? <Navigate to="/onboarding" replace /> : <TrackScreen />} />
            <Route path="/bodyweight" element={!hasProfile ? <Navigate to="/onboarding" replace /> : <BodyWeightScreen />} />
            <Route path="/nutrition" element={!hasProfile ? <Navigate to="/onboarding" replace /> : <NutritionScreen />} />
            <Route path="/records" element={!hasProfile ? <Navigate to="/onboarding" replace /> : <PersonalRecordsScreen />} />

            {/* Root redirect */}
            <Route
              path="/"
              element={
                !hasProfile
                  ? <Navigate to="/onboarding" replace />
                  : needsEquipmentSetup
                  ? <Navigate to="/equipment-setup" replace />
                  : <Navigate to="/dashboard" replace />
              }
            />
          </Routes>
        </div>

        {hasProfile && <BottomNav />}
      </div>
    </HashRouter>
  )
}
