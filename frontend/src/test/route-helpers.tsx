/* The app's routes for the guards' tests. */
import { Outlet, type RouteObject } from 'react-router'
import { RequireAuth } from '@/routes/RequireAuth'
import { RequireGuest } from '@/routes/RequireGuest'

/**
 * The shape of src/router.tsx, the real guards around placeholder pages:
 * /login for visitors, Home and /plans for a signed-in user.
 */
export const appShapeRoutes: RouteObject[] = [
  { element: <RequireGuest />, children: [{ path: 'login', element: <p>the sign-in form</p> }] },
  {
    element: <RequireAuth />,
    children: [{
      element: <Outlet />,
      children: [
        { index: true, element: <p>home</p> },
        { path: 'plans', element: <p>the plans</p> },
      ],
    }],
  },
]
