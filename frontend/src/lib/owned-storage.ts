/*
 * JSON values in localStorage, each user's under keys of their own
 * (deviceOwner()). Every access is guarded: a private window, or full or
 * blocked storage, throws, and the app must still run on what is on screen.
 * The keys already on phones never change, or what they keep is lost.
 */
import { deviceOwner, ownedKey } from './device-owner'

function readText(key: string | null): string | null {
  if (key === null) return null
  try {
    return localStorage.getItem(key)
  }
  catch {
    return null
  }
}

function parse<T>(text: string | null): T | null {
  if (text === null) return null
  try {
    // Trusted: only the app writes these keys
    return JSON.parse(text) as T
  }
  catch {
    return null
  }
}

/**
 * @param key the full key, already the owner's; null when nobody is signed in
 * @returns the value, or null when missing or unreadable
 */
export function readStored<T>(key: string | null): T | null {
  return parse<T>(readText(key))
}

/**
 * @param key the full key, already the owner's; null drops the write
 * @param value null removes the key
 */
export function writeStored(key: string | null, value: unknown): void {
  if (key === null) return
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  }
  catch {
    // Storage blocked or full: the value lives only on screen
  }
}

/**
 * @param base the key without its owner, such as "atleoplan.activeSession"
 * @param owner the signed-in user's when not given
 */
export function readOwned<T>(base: string, owner: number | null = deviceOwner()): T | null {
  return readStored<T>(ownedKey(base, owner))
}

/**
 * @param base the key without its owner
 * @param value null removes the key
 * @param owner the signed-in user's when not given
 */
export function writeOwned(base: string, value: unknown, owner: number | null = deviceOwner()): void {
  writeStored(ownedKey(base, owner), value)
}

/** One value per user that screens follow as it changes: a queue waiting for the network. */
export interface OwnedStore<T> {
  /** @returns the owner's value, `empty` when none */
  load: (owner?: number | null) => T
  /** Replaces the owner's value, removing the key when empty, and tells the listeners. */
  write: (value: T, owner?: number | null) => void
  /**
   * Called after every write here, and every change in another tab (`storage`
   * event, also fired when another tab clears the storage).
   * @returns the function that stops listening
   */
  subscribe: (listener: () => void) => () => void
  /** load(), but the same object until the stored text changes, as useSyncExternalStore needs. */
  snapshot: () => T
}

/**
 * @param base the key without its owner
 * @param empty the value when nothing is stored
 * @param isEmpty whether a value is worth no key
 */
export function createOwnedStore<T>(base: string, empty: T, isEmpty: (value: T) => boolean): OwnedStore<T> {
  const listeners = new Set<() => void>()
  let cache: { text: string | null, value: T } = { text: null, value: empty }

  return {
    load: (owner = deviceOwner()) => readOwned<T>(base, owner) ?? empty,

    write: (value, owner = deviceOwner()) => {
      const key = ownedKey(base, owner)
      if (key === null) return
      writeStored(key, isEmpty(value) ? null : value)
      listeners.forEach(listener => listener())
    },

    subscribe: (listener) => {
      const onStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === ownedKey(base)) listener()
      }
      listeners.add(listener)
      window.addEventListener('storage', onStorage)
      return () => {
        listeners.delete(listener)
        window.removeEventListener('storage', onStorage)
      }
    },

    snapshot: () => {
      const text = readText(ownedKey(base))
      if (text !== cache.text) cache = { text, value: parse<T>(text) ?? empty }
      return cache.value
    },
  }
}
