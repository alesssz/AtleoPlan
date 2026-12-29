import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { ExerciseDetailPage } from '@/pages/ExerciseDetailPage'
import { ExerciseProgressPage } from '@/pages/ExerciseProgressPage'
import { ExerciseEditorPage } from '@/pages/ExerciseEditorPage'
import { ExercisesPage } from '@/pages/ExercisesPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { HistoryDetailPage } from '@/pages/HistoryDetailPage'
import { HistoryEditPage } from '@/pages/HistoryEditPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlanDetailPage } from '@/pages/PlanDetailPage'
import { PlanEditorPage } from '@/pages/PlanEditorPage'
import { PlansPage } from '@/pages/PlansPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { ProgressExercisesPage } from '@/pages/ProgressExercisesPage'
import { ProgressLayout } from '@/pages/ProgressLayout'
import { ProgressRecordsPage } from '@/pages/ProgressRecordsPage'
import { ProgressPage } from '@/pages/ProgressPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { RouteErrorPage } from '@/pages/RouteErrorPage'
import { SummaryPage } from '@/pages/SummaryPage'
import { WorkoutPage } from '@/pages/WorkoutPage'
import { RequireAuth } from '@/routes/RequireAuth'
import { RequireGuest } from '@/routes/RequireGuest'
import { RequirePasswords } from '@/routes/RequirePasswords'

export const router = createBrowserRouter([
  {
    // Visitors only, full screen, without the app's frame
    element: <RequireGuest />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: 'login', element: <LoginPage /> },
          {
            element: <RequirePasswords />,
            children: [
              { path: 'register', element: <RegisterPage /> },
              { path: 'forgot-password', element: <ForgotPasswordPage /> },
            ],
          },
        ],
      },
    ],
  },

  {
    // Signed in too: an account made with Google asks for the link on
    // Profile, and opens it on the same phone. The page signs out first
    element: <AuthLayout />,
    errorElement: <RouteErrorPage />,
    children: [{
      element: <RequirePasswords />,
      children: [{ path: 'reset-password', element: <ResetPasswordPage /> }],
    }],
  },

  {
    element: <RequireAuth />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'plans', element: <PlansPage /> },
          { path: 'plans/new', element: <PlanEditorPage /> },
          { path: 'plans/:id', element: <PlanDetailPage /> },
          { path: 'plans/:id/edit', element: <PlanEditorPage /> },
          // A fixed segment outranks a parameter, so /exercises/new never
          // reaches the details page
          { path: 'exercises', element: <ExercisesPage /> },
          { path: 'exercises/new', element: <ExerciseEditorPage /> },
          { path: 'exercises/:id', element: <ExerciseDetailPage /> },
          { path: 'exercises/:id/edit', element: <ExerciseEditorPage /> },
          // Progress's tabs, each its own address; a workout's page under
          // /progress too, so the Progress tab stays lit
          {
            path: 'progress',
            element: <ProgressLayout />,
            children: [
              { index: true, element: <ProgressPage /> },
              { path: 'exercises', element: <ProgressExercisesPage /> },
              { path: 'records', element: <ProgressRecordsPage /> },
              { path: 'history', element: <HistoryPage /> },
            ],
          },
          { path: 'progress/exercises/:id', element: <ExerciseProgressPage /> },
          { path: 'progress/history/:id', element: <HistoryDetailPage /> },
          { path: 'progress/history/:id/edit', element: <HistoryEditPage /> },
          // The summary inside the frame, since the workout is over
          { path: 'session/:id/summary', element: <SummaryPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      // Workout mode: full screen, outside the frame
      { path: 'session/:id', element: <WorkoutPage /> },
    ],
  },
])
