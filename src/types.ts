export type InteractionType = 'meeting' | 'call' | 'email' | 'conference'

export type Contact = {
  id: string
  name: string
  company: string
  role: string
  howWeKnow: string
  notes: string
  /** Full or partial LinkedIn profile URL */
  linkedInUrl?: string
  email?: string
  phone?: string
  createdAt: string
}

export type Interaction = {
  id: string
  contactId: string
  date: string
  type: InteractionType
  notes: string
}

export type AppData = {
  contacts: Contact[]
  interactions: Interaction[]
}
