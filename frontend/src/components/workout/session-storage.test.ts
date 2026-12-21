import { describe, expect, it } from 'vitest'
import { setDeviceOwner } from '@/lib/device-owner'
import { testUser } from '@/test/auth-helpers'
import { loadActiveSession, loadFinished, storeActiveSession } from './session-storage'
import type { ActiveSession } from './workout-session'

describe('the workouts kept on the phone', () => {
  it('are read under the keys phones already keep them with', () => {
    localStorage.setItem(`atleoplan.activeSession.${testUser.id}`, '{"id":"active"}')
    localStorage.setItem(`atleoplan.finishedSession.${testUser.id}`, '{"id":"finished"}')

    expect(loadActiveSession()).toEqual({ id: 'active' })
    expect(loadFinished()).toEqual({ id: 'finished' })
  })

  it('are the owner\'s alone', () => {
    storeActiveSession({ id: 'active' } as ActiveSession)
    setDeviceOwner(testUser.id + 1)

    expect(loadActiveSession()).toBeNull()
  })
})
