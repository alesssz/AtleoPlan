/*
 * Saves the plan as `<name>.atleoplan.json`, for Import plan on another server
 * or account. Not a mutation: the file is fetched on tap, never cached.
 */
import { useState } from 'react'
import { fetchPlanFile, type Plan } from '@/api/plans'
import { downloadJson, fileNameOf } from '@/lib/download'

/**
 * @param plan its name names the file
 * @returns whether the file is being fetched, whether the last try failed, and the action
 */
export function useExportPlan(plan: Pick<Plan, 'id' | 'name'>) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function exportPlan() {
    setBusy(true)
    setFailed(false)
    try {
      downloadJson(`${fileNameOf(plan.name)}.atleoplan.json`, await fetchPlanFile(plan.id))
    }
    catch {
      setFailed(true)
    }
    finally {
      setBusy(false)
    }
  }

  return { busy, failed, exportPlan }
}
