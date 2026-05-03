import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadData, saveData } from './storage'
import type { Contact, Interaction, InteractionType } from './types'

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

export function useAppData() {
  const [data, setData] = useState(() => loadData())

  useEffect(() => {
    saveData(data)
  }, [data])

  const contacts = data.contacts
  const interactions = data.interactions

  const addContact = useCallback((fields: Omit<Contact, 'id' | 'createdAt'>) => {
    const c: Contact = {
      ...fields,
      id: newId(),
      createdAt: new Date().toISOString(),
    }
    setData((prev) => ({ ...prev, contacts: [...prev.contacts, c] }))
    return c.id
  }, [])

  const updateContact = useCallback((id: string, fields: Omit<Contact, 'id' | 'createdAt'>) => {
    setData((prev) => ({
      ...prev,
      contacts: prev.contacts.map((contact) => {
        if (contact.id !== id) return contact
        const next: Contact = {
          ...contact,
          name: fields.name.trim(),
          company: fields.company.trim(),
          role: fields.role.trim(),
          howWeKnow: fields.howWeKnow.trim(),
          notes: fields.notes.trim(),
        }
        if (fields.linkedInUrl?.trim()) {
          next.linkedInUrl = fields.linkedInUrl.trim()
        } else {
          delete next.linkedInUrl
        }
        if (fields.email?.trim()) {
          next.email = fields.email.trim()
        } else {
          delete next.email
        }
        if (fields.phone?.trim()) {
          next.phone = fields.phone.trim()
        } else {
          delete next.phone
        }
        return next
      }),
    }))
  }, [])

  const addInteraction = useCallback(
    (contactId: string, date: string, type: InteractionType, notes: string) => {
      const i: Interaction = {
        id: newId(),
        contactId,
        date,
        type,
        notes: notes.trim(),
      }
      setData((prev) => ({ ...prev, interactions: [...prev.interactions, i] }))
    },
    [],
  )

  const interactionsForContact = useCallback(
    (contactId: string) =>
      interactions
        .filter((i) => i.contactId === contactId)
        .sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date))),
    [interactions],
  )

  const getContact = useCallback(
    (id: string) => contacts.find((c) => c.id === id) ?? null,
    [contacts],
  )

  return useMemo(
    () => ({
      contacts,
      interactions,
      addContact,
      updateContact,
      addInteraction,
      interactionsForContact,
      getContact,
    }),
    [contacts, interactions, addContact, updateContact, addInteraction, interactionsForContact, getContact],
  )
}
