import { helpOptions } from '@/features/logging/logging'
import { situations } from '@/features/finder/situations'

import type { SampleAnchor, SampleClient, SampleLog } from './sampleClients'

// Pure summaries behind the clinician mock. Helpfulness only ever comes out as
// the words the client chose from, never as an average or a score.

export type Bar = {
  label: string
  count: number
  /** drawn quietly: it isn't an answer, just the absence of one */
  muted?: boolean
}

export function logsInRange(logs: SampleLog[], weeks: number): SampleLog[] {
  return logs.filter((l) => l.daysAgo >= 1 && l.daysAgo <= weeks * 7)
}

/** Uses in each 7-day stretch ending yesterday, oldest first. */
export function usesByWeek(logs: SampleLog[], weeks: number) {
  return Array.from({ length: weeks }, (_, i) => {
    const endDaysAgo = (weeks - 1 - i) * 7 + 1
    const startDaysAgo = endDaysAgo + 6
    return {
      startDaysAgo,
      endDaysAgo,
      count: logs.filter(
        (l) => l.daysAgo >= endDaysAgo && l.daysAgo <= startDaysAgo,
      ).length,
    }
  })
}

const partsOfDay = [
  { label: 'Morning', has: (h: number) => h >= 5 && h < 12 },
  { label: 'Afternoon', has: (h: number) => h >= 12 && h < 17 },
  { label: 'Evening', has: (h: number) => h >= 17 && h < 21 },
  { label: 'Night', has: (h: number) => h >= 21 || h < 5 },
]

export function usesByPartOfDay(logs: SampleLog[]): Bar[] {
  return partsOfDay.map(({ label, has }) => ({
    label,
    count: logs.filter((l) => has(l.hour)).length,
  }))
}

/** An anchor can sit in more than one category, so these can add up to more
 *  than the number of uses. */
export function usesBySituation(logs: SampleLog[], toolkit: SampleAnchor[]): Bar[] {
  const byId = new Map(toolkit.map((a) => [a.id, a]))
  return situations.map(({ key, label }) => ({
    label: key === 'crisis' ? 'I’m in distress' : label,
    count: logs.filter((l) => byId.get(l.anchorId)?.situations.includes(key)).length,
  }))
}

export function usesByHelpfulness(logs: SampleLog[]): Bar[] {
  return [
    ...[...helpOptions].reverse().map(({ label, value }) => ({
      label,
      count: logs.filter((l) => l.helpfulness === value).length,
    })),
    {
      label: 'No reflection',
      count: logs.filter((l) => l.helpfulness == null).length,
      muted: true,
    },
  ]
}

/** Each anchor used, most used first, with the answer it was given most often
 *  (a tie goes to the more recent answer). */
export function anchorsUsed(logs: SampleLog[], toolkit: SampleAnchor[]) {
  return toolkit
    .map((anchor) => {
      const uses = logs
        .filter((l) => l.anchorId === anchor.id)
        .sort((a, b) => a.daysAgo - b.daysAgo)
      const rated = uses.filter((l) => l.helpfulness != null)
      let usual: string | null = null
      let best = 0
      for (const log of rated) {
        const n = rated.filter((l) => l.helpfulness === log.helpfulness).length
        if (n > best) {
          best = n
          usual = helpOptions.find((o) => o.value === log.helpfulness)!.label
        }
      }
      return { anchor, count: uses.length, usual }
    })
    .filter((a) => a.count > 0)
    .sort((a, b) => b.count - a.count)
}

export function summarize(client: SampleClient, weeks: number) {
  const logs = logsInRange(client.logs, weeks)
  const reflected = logs.filter((l) => l.helpfulness != null)
  return {
    logs,
    uses: logs.length,
    differentAnchors: new Set(logs.map((l) => l.anchorId)).size,
    reflected: reflected.length,
    helped: reflected.filter((l) => l.helpfulness! >= 4).length,
    ownAnchors: client.toolkit.filter((a) => a.own).length,
  }
}
