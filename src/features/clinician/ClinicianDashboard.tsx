import { useEffect, useState, type ReactNode } from 'react'
import { Anchor, Check, Lock, Minus } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { SupportLinks } from '@/features/crisis/SupportLinks'
import { cn } from '@/lib/utils'

import {
  anchorsUsed,
  summarize,
  usesByHelpfulness,
  usesByPartOfDay,
  usesBySituation,
  usesByWeek,
  type Bar,
} from './metrics'
import { PlanForWeek, type Plan } from './PlanForWeek'
import { sampleClients, type SampleClient } from './sampleClients'

// A concept mock for clinician conversations (phase 1b, ANC-58), at /clinician.
// Invented clients only: no sign-in, no Supabase, no sharing infrastructure. The
// framing is the point: the client chooses what to share, and the page helps
// prepare for a session. It never ranks clients, raises alerts, or scores anyone.
// Draft copy: the owner's call.

// Maya's plan starts filled in, so the page opens on a finished example.
const maya = sampleClients[0]
const startingPlans: Record<string, Plan> = {
  [maya.id]: {
    items: [
      { anchor: maya.toolkit.find((a) => a.id === 'grounding')!, when: 'Before the team meeting on Thursday' },
      { anchor: maya.toolkit.find((a) => a.id === 'maya-dog')!, when: '' },
    ],
    assigned: true,
  },
}
const emptyPlan: Plan = { items: [], assigned: false }

const ranges = [
  { weeks: 4, label: 'Last 4 weeks' },
  { weeks: 12, label: 'Last 12 weeks' },
]

// One step deeper than `primary`, so the bars stand out clearly on white.
const barColor = 'bg-[hsl(194,62%,38%)]'

function dateLabel(daysAgo: number) {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`

export default function ClinicianDashboard() {
  const [clientId, setClientId] = useState(sampleClients[0].id)
  const [weeks, setWeeks] = useState(4)
  const [plans, setPlans] = useState(startingPlans)
  const client = sampleClients.find((c) => c.id === clientId)!

  useEffect(() => {
    const previous = document.title
    document.title = 'Anchor · Clinician view (concept)'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Anchor className="size-5" />
          </span>
          <p className="font-display text-lg font-semibold">
            Anchor{' '}
            <span className="font-medium text-foreground/70">for clinicians</span>
          </p>
          <p className="rounded-full bg-[hsl(40,56%,88%)] px-3 py-1 text-sm font-semibold text-[hsl(34,45%,28%)] sm:ml-auto">
            Concept with sample data. No real clients.
          </p>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)] content-start gap-6 px-5 py-6 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-8 md:py-8">
        <nav aria-label="Clients">
          <h2 className="text-sm font-semibold text-foreground/70">Your clients</h2>
          <ul className="mt-2 flex gap-2 overflow-x-auto pb-1 md:flex-col md:gap-1">
            {sampleClients.map((c) => (
              <li key={c.id} className="shrink-0">
                <button
                  onClick={() => setClientId(c.id)}
                  aria-current={c.id === clientId ? 'true' : undefined}
                  className={cn(
                    'w-full rounded-xl px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    c.id === clientId ? 'bg-primary/15' : 'hover:bg-accent',
                  )}
                >
                  <span className="block font-semibold">{c.name}</span>
                  <span className="block text-sm text-foreground/70">
                    {c.sharing.activity ? 'Sharing with you' : 'Not sharing'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <main>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-tight">
                {client.name}
              </h1>
              <p className="mt-1 text-foreground/70">
                {client.sharing.activity
                  ? 'What they’ve chosen to share, to talk through together.'
                  : 'They haven’t chosen to share anything.'}
              </p>
            </div>
            {client.sharing.activity && (
              <div
                role="group"
                aria-label="Time range"
                className="flex rounded-xl border border-border bg-card p-1"
              >
                {ranges.map((r) => (
                  <button
                    key={r.weeks}
                    onClick={() => setWeeks(r.weeks)}
                    aria-pressed={weeks === r.weeks}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      weeks === r.weeks
                        ? 'bg-primary/15 text-foreground'
                        : 'text-foreground/70 hover:text-foreground',
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6">
            <PlanForWeek
              key={client.id}
              client={client}
              plan={plans[client.id] ?? emptyPlan}
              onChange={(plan) => setPlans((all) => ({ ...all, [client.id]: plan }))}
            />
          </div>

          {client.sharing.activity ? (
            <ClientOverview client={client} weeks={weeks} />
          ) : (
            <NotSharing name={client.name} />
          )}
        </main>
      </div>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-5 px-5 py-8 md:grid-cols-2 md:gap-10">
          <div className="max-w-prose leading-relaxed text-foreground/75">
            <p className="font-semibold text-foreground">
              Anchor isn’t monitored and doesn’t send alerts.
            </p>
            <p className="mt-1">
              It’s a self-help tool that sits alongside treatment and a client’s
              safety plan. It doesn’t replace either one.
            </p>
          </div>
          <SupportLinks />
        </div>
      </footer>
    </div>
  )
}

function ClientOverview({ client, weeks }: { client: SampleClient; weeks: number }) {
  const { sharing, toolkit } = client
  const s = summarize(client, weeks)
  const used = anchorsUsed(s.logs, toolkit)
  const notes = client.notes.filter((n) => n.daysAgo <= weeks * 7)
  const titleOf = (id: string) => toolkit.find((a) => a.id === id)?.title ?? ''

  return (
    <div className="mt-5 space-y-5">
      <Card className="grid grid-cols-2 gap-x-6 gap-y-5 p-5 lg:grid-cols-4">
        <Stat label="Times they used an anchor" value={s.uses} />
        <Stat
          label="Different anchors used"
          value={s.differentAnchors}
          detail={`of ${toolkit.length} in their toolkit`}
        />
        {sharing.helpfulness && (
          <Stat
            label="Helped mostly or a lot"
            value={s.helped}
            detail={`of ${plural(s.reflected, 'use')} they reflected on`}
          />
        )}
        <Stat
          label="Anchors they wrote"
          value={s.ownAnchors}
          detail="added to the starter set"
        />
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel
          title="Anchor use by week"
          note="A quieter week isn’t a worse one. People don’t log every use, and some weeks they need fewer."
        >
          <WeekChart logs={s.logs} weeks={weeks} />
        </Panel>
        <Panel
          title="Time of day"
          note="When they logged an anchor."
        >
          <BarList bars={usesByPartOfDay(s.logs)} />
        </Panel>
      </div>

      <Panel title="Anchors they reach for">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border text-sm text-foreground/70">
              <th scope="col" className="pb-2 font-semibold">Anchor</th>
              <th scope="col" className="pb-2 pl-3 text-right font-semibold">Uses</th>
              {sharing.helpfulness && (
                <th scope="col" className="w-[34%] pb-2 pl-6 font-semibold sm:pl-10">
                  How much it usually helps
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {used.map(({ anchor, count, usual }) => (
              <tr key={anchor.id} className="border-b border-border/70 last:border-0">
                <th scope="row" className="py-2.5 font-semibold">
                  {anchor.title}
                  {anchor.own && (
                    <span className="block text-sm font-normal text-foreground/70">
                      Their own
                    </span>
                  )}
                </th>
                <td className="py-2.5 pl-3 text-right tabular-nums">{count}</td>
                {sharing.helpfulness && (
                  <td className="py-2.5 pl-6 sm:pl-10">
                    {usual ?? <span className="text-foreground/70">No reflection yet</span>}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel
          title="Kinds of anchors they use"
          note="This describes the anchors, not how the client felt. Some anchors are more than one kind, so a use can count twice."
        >
          <BarList bars={usesBySituation(s.logs, toolkit)} />
        </Panel>
        {sharing.helpfulness && (
          <Panel
            title="How much anchors helped"
            note="In the words they picked. Reflecting is always optional."
          >
            <BarList bars={usesByHelpfulness(s.logs)} />
          </Panel>
        )}
      </div>

      <Panel title="Reflections they shared">
        {!sharing.notes ? (
          <p className="text-foreground/70">
            {client.name} keeps their written reflections private.
          </p>
        ) : notes.length === 0 ? (
          <p className="text-foreground/70">None shared from this time.</p>
        ) : (
          <ul className="space-y-5">
            {notes.map((n) => (
              <li key={n.id}>
                <p className="leading-relaxed">“{n.text}”</p>
                <p className="mt-1 text-sm text-foreground/70">
                  {titleOf(n.anchorId)}, {dateLabel(n.daysAgo)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Their distress anchors" note="The few they keep one tap away, in their order.">
          <ol className="list-inside list-decimal space-y-1.5 marker:text-foreground/70">
            {client.distressSet.map((id) => (
              <li key={id}>{titleOf(id)}</li>
            ))}
          </ol>
        </Panel>
        <Panel title="What they share with you" note="They can change this or stop at any time.">
          <ul className="space-y-1.5">
            <SharingRow on={sharing.activity} label="Anchors and when they’re used" />
            <SharingRow on={sharing.helpfulness} label="How much each one helped" />
            <SharingRow on={sharing.notes} label="Reflections they pick out" />
          </ul>
        </Panel>
      </div>
    </div>
  )
}

function NotSharing({ name }: { name: string }) {
  return (
    <Card className="mt-5 flex gap-4 p-6">
      <Lock className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="max-w-prose leading-relaxed">
        <h2 className="font-display text-lg font-semibold">
          {name}’s toolkit is private
        </h2>
        <p className="mt-1 text-foreground/75">
          Everything in Anchor is private unless a client decides otherwise. They
          can still use every part of the app, and sharing is theirs to start if
          it would ever help.
        </p>
      </div>
    </Card>
  )
}

function Panel({
  title,
  note,
  children,
}: {
  title: string
  note?: string
  children: ReactNode
}) {
  return (
    <Card className="flex flex-col p-5">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {note && <p className="mt-0.5 text-sm leading-relaxed text-foreground/70">{note}</p>}
      <div className="mt-4 flex-1">{children}</div>
    </Card>
  )
}

function Stat({ label, value, detail }: { label: string; value: number; detail?: string }) {
  return (
    <div>
      <p className="text-sm font-semibold text-foreground/75">{label}</p>
      <p className="mt-1 text-3xl font-semibold">{value}</p>
      {detail && <p className="text-sm text-foreground/70">{detail}</p>}
    </div>
  )
}

function SharingRow({ on, label }: { on: boolean; label: string }) {
  const Icon = on ? Check : Minus
  return (
    <li className={cn('flex items-start gap-2.5', !on && 'text-foreground/70')}>
      <Icon className={cn('mt-1 size-4 shrink-0', on && 'text-primary')} aria-hidden="true" />
      <span>
        {label}
        {!on && ' (private)'}
      </span>
    </li>
  )
}

function BarList({ bars }: { bars: Bar[] }) {
  const max = Math.max(1, ...bars.map((b) => b.count))
  return (
    <ul className="space-y-2.5">
      {bars.map((b) => (
        <li key={b.label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3">
          <span className="text-[0.95rem]">{b.label}</span>
          <span className="flex items-center gap-2">
            {/* 2rem is held back for the number at the bar's end. */}
            <span
              aria-hidden="true"
              className={cn('h-4 rounded-r', b.muted ? 'bg-foreground/25' : barColor)}
              style={{ width: `calc((100% - 2rem) * ${b.count / max})` }}
            />
            <span className="text-sm font-semibold tabular-nums">{b.count}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function WeekChart({
  logs,
  weeks,
}: {
  logs: Parameters<typeof usesByWeek>[0]
  weeks: number
}) {
  const data = usesByWeek(logs, weeks)
  const max = Math.max(1, ...data.map((w) => w.count))
  // Twelve date labels don't fit side by side, so label every third week.
  const every = weeks > 6 ? 3 : 1
  return (
    <ol className="flex">
      {data.map((w, i) => {
        const range = `${dateLabel(w.startDaysAgo)} to ${dateLabel(w.endDaysAgo)}`
        return (
          <li
            key={w.startDaysAgo}
            title={`${range}: ${plural(w.count, 'use')}`}
            className="min-w-0 flex-1"
          >
            <span className="sr-only">{`${range}: ${plural(w.count, 'use')}`}</span>
            <div
              aria-hidden="true"
              className="flex h-36 flex-col items-center justify-end border-b border-border"
            >
              <span className="mb-1 text-sm font-semibold">{w.count}</span>
              <span
                className={cn('w-6 max-w-[70%] rounded-t', barColor)}
                style={{ height: `${(w.count / max) * 78}%` }}
              />
            </div>
            <p aria-hidden="true" className="mt-1.5 h-5 whitespace-nowrap text-center text-sm text-foreground/70">
              {i % every === 0 && dateLabel(w.startDaysAgo)}
            </p>
          </li>
        )
      })}
    </ol>
  )
}
