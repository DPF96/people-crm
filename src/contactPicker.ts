/** Fields we map from the device Contact Picker into our form. */
export type PickedContactFormValues = {
  name: string
  company: string
  role: string
  email: string
  phone: string
}

const DESIRED_PROPS = ['name', 'email', 'tel', 'organization', 'jobTitle'] as const

function firstNonEmpty(values: unknown): string {
  if (!Array.isArray(values)) return ''
  for (const v of values) {
    if (typeof v === 'string') {
      const t = v.trim()
      if (t) return t
    }
  }
  return ''
}

function formatName(names: unknown): string {
  if (!Array.isArray(names)) return ''
  return names
    .map((n) => (typeof n === 'string' ? n.trim() : ''))
    .filter(Boolean)
    .join(' ')
}

async function resolveSelectableProperties(): Promise<string[]> {
  const cm = navigator.contacts
  if (!cm) return []

  if (typeof cm.getProperties === 'function') {
    try {
      const supported = await cm.getProperties()
      const set = new Set(supported)
      return DESIRED_PROPS.filter((p) => set.has(p))
    } catch {
      return ['name', 'email', 'tel']
    }
  }

  return ['name', 'email', 'tel']
}

export function isContactPickerSupported(): boolean {
  if (typeof window === 'undefined') return false
  if (!window.isSecureContext) return false
  const cm = navigator.contacts
  return Boolean(cm && typeof cm.select === 'function')
}

/**
 * Opens the system contact picker (user gesture required).
 * @returns Mapped field values, or `null` if cancelled, unsupported, empty selection, or error.
 */
export async function pickContactForForm(): Promise<PickedContactFormValues | null> {
  if (!isContactPickerSupported()) return null

  const cm = navigator.contacts
  if (!cm) return null

  let props: string[]
  try {
    props = await resolveSelectableProperties()
  } catch {
    props = ['name', 'email', 'tel']
  }

  if (props.length === 0) return null

  let selected: ContactPickerSelection[]
  try {
    selected = await cm.select(props, { multiple: false })
  } catch {
    return null
  }

  if (!selected?.length) return null

  const row = selected[0] as ContactPickerSelection

  return {
    name: formatName(row.name),
    company: firstNonEmpty(row.organization),
    role: firstNonEmpty(row.jobTitle),
    email: firstNonEmpty(row.email),
    phone: firstNonEmpty(row.tel),
  }
}
