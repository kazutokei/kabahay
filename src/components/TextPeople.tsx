'use client'
import { BookUser, Check, MessageSquareText, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import type { Key } from '@/lib/i18n'
import { focusOnShow } from '@/lib/on-show'
import { addPeople, cleanPhone, PEOPLE_MAX, PERSON_NAME_MAX, pickContacts, setPeople, showPhone, smsLink, useCanPick, usePeople, usePeopleSaved, type Person } from '@/lib/people'
import { useSettings } from '@/lib/settings'
import { Field } from './Field'

/**
 * The people to text. With a `message`, each one gets a button that opens the phone's own messaging app.
 * One person at a time on purpose: a group text is often sent over data, which may be down.
 */
export function TextPeople({ message }: { message?: string }) {
  const { t } = useSettings()
  const people = usePeople()
  const saved = usePeopleSaved()
  const canPick = useCanPick()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<{ name?: Key; phone?: Key }>({})
  const [problem, setProblem] = useState<Key | null>(null)
  const [opened, setOpened] = useState<string[]>([])
  /** Just removed, so a slip can be undone. */
  const [gone, setGone] = useState<{ person: Person; at: number } | null>(null)
  const addButton = useRef<HTMLButtonElement>(null)

  const close = () => {
    setAdding(false)
    setName('')
    setPhone('')
    setErrors({})
    requestAnimationFrame(() => addButton.current?.focus())
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    const number = cleanPhone(phone)
    const found: typeof errors = {
      ...(!name.trim() && { name: 'error.required' as const }),
      ...(!number ? { phone: 'people.badPhone' as const } : people.some((p) => p.phone === number) && { phone: 'people.have' as const }),
    }
    setErrors(found)
    if (found.name || found.phone) return document.getElementById(found.name ? 'person-name' : 'person-phone')?.focus()
    setPeople(addPeople(people, [{ name, phone }]).people)
    setGone(null)
    close()
  }
  const pick = async () => {
    setProblem(null)
    try {
      const result = addPeople(people, await pickContacts())
      if (result.people.length > people.length) {
        setPeople(result.people)
        setGone(null)
      }
      if (result.full) setProblem('people.full')
      else if (result.skipped) setProblem('people.noMobile')
    } catch {
      setProblem('people.pickFailed')
    }
  }
  const remove = (person: Person) => {
    setGone({ person, at: people.indexOf(person) })
    setPeople(people.filter((p) => p !== person))
    setProblem(null)
  }
  const undo = () => {
    if (!gone) return
    setPeople([...people.slice(0, gone.at), gone.person, ...people.slice(gone.at)])
    setGone(null)
    requestAnimationFrame(() => addButton.current?.focus())
  }

  const quiet = message !== undefined && people.length === 0 && !adding
  return (
    <section aria-label={t('people.title')} className={message === undefined ? 'mx-auto grid w-full max-w-2xl gap-3' : 'grid gap-3'}>
      {quiet ? (
        <p>{t('people.why')}</p>
      ) : (
        <div>
          <h2 className="h2">{t('people.title')}</h2>
          <p className="mt-0.5 text-muted">{t(message === undefined ? 'people.help' : 'people.how')}</p>
        </div>
      )}
      {people.length > 0 && (
        <ul className="border-t border-line">
          {people.map((p) => (
            <li key={p.phone} className="flex items-center justify-between gap-3 border-b border-line py-2">
              <div className="min-w-0">
                <p className="font-semibold wrap-anywhere">{p.name}</p>
                <p className="text-sm text-muted tabular-nums">{showPhone(p.phone)}</p>
                {message !== undefined && (
                  <p role="status" className="text-sm font-semibold">
                    {opened.includes(p.phone) && t('people.opened')}
                  </p>
                )}
              </div>
              {message === undefined ? (
                <button type="button" className="btn btn-outline flex-none px-3.5" aria-label={t('people.remove', { name: p.name })} onClick={() => remove(p)}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              ) : (
                <a href={smsLink(p.phone, message)} className="btn btn-main flex-none" aria-label={t('people.text', { name: p.name })} onClick={() => setOpened([...opened, p.phone])}>
                  {opened.includes(p.phone) ? <Check size={18} aria-hidden="true" /> : <MessageSquareText size={18} aria-hidden="true" />}
                  {t('people.textShort')}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      {gone && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-panel py-1 pr-2 pl-3">
          <p role="status" className="min-w-0 font-semibold wrap-anywhere">
            {t('people.removed', { name: gone.person.name })}
          </p>
          <button key={gone.person.phone} ref={focusOnShow} type="button" className="link flex-none px-2" onClick={undo}>
            {t('people.undo')}
          </button>
        </div>
      )}
      {!saved && people.length > 0 && <p className="error">{t('people.notSaved')}</p>}

      {adding ? (
        <form aria-label={t('people.add')} noValidate onSubmit={save} className="grid gap-3 rounded-lg border border-line bg-card p-3">
          <Field id="person-name" label={t('people.name')} error={errors.name && t(errors.name)}>
            <input
              id="person-name"
              ref={focusOnShow}
              className="field"
              maxLength={PERSON_NAME_MAX}
              autoComplete="off"
              aria-invalid={!!errors.name}
              aria-describedby="person-name-error"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field id="person-phone" label={t('people.phone')} error={errors.phone && t(errors.phone)}>
            <input
              id="person-phone"
              type="tel"
              className="field tabular-nums"
              maxLength={24}
              autoComplete="off"
              placeholder="0917 123 4567"
              aria-invalid={!!errors.phone}
              aria-describedby="person-phone-error"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-main">
              {t('people.save')}
            </button>
            <button type="button" className="btn btn-outline" onClick={close}>
              {t('report.cancel')}
            </button>
          </div>
        </form>
      ) : people.length >= PEOPLE_MAX ? (
        <p className="text-sm text-muted">{t('people.full')}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button ref={addButton} type="button" className="btn btn-outline" onClick={() => setAdding(true)}>
            <Plus size={18} aria-hidden="true" />
            {t('people.add')}
          </button>
          {canPick && (
            <button type="button" className="btn btn-outline" onClick={() => void pick()}>
              <BookUser size={18} aria-hidden="true" />
              {t('people.pick')}
            </button>
          )}
        </div>
      )}
      {problem && (
        <p role="alert" className="error">
          {t(problem)}
        </p>
      )}
    </section>
  )
}
