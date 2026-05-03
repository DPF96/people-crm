import { useCallback, useMemo, useState } from 'react'
import { useAppData } from './useAppData'
import type { Contact, Interaction, InteractionType } from './types'
import { isContactPickerSupported, pickContactForForm } from './contactPicker'
import {
  daysSinceDate,
  formatInteractionType,
  healthFromDaysSince,
  lastInteractionDateForContact,
  linkedInHref,
  sortContactsByStalestFirst,
  todayISODate,
} from './utils'

type Screen =
  | { name: 'list' }
  | { name: 'add-contact' }
  | { name: 'contact'; id: string }
  | { name: 'log'; contactId: string }

const INTERACTION_TYPES: InteractionType[] = ['meeting', 'call', 'email', 'conference']

function HealthBadge({ days }: { days: number | null }) {
  const h = healthFromDaysSince(days)
  const label =
    days === null
      ? 'No touchpoints yet'
      : days === 0
        ? 'Today'
        : days === 1
          ? '1 day'
          : `${days} days`
  return (
    <span className={`health health--${h}`} title={label}>
      <span className="health__dot" aria-hidden />
      <span className="health__text">{label}</span>
    </span>
  )
}

export default function App() {
  const {
    contacts,
    interactions,
    addContact,
    updateContact,
    addInteraction,
    interactionsForContact,
    getContact,
  } = useAppData()

  const [screen, setScreen] = useState<Screen>({ name: 'list' })

  const sortedContacts = useMemo(
    () => sortContactsByStalestFirst(contacts, interactions),
    [contacts, interactions],
  )

  const goList = useCallback(() => setScreen({ name: 'list' }), [])

  return (
    <div className="app">
      {screen.name === 'list' && (
        <HomeScreen
          contacts={sortedContacts}
          interactions={interactions}
          onAdd={() => setScreen({ name: 'add-contact' })}
          onOpen={(id) => setScreen({ name: 'contact', id })}
        />
      )}
      {screen.name === 'add-contact' && (
        <AddContactScreen
          onCancel={goList}
          onSave={(fields) => {
            addContact(fields)
            goList()
          }}
        />
      )}
      {screen.name === 'contact' && (
        <ContactDetailScreen
          key={screen.id}
          contactId={screen.id}
          getContact={getContact}
          updateContact={updateContact}
          interactions={interactionsForContact(screen.id)}
          onBack={goList}
          onLog={() => setScreen({ name: 'log', contactId: screen.id })}
        />
      )}
      {screen.name === 'log' && (
        <LogInteractionScreen
          contact={getContact(screen.contactId)}
          onCancel={() => setScreen({ name: 'contact', id: screen.contactId })}
          onSave={(date, type, notes) => {
            addInteraction(screen.contactId, date, type, notes)
            setScreen({ name: 'contact', id: screen.contactId })
          }}
        />
      )}
    </div>
  )
}

function HomeScreen({
  contacts,
  interactions,
  onAdd,
  onOpen,
}: {
  contacts: Contact[]
  interactions: Interaction[]
  onAdd: () => void
  onOpen: (id: string) => void
}) {
  return (
    <>
      <header className="topbar">
        <h1 className="topbar__title">People</h1>
        <button type="button" className="btn btn--primary" onClick={onAdd}>
          Add contact
        </button>
      </header>
      <main className="main">
        {contacts.length === 0 ? (
          <p className="empty">
            No contacts yet. Add someone you want to stay in touch with — they will sort by how long
            it has been since you last logged an interaction.
          </p>
        ) : (
          <ul className="contact-list" role="list">
            {contacts.map((c) => {
              const last = lastInteractionDateForContact(c.id, interactions)
              const days = last ? daysSinceDate(last) : null
              return (
                <li key={c.id}>
                  <button type="button" className="contact-row" onClick={() => onOpen(c.id)}>
                    <span className={`contact-row__health contact-row__health--${healthFromDaysSince(days)}`} aria-hidden />
                    <span className="contact-row__body">
                      <span className="contact-row__name">{c.name}</span>
                      {(c.company || c.role) && (
                        <span className="contact-row__meta">
                          {[c.role, c.company].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </span>
                    <HealthBadge days={days} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </>
  )
}

function AddContactScreen({
  onCancel,
  onSave,
}: {
  onCancel: () => void
  onSave: (fields: Omit<Contact, 'id' | 'createdAt'>) => void
}) {
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [linkedInUrl, setLinkedInUrl] = useState('')
  const [howWeKnow, setHowWeKnow] = useState('')
  const [notes, setNotes] = useState('')
  const [pickerBusy, setPickerBusy] = useState(false)

  const contactPickerAvailable = isContactPickerSupported()

  const canSave = name.trim().length > 0

  const onImportFromContacts = async () => {
    setPickerBusy(true)
    try {
      const picked = await pickContactForForm()
      if (!picked) return
      if (picked.name) setName(picked.name)
      if (picked.company) setCompany(picked.company)
      if (picked.role) setRole(picked.role)
      if (picked.email) setEmail(picked.email)
      if (picked.phone) setPhone(picked.phone)
    } finally {
      setPickerBusy(false)
    }
  }

  return (
    <>
      <header className="topbar topbar--split">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <h1 className="topbar__title topbar__title--sm">New contact</h1>
        <span className="topbar__spacer" />
      </header>
      <main className="main main--form">
        {contactPickerAvailable ? (
          <button
            type="button"
            className="btn btn--block"
            disabled={pickerBusy}
            aria-busy={pickerBusy}
            onClick={() => void onImportFromContacts()}
          >
            {pickerBusy ? 'Opening contacts…' : 'Import from Contacts'}
          </button>
        ) : (
          <p className="import-fallback muted">
            Import from Contacts is available on iPhone in Safari when the Contact Picker is supported.
            Here you can add details manually.
          </p>
        )}

        <label className="field">
          <span className="field__label">Name</span>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rivera"
            autoComplete="name"
            enterKeyHint="next"
          />
        </label>
        <label className="field">
          <span className="field__label">Company</span>
          <input
            className="input"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Acme Inc."
            enterKeyHint="next"
          />
        </label>
        <label className="field">
          <span className="field__label">Role</span>
          <input
            className="input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Product lead"
            enterKeyHint="next"
          />
        </label>
        <label className="field">
          <span className="field__label">Email</span>
          <input
            className="input"
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            enterKeyHint="next"
          />
        </label>
        <label className="field">
          <span className="field__label">Phone</span>
          <input
            className="input"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 …"
            enterKeyHint="next"
          />
        </label>
        <label className="field">
          <span className="field__label">LinkedIn URL</span>
          <input
            className="input"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={linkedInUrl}
            onChange={(e) => setLinkedInUrl(e.target.value)}
            placeholder="https://www.linkedin.com/in/…"
            enterKeyHint="next"
          />
        </label>
        <label className="field">
          <span className="field__label">How we know each other</span>
          <input
            className="input"
            value={howWeKnow}
            onChange={(e) => setHowWeKnow(e.target.value)}
            placeholder="Met at a meetup, former colleague…"
            enterKeyHint="next"
          />
        </label>
        <label className="field">
          <span className="field__label">Notes</span>
          <textarea
            className="input input--area"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Context you want to remember"
            rows={4}
          />
        </label>
        <button
          type="button"
          className="btn btn--primary btn--block"
          disabled={!canSave}
          onClick={() =>
            onSave({
              name: name.trim(),
              company: company.trim(),
              role: role.trim(),
              howWeKnow: howWeKnow.trim(),
              notes: notes.trim(),
              ...(linkedInUrl.trim() ? { linkedInUrl: linkedInUrl.trim() } : {}),
              ...(email.trim() ? { email: email.trim() } : {}),
              ...(phone.trim() ? { phone: phone.trim() } : {}),
            })
          }
        >
          Save contact
        </button>
      </main>
    </>
  )
}

function ContactDetailScreen({
  contactId,
  getContact,
  updateContact,
  interactions,
  onBack,
  onLog,
}: {
  contactId: string
  getContact: (id: string) => Contact | null
  updateContact: (id: string, fields: Omit<Contact, 'id' | 'createdAt'>) => void
  interactions: Interaction[]
  onBack: () => void
  onLog: () => void
}) {
  const c = getContact(contactId)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [linkedInUrl, setLinkedInUrl] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [howWeKnow, setHowWeKnow] = useState('')
  const [notes, setNotes] = useState('')

  if (!c) {
    return (
      <>
        <header className="topbar topbar--split">
          <button type="button" className="btn btn--ghost" onClick={onBack}>
            Back
          </button>
        </header>
        <main className="main">
          <p className="muted">Contact not found.</p>
        </main>
      </>
    )
  }

  const last = interactions[0]?.date ?? null
  const days = last ? daysSinceDate(last) : null

  const beginEdit = () => {
    setName(c.name)
    setCompany(c.company)
    setRole(c.role)
    setLinkedInUrl(c.linkedInUrl?.trim() ?? '')
    setEmail(c.email?.trim() ?? '')
    setPhone(c.phone?.trim() ?? '')
    setHowWeKnow(c.howWeKnow)
    setNotes(c.notes)
    setEditing(true)
  }

  const cancelEdit = () => setEditing(false)

  const commitEdit = () => {
    const n = name.trim()
    if (!n) return
    updateContact(contactId, {
      name: n,
      company: company.trim(),
      role: role.trim(),
      howWeKnow: howWeKnow.trim(),
      notes: notes.trim(),
      ...(linkedInUrl.trim() ? { linkedInUrl: linkedInUrl.trim() } : {}),
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
    })
    setEditing(false)
  }

  const canSave = name.trim().length > 0

  if (editing) {
    return (
      <>
        <header className="topbar topbar--split">
          <button type="button" className="btn btn--ghost" onClick={cancelEdit}>
            Cancel
          </button>
          <h1 className="topbar__title topbar__title--sm">Edit contact</h1>
          <span className="topbar__spacer" aria-hidden />
        </header>
        <main className="main main--form main--detail-edit">
          <label className="field">
            <span className="field__label">Name</span>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              enterKeyHint="next"
            />
          </label>
          <label className="field">
            <span className="field__label">Company</span>
            <input
              className="input"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              enterKeyHint="next"
            />
          </label>
          <label className="field">
            <span className="field__label">Role</span>
            <input
              className="input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              enterKeyHint="next"
            />
          </label>
          <label className="field">
            <span className="field__label">Email</span>
            <input
              className="input"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              enterKeyHint="next"
            />
          </label>
          <label className="field">
            <span className="field__label">Phone</span>
            <input
              className="input"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              enterKeyHint="next"
            />
          </label>
          <label className="field">
            <span className="field__label">LinkedIn URL</span>
            <input
              className="input"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={linkedInUrl}
              onChange={(e) => setLinkedInUrl(e.target.value)}
              placeholder="https://www.linkedin.com/in/…"
              enterKeyHint="next"
            />
          </label>
          <label className="field">
            <span className="field__label">How we know each other</span>
            <input
              className="input"
              value={howWeKnow}
              onChange={(e) => setHowWeKnow(e.target.value)}
              enterKeyHint="next"
            />
          </label>
          <label className="field">
            <span className="field__label">Notes</span>
            <textarea
              className="input input--area"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
            />
          </label>
          <button
            type="button"
            className="btn btn--primary btn--block"
            disabled={!canSave}
            onClick={commitEdit}
          >
            Save
          </button>
        </main>
      </>
    )
  }

  return (
    <>
      <header className="topbar topbar--split">
        <button type="button" className="btn btn--ghost" onClick={onBack}>
          People
        </button>
        <HealthBadge days={days} />
      </header>
      <main className="main main--detail">
        <div className="detail-head">
          <h1 className="detail-head__name">{c.name}</h1>
          {(c.company || c.role) && (
            <p className="detail-head__line">{[c.role, c.company].filter(Boolean).join(' · ')}</p>
          )}
        </div>

        <button type="button" className="btn btn--block" onClick={beginEdit}>
          Edit
        </button>

        {c.email?.trim() || c.phone?.trim() ? (
          <section className="card">
            <h2 className="card__label">Email &amp; phone</h2>
            <div className="reach-links">
              {c.email?.trim() ? (
                <a className="reach-links__item" href={`mailto:${c.email.trim()}`}>
                  {c.email.trim()}
                </a>
              ) : null}
              {c.phone?.trim() ? (
                <a className="reach-links__item" href={`tel:${c.phone.trim()}`}>
                  {c.phone.trim()}
                </a>
              ) : null}
            </div>
          </section>
        ) : null}

        {c.linkedInUrl?.trim() ? (
          <section className="card">
            <h2 className="card__label">LinkedIn</h2>
            <p className="card__body card__body--flush">
              <a
                className="link-external"
                href={linkedInHref(c.linkedInUrl)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {c.linkedInUrl.trim()}
              </a>
            </p>
          </section>
        ) : null}

        {c.howWeKnow ? (
          <section className="card">
            <h2 className="card__label">How we know each other</h2>
            <p className="card__body">{c.howWeKnow}</p>
          </section>
        ) : null}

        {c.notes ? (
          <section className="card">
            <h2 className="card__label">Notes</h2>
            <p className="card__body">{c.notes}</p>
          </section>
        ) : null}

        <button type="button" className="btn btn--primary btn--block" onClick={onLog}>
          Log interaction
        </button>

        <h2 className="section-title">History</h2>
        {interactions.length === 0 ? (
          <p className="muted">No interactions logged yet.</p>
        ) : (
          <ol className="timeline">
            {interactions.map((i) => (
              <li key={i.id} className="timeline__item">
                <div className="timeline__date">{i.date}</div>
                <div className="timeline__type">{formatInteractionType(i.type)}</div>
                {i.notes ? <p className="timeline__notes">{i.notes}</p> : null}
              </li>
            ))}
          </ol>
        )}
      </main>
    </>
  )
}

function LogInteractionScreen({
  contact,
  onCancel,
  onSave,
}: {
  contact: Contact | null
  onCancel: () => void
  onSave: (date: string, type: InteractionType, notes: string) => void
}) {
  const [date, setDate] = useState(todayISODate)
  const [type, setType] = useState<InteractionType>('meeting')
  const [notes, setNotes] = useState('')

  if (!contact) {
    return (
      <>
        <header className="topbar topbar--split">
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Back
          </button>
        </header>
        <main className="main">
          <p className="muted">Contact not found.</p>
        </main>
      </>
    )
  }

  return (
    <>
      <header className="topbar topbar--split">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <h1 className="topbar__title topbar__title--sm">Log touch</h1>
        <span className="topbar__spacer" />
      </header>
      <main className="main main--form">
        <p className="log-for">
          For <strong>{contact.name}</strong>
        </p>
        <label className="field">
          <span className="field__label">Date</span>
          <input
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <fieldset className="field">
          <legend className="field__label">Type</legend>
          <div className="type-grid">
            {INTERACTION_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                className={`type-chip ${type === t ? 'type-chip--on' : ''}`}
                onClick={() => setType(t)}
              >
                {formatInteractionType(t)}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="field">
          <span className="field__label">Notes</span>
          <textarea
            className="input input--area"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What happened?"
            rows={3}
          />
        </label>
        <button type="button" className="btn btn--primary btn--block" onClick={() => onSave(date, type, notes)}>
          Save interaction
        </button>
      </main>
    </>
  )
}
