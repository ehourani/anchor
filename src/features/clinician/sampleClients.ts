import type { Helpfulness } from '@/features/logging/logging'

// Everything the clinician mock shows. These people are invented: nothing here
// comes from a real account, and the mock never reads from Supabase. The shapes
// mirror what `skills` and `usage_logs` really hold, so the mock can't promise
// a clinician something Anchor doesn't know.

export type SampleAnchor = {
  id: string
  title: string
  /** `situation` tag slugs, as on the real default anchors */
  situations: string[]
  /** added by the client, rather than one of the starter anchors */
  own?: boolean
  /** short instructions, for anchors written in session */
  steps?: string
}

export type SampleLog = {
  id: string
  anchorId: string
  /** whole days before today; 1 = yesterday */
  daysAgo: number
  /** 0–23, local time */
  hour: number
  /** null = logged without reflecting, which is always fine */
  helpfulness: Helpfulness | null
}

export type SampleNote = {
  id: string
  anchorId: string
  daysAgo: number
  text: string
}

export type Sharing = {
  activity: boolean
  helpfulness: boolean
  notes: boolean
}

export type SampleClient = {
  id: string
  name: string
  sharing: Sharing
  toolkit: SampleAnchor[]
  /** anchor ids in the order the client put them */
  distressSet: string[]
  logs: SampleLog[]
  /** only the notes this client picked out to share */
  notes: SampleNote[]
}

const starters: SampleAnchor[] = [
  { id: 'grounding', title: '5-4-3-2-1 grounding', situations: ['crisis', 'emotion-regulation'] },
  { id: 'cold-water', title: 'Cold water reset', situations: ['crisis', 'distraction'] },
  { id: 'reach-out', title: 'Reach out to someone safe', situations: ['crisis', 'emotion-regulation'] },
  { id: 'paced-breathing', title: 'Slow paced breathing', situations: ['crisis', 'emotion-regulation'] },
  { id: 'ride-urge', title: 'Ride out the urge', situations: ['distraction', 'emotion-regulation'] },
  { id: 'walk', title: 'Step outside for a short walk', situations: ['distraction', 'life-building'] },
  { id: 'kind-text', title: 'Send a nice text to someone in your life', situations: ['distraction', 'life-building'] },
  { id: 'box-breathing', title: 'Box breathing', situations: ['crisis', 'emotion-regulation'] },
  { id: 'music', title: 'Mindful music-listening', situations: ['distraction', 'emotion-regulation'] },
  { id: 'read', title: 'Read a book', situations: ['distraction', 'life-building'] },
  { id: 'opposite-action', title: 'Opposite action', situations: ['emotion-regulation'] },
  { id: 'check-facts', title: 'Check the facts', situations: ['emotion-regulation'] },
]

// Real starter anchors that aren't in the sample toolkits, so there's something
// new to assign.
export const starterLibrary: SampleAnchor[] = [
  ...starters,
  { id: 'candle', title: 'Light a candle and watch the flame + smell scent', situations: ['emotion-regulation'] },
  { id: 'happy-memory', title: 'Remember a happy memory', situations: ['distraction', 'emotion-regulation'] },
  { id: 'candle-breathing', title: 'Candle breathing (friction hands, then blow)', situations: ['crisis', 'emotion-regulation'] },
  { id: 'big-3', title: 'Big 3 + 1', situations: ['emotion-regulation'] },
  { id: 'window', title: 'Look out the window', situations: ['distraction', 'emotion-regulation'] },
  { id: 'cushion', title: 'Squeeze couch cushion + blanket', situations: ['crisis', 'emotion-regulation'] },
  { id: 'stop', title: 'STOP skill', situations: ['crisis', 'emotion-regulation'] },
  { id: 'self-soothe', title: 'Self-soothe with your senses', situations: ['emotion-regulation'] },
]

type Habit = {
  anchorId: string
  /** relative likelihood of being the one they reach for */
  weight: number
  /** hours they tend to use it */
  hours: number[]
  /** reflections it tends to get; null = no reflection */
  helped: (Helpfulness | null)[]
}

// Small seeded generator, so the demo shows the same story every time.
function makeLogs(seed: number, usesPerWeek: number[], habits: Habit[]): SampleLog[] {
  let state = seed
  const rand = () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
  const pick = <T,>(items: T[]) => items[Math.floor(rand() * items.length)]
  const totalWeight = habits.reduce((sum, h) => sum + h.weight, 0)

  const logs: SampleLog[] = []
  usesPerWeek.forEach((uses, i) => {
    const weeksAgo = usesPerWeek.length - 1 - i
    for (let n = 0; n < uses; n++) {
      let roll = rand() * totalWeight
      const habit = habits.find((h) => (roll -= h.weight) <= 0) ?? habits[0]
      logs.push({
        id: `${seed}-${i}-${n}`,
        anchorId: habit.anchorId,
        daysAgo: weeksAgo * 7 + 1 + Math.floor(rand() * 7),
        hour: pick(habit.hours),
        helpfulness: pick(habit.helped),
      })
    }
  })
  return logs
}

export const sampleClients: SampleClient[] = [
  {
    id: 'maya',
    name: 'Maya R.',
    sharing: { activity: true, helpfulness: true, notes: true },
    toolkit: [
      ...starters,
      { id: 'maya-dog', title: 'Sit on the floor with Biscuit', situations: ['emotion-regulation', 'life-building'], own: true },
      { id: 'maya-playlist', title: 'Play my “after class” playlist', situations: ['distraction'], own: true },
    ],
    distressSet: ['grounding', 'maya-dog', 'reach-out', 'cold-water'],
    // Oldest week first.
    logs: makeLogs(41, [3, 4, 2, 5, 4, 6, 3, 5, 6, 4, 7, 5], [
      { anchorId: 'grounding', weight: 5, hours: [12, 18, 19, 20], helped: [4, 5, 4, 3, null] },
      { anchorId: 'maya-dog', weight: 4, hours: [17, 20, 21, 22], helped: [5, 5, 4, null] },
      { anchorId: 'box-breathing', weight: 3, hours: [8, 12, 13, 18], helped: [3, 4, 4, null] },
      { anchorId: 'maya-playlist', weight: 2, hours: [15, 16, 17], helped: [4, 3, null] },
      { anchorId: 'reach-out', weight: 2, hours: [19, 21, 22], helped: [5, 4, null] },
      { anchorId: 'cold-water', weight: 1, hours: [21, 22, 23], helped: [2, 1, 2] },
      { anchorId: 'walk', weight: 2, hours: [9, 13, 16], helped: [3, 4, null] },
    ]),
    notes: [
      { id: 'm1', anchorId: 'grounding', daysAgo: 3, text: 'Stepped out during a work dinner and did this in the hallway. I was able to go back in.' },
      { id: 'm2', anchorId: 'maya-dog', daysAgo: 9, text: 'Didn’t fix the day but I felt less alone in it.' },
      { id: 'm3', anchorId: 'cold-water', daysAgo: 17, text: 'Too jarring for me at night. Might swap it for something softer.' },
      { id: 'm4', anchorId: 'reach-out', daysAgo: 45, text: 'Texted my sister first instead of after. That was new.' },
    ],
  },
  {
    id: 'jordan',
    name: 'Jordan T.',
    sharing: { activity: true, helpfulness: true, notes: false },
    toolkit: [
      ...starters,
      { id: 'jordan-sketch', title: 'Sketch whatever is in front of me', situations: ['distraction', 'life-building'], own: true },
    ],
    distressSet: ['paced-breathing', 'box-breathing', 'reach-out'],
    logs: makeLogs(97, [6, 5, 5, 3, 4, 3, 2, 3, 1, 3, 2, 2], [
      { anchorId: 'paced-breathing', weight: 4, hours: [7, 8, 22, 23], helped: [3, 4, null] },
      { anchorId: 'jordan-sketch', weight: 4, hours: [14, 15, 20], helped: [5, 4, 4] },
      { anchorId: 'read', weight: 3, hours: [21, 22], helped: [4, 3, null, null] },
      { anchorId: 'check-facts', weight: 2, hours: [10, 13, 16], helped: [2, 3, 3] },
      { anchorId: 'kind-text', weight: 1, hours: [11, 17], helped: [4, null] },
    ]),
    notes: [],
  },
  {
    id: 'sam',
    name: 'Sam K.',
    sharing: { activity: false, helpfulness: false, notes: false },
    toolkit: [],
    distressSet: [],
    logs: [],
    notes: [],
  },
]
