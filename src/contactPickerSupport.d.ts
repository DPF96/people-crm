/** Contact Picker API (limited browser support; not in default lib.dom). */

interface ContactPickerSelection {
  name?: string[]
  email?: string[]
  tel?: string[]
  address?: unknown[]
  icon?: Blob[]
  organization?: string[]
  jobTitle?: string[]
  [key: string]: unknown
}

interface ContactsManager {
  getProperties(): Promise<string[]>
  select(properties: string[], options?: { multiple?: boolean }): Promise<ContactPickerSelection[]>
}

interface Navigator {
  contacts?: ContactsManager
}
