import type { AppData } from './types'

const STORAGE_KEY = 'relationship-crm-v1'

const empty: AppData = { contacts: [], interactions: [] }

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...empty, contacts: [], interactions: [] }
    const parsed = JSON.parse(raw) as AppData
    if (!parsed || !Array.isArray(parsed.contacts) || !Array.isArray(parsed.interactions)) {
      return { ...empty }
    }
    return {
      contacts: parsed.contacts,
      interactions: parsed.interactions,
    }
  } catch {
    return { ...empty }
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}
