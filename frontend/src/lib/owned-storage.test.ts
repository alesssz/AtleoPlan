import { describe, expect, it, vi } from 'vitest'
import type { SessionInput } from '@/api/sessions'
import { addPending, loadPending, pendingSnapshot } from './pending-sessions'
import { loadPendingPreferences } from './pending-preferences'
import { setDeviceOwner } from './device-owner'
import { createOwnedStore, readOwned, writeOwned } from './owned-storage'
import { testUser } from '@/test/auth-helpers'

const BASE = 'atleoplan.test'

describe('a value per user', () => {
  it('lives under the owner\'s key, out of everyone else\'s reach', () => {
    writeOwned(BASE, { kept: true })

    expect(localStorage.getItem(`${BASE}.${testUser.id}`)).toBe('{"kept":true}')
    expect(readOwned(BASE)).toEqual({ kept: true })
    expect(readOwned(BASE, testUser.id + 1)).toBeNull()
  })

  it('is neither read nor written with nobody signed in', () => {
    writeOwned(BASE, { kept: true })
    setDeviceOwner(null)

    expect(readOwned(BASE)).toBeNull()
    writeOwned(BASE, { other: true })
    expect(Object.keys(localStorage).filter(key => key.startsWith(BASE))).toEqual([`${BASE}.${testUser.id}`])
  })

  it('is removed when written null, and read as null when it is not JSON', () => {
    writeOwned(BASE, { kept: true })
    writeOwned(BASE, null)
    expect(localStorage.getItem(`${BASE}.${testUser.id}`)).toBeNull()

    localStorage.setItem(`${BASE}.${testUser.id}`, '{broken')
    expect(readOwned(BASE)).toBeNull()
  })

  it('survives a storage that throws', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError')
    })
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    expect(() => writeOwned(BASE, { kept: true })).not.toThrow()
    expect(readOwned(BASE)).toBeNull()
    setItem.mockRestore()
    getItem.mockRestore()
  })
})

describe('a store', () => {
  const store = () => createOwnedStore<Record<string, number>>(BASE, {}, value => Object.keys(value).length === 0)

  it('removes the key when the value is empty, and tells its listeners', () => {
    const queue = store()
    const listener = vi.fn()
    queue.subscribe(listener)

    queue.write({ a: 1 })
    expect(queue.load()).toEqual({ a: 1 })
    queue.write({})

    expect(localStorage.getItem(`${BASE}.${testUser.id}`)).toBeNull()
    expect(queue.load()).toEqual({})
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('keeps its snapshot the same object until the stored text changes', () => {
    const queue = store()
    queue.write({ a: 1 })
    const first = queue.snapshot()

    expect(queue.snapshot()).toBe(first)
    queue.write({ a: 2 })
    expect(queue.snapshot()).not.toBe(first)
    expect(queue.snapshot()).toEqual({ a: 2 })
  })

  it('hears the owner\'s key changing in another tab, and a cleared storage', () => {
    const queue = store()
    const listener = vi.fn()
    const stop = queue.subscribe(listener)

    window.dispatchEvent(new StorageEvent('storage', { key: `${BASE}.${testUser.id + 1}` }))
    window.dispatchEvent(new StorageEvent('storage', { key: `${BASE}.${testUser.id}` }))
    window.dispatchEvent(new StorageEvent('storage', { key: null }))
    stop()
    window.dispatchEvent(new StorageEvent('storage', { key: null }))

    expect(listener).toHaveBeenCalledTimes(2)
  })
})

describe('what phones already keep', () => {
  it('is read under the keys it was stored with', () => {
    const owned = (base: string, value: unknown) => localStorage.setItem(`${base}.${testUser.id}`, JSON.stringify(value))
    owned('atleoplan.pendingSessions', { 'session-1': { exercises: [] } })
    owned('atleoplan.pendingPreferences', { theme: 'dark' })

    expect(loadPending()).toEqual({ 'session-1': { exercises: [] } })
    expect(pendingSnapshot()).toEqual({ 'session-1': { exercises: [] } })
    expect(loadPendingPreferences()).toEqual({ theme: 'dark' })
  })

  it('is written under the same keys', () => {
    addPending('session-1', { exercises: [] } as unknown as SessionInput)

    expect(Object.keys(localStorage).filter(key => key.startsWith('atleoplan.pending'))).toEqual([`atleoplan.pendingSessions.${testUser.id}`])
  })
})
