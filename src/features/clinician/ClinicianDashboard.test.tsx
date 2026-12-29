import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ClinicianDashboard from './ClinicianDashboard'
import {
  anchorsUsed,
  logsInRange,
  usesByHelpfulness,
  usesByPartOfDay,
  usesByWeek,
} from './metrics'
import { sampleClients, type SampleLog } from './sampleClients'

const log = (over: Partial<SampleLog>): SampleLog => ({
  id: 'x', anchorId: 'a', daysAgo: 1, hour: 9, helpfulness: null, ...over,
})

describe('metrics', () => {
  it('splits weeks at seven days, oldest first', () => {
    const logs = [log({ daysAgo: 1 }), log({ daysAgo: 7 }), log({ daysAgo: 8 }), log({ daysAgo: 15 })]
    expect(usesByWeek(logs, 2).map((w) => w.count)).toEqual([1, 2])
    expect(logsInRange(logs, 2)).toHaveLength(3)
  })

  it('counts every use exactly once by time of day and by helpfulness', () => {
    const logs = Array.from({ length: 24 }, (_, hour) => log({ hour }))
    const total = (bars: { count: number }[]) => bars.reduce((n, b) => n + b.count, 0)
    expect(total(usesByPartOfDay(logs))).toBe(24)
    expect(total(usesByHelpfulness(sampleClients[0].logs))).toBe(sampleClients[0].logs.length)
  })

  it('describes an anchor with its most common answer, in words', () => {
    const toolkit = [{ id: 'a', title: 'A', situations: [] }, { id: 'b', title: 'B', situations: [] }]
    const logs = [log({ helpfulness: 1 }), log({ helpfulness: 5 }), log({ helpfulness: 5 })]
    expect(anchorsUsed(logs, toolkit)).toEqual([{ anchor: toolkit[0], count: 3, usual: 'A lot' }])
  })
})

// The Supabase guard in test/setup.ts also fails these if the mock reads real data.
describe('clinician mock', () => {
  it('is labelled as sample data and keeps support lines reachable', () => {
    render(<ClinicianDashboard />)
    expect(screen.getByText(/sample data. No real clients/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /988 Suicide & Crisis Lifeline/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /National Alliance for Eating Disorders/ })).toBeInTheDocument()
  })

  it('shows only what each client shares', async () => {
    const user = userEvent.setup()
    render(<ClinicianDashboard />)
    expect(screen.getByText(/work dinner/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Jordan T/ }))
    expect(screen.getByText('Jordan T. keeps their written reflections private.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Sam K/ }))
    expect(screen.getByRole('heading', { name: 'Sam K.’s toolkit is private' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Anchor use by week' })).toBeNull()
  })

  it('plans and assigns anchors, and keeps each client’s plan', async () => {
    const user = userEvent.setup()
    render(<ClinicianDashboard />)
    await user.click(screen.getByRole('button', { name: /Jordan T/ }))
    expect(screen.getByText('Nothing planned yet.')).toBeInTheDocument()

    // One that isn't in their toolkit yet.
    await user.click(screen.getByRole('button', { name: 'Add an anchor' }))
    const fresh = screen.getByRole('region', { name: 'New to their toolkit' })
    await user.click(within(fresh).getByRole('button', { name: 'STOP skill' }))

    // One written in session.
    await user.click(screen.getByRole('button', { name: 'Add an anchor' }))
    await user.click(screen.getByRole('button', { name: 'Write a new anchor' }))
    await user.type(screen.getByLabelText('Name of the anchor'), 'Call Ro')
    await user.click(screen.getByRole('button', { name: 'Add to plan' }))

    await user.click(screen.getByRole('button', { name: 'Assign to Jordan T.' }))
    expect(screen.getByText('Assigned for this week')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Maya R/ }))
    await user.click(screen.getByRole('button', { name: /Jordan T/ }))
    expect(screen.getByRole('button', { name: 'Remove Call Ro' })).toBeInTheDocument()

    // Changing an assigned plan makes it a draft again.
    await user.click(screen.getByRole('button', { name: 'Remove STOP skill' }))
    expect(screen.queryByText('Assigned for this week')).toBeNull()
    expect(screen.getByRole('button', { name: 'Assign to Jordan T.' })).toBeInTheDocument()
  })

  it('doesn’t reveal a private toolkit when planning', async () => {
    const user = userEvent.setup()
    render(<ClinicianDashboard />)
    await user.click(screen.getByRole('button', { name: /Sam K/ }))
    await user.click(screen.getByRole('button', { name: 'Add an anchor' }))
    expect(screen.getByRole('region', { name: 'Starter anchors' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /toolkit/ })).toBeNull()
  })

  it('applies the time range to the whole page', async () => {
    const user = userEvent.setup()
    render(<ClinicianDashboard />)
    expect(screen.queryByText(/Texted my sister/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Last 12 weeks' }))
    expect(screen.getByText(/Texted my sister/)).toBeInTheDocument()
  })
})
