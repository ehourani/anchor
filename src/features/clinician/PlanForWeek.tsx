import { useId, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

import { starterLibrary, type SampleAnchor, type SampleClient } from './sampleClients'

// Choosing a few anchors together in session and assigning them for the week.
// Deliberately has no done/not-done state: a plan is an invitation, and the page
// never compares it with what the client went on to use. Mock only: "assigning"
// changes local state and goes nowhere.

export type PlanItem = { anchor: SampleAnchor; when: string }
export type Plan = { items: PlanItem[]; assigned: boolean }

const inputClass =
  'w-full rounded-xl border border-input bg-card px-3 py-2 text-base placeholder:text-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'

export function PlanForWeek({
  client,
  plan,
  onChange,
}: {
  client: SampleClient
  plan: Plan
  onChange: (plan: Plan) => void
}) {
  const [adding, setAdding] = useState(false)
  const { items, assigned } = plan
  // Any edit makes it a draft again until it's assigned.
  const edit = (next: PlanItem[]) => onChange({ items: next, assigned: false })

  const add = (anchor: SampleAnchor) => {
    edit([...items, { anchor, when: '' }])
    setAdding(false)
  }

  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-semibold">Plan for the week</h2>
      <p className="mt-0.5 text-sm leading-relaxed text-foreground/70">
        Choose a few anchors together. {client.name} can change or remove any of
        them, and there’s nothing to check off.
      </p>

      {items.length === 0 ? (
        <p className="mt-4 text-foreground/70">Nothing planned yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border/70">
          {items.map((item) => (
            <li
              key={item.anchor.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 first:pt-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
            >
              <div>
                <p className="font-semibold">{item.anchor.title}</p>
                {item.anchor.steps && (
                  <p className="text-sm text-foreground/70">{item.anchor.steps}</p>
                )}
              </div>
              <input
                value={item.when}
                onChange={(e) =>
                  edit(
                    items.map((i) =>
                      i === item ? { ...i, when: e.target.value } : i,
                    ),
                  )
                }
                aria-label={`When ${item.anchor.title} might help`}
                placeholder="When it might help (optional)"
                className={`${inputClass} col-span-2 row-start-2 sm:col-span-1 sm:row-start-1 sm:col-start-2`}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${item.anchor.title}`}
                onClick={() => edit(items.filter((i) => i !== item))}
                className="col-start-2 row-start-1 sm:col-start-3"
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <AnchorPicker
          client={client}
          chosen={items.map((i) => i.anchor.id)}
          onAdd={add}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={() => setAdding(true)}>
            <Plus />
            Add an anchor
          </Button>
          {items.length > 0 && !assigned && (
            <Button onClick={() => onChange({ items, assigned: true })}>
              Assign to {client.name}
            </Button>
          )}
          <p role="status" className="flex items-center gap-1.5 text-sm font-semibold">
            {assigned && items.length > 0 && (
              <>
                <Check className="size-4 text-primary" aria-hidden="true" />
                Assigned for this week
              </>
            )}
          </p>
        </div>
      )}
    </Card>
  )
}

function AnchorPicker({
  client,
  chosen,
  onAdd,
  onCancel,
}: {
  client: SampleClient
  chosen: string[]
  onAdd: (anchor: SampleAnchor) => void
  onCancel: () => void
}) {
  const id = useId()
  const [search, setSearch] = useState('')
  const [writing, setWriting] = useState(false)
  const [title, setTitle] = useState('')
  const [steps, setSteps] = useState('')

  const matches = (a: SampleAnchor) =>
    !chosen.includes(a.id) &&
    a.title.toLowerCase().includes(search.trim().toLowerCase())
  const theirs = client.toolkit.filter(matches)
  const others = starterLibrary.filter(
    (a) => matches(a) && !client.toolkit.some((t) => t.id === a.id),
  )
  // Without sharing we don't know what's in their toolkit, so don't imply it.
  const groups = client.sharing.activity
    ? [
        { label: 'In their toolkit', anchors: theirs },
        { label: 'New to their toolkit', anchors: others },
      ]
    : [{ label: 'Starter anchors', anchors: others }]

  return (
    <div className="mt-4 rounded-xl bg-background p-4">
      {writing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!title.trim()) return
            onAdd({
              id: `written-${crypto.randomUUID()}`,
              title: title.trim(),
              steps: steps.trim() || undefined,
              situations: [],
            })
          }}
          className="space-y-3"
        >
          <div>
            <label htmlFor={`${id}-title`} className="text-sm font-semibold">
              Name of the anchor
            </label>
            <input
              id={`${id}-title`}
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>
          <div>
            <label htmlFor={`${id}-steps`} className="text-sm font-semibold">
              What to do (optional)
            </label>
            <textarea
              id={`${id}-steps`}
              rows={2}
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!title.trim()}>
              Add to plan
            </Button>
            <Button type="button" variant="ghost" onClick={() => setWriting(false)}>
              Back
            </Button>
          </div>
        </form>
      ) : (
        <>
          <input
            type="search"
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search anchors"
            placeholder="Search anchors"
            className={inputClass}
          />
          <div className="mt-3 max-h-72 space-y-4 overflow-y-auto">
            {groups.map(
              (g) =>
                g.anchors.length > 0 && (
                  <section key={g.label} aria-label={g.label}>
                    <h3 className="px-2 text-sm font-semibold text-foreground/70">
                      {g.label}
                    </h3>
                    <ul className="mt-1">
                      {g.anchors.map((a) => (
                        <li key={a.id}>
                          <button
                            onClick={() => onAdd(a)}
                            className="w-full rounded-lg px-2 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                          >
                            {a.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ),
            )}
            {groups.every((g) => g.anchors.length === 0) && (
              <p className="px-2 text-foreground/70">
                No anchors match. You can write a new one.
              </p>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setTitle(search.trim())
                setWriting(true)
              }}
            >
              <Plus />
              Write a new anchor
            </Button>
            <Button variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
