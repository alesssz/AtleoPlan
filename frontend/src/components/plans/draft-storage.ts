/*
 * The plan editor's draft, kept in localStorage per plan and per user
 * (deviceOwner()) so that leaving the editor or closing the tab loses
 * nothing; a save or "Discard changes" removes it.
 */
import { ownedKey } from '@/lib/device-owner'
import { readStored, writeStored } from '@/lib/owned-storage'
import type { PlanDraft } from './plan-draft'

const PREFIX = 'atleoplan.planDraft.'

export interface StoredDraft {
  draft: PlanDraft
  savedAt: string
}

/**
 * The key of a plan's draft for the user signed in: its id, or "new" for the
 * plan being created. One new plan at a time is enough.
 * @param planId the plan's UUID, or undefined for a new plan
 * @returns null when nobody is signed in: the draft is then never kept
 */
export function draftKey(planId: string | undefined): string | null {
  return ownedKey(PREFIX + (planId ?? 'new'))
}

/**
 * @returns the draft, or null when there is none, or it cannot be read
 */
export function loadDraft(key: string | null): StoredDraft | null {
  const stored = readStored<StoredDraft>(key)
  if (stored === null) return null
  // A draft kept before plans had a duration lacks its two fields
  const draft: PlanDraft = { ...stored.draft }
  draft.durationWeeks ??= ''
  draft.startsOn ??= ''
  return { ...stored, draft }
}

export function storeDraft(key: string | null, draft: PlanDraft): void {
  writeStored(key, { draft, savedAt: new Date().toISOString() } satisfies StoredDraft)
}

/**
 * Forgets a draft: after a save, or "Discard changes".
 */
export function clearDraft(key: string | null): void {
  writeStored(key, null)
}
