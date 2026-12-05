// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useAppStore } from '@/store'
import type { ProviderRateLimits, RateLimitWindow } from '../../../../../../shared/rate-limit-types'
import { WorktreeCardClaudeUsage } from './WorktreeCardClaudeUsage'

const original = useAppStore.getState().rateLimits

function setClaude(windows: { session?: number; weekly?: number } | null): void {
  const win = (usedPercent: number, windowMinutes: number): RateLimitWindow => ({
    usedPercent,
    windowMinutes,
    resetsAt: null,
    resetDescription: null
  })
  const claude: ProviderRateLimits | null = windows
    ? {
        provider: 'claude',
        planType: 'max',
        session: windows.session == null ? null : win(windows.session, 300),
        weekly: windows.weekly == null ? null : win(windows.weekly, 10_080),
        fableWeekly: null,
        updatedAt: 0,
        error: null,
        status: 'ok'
      }
    : null
  useAppStore.setState({ rateLimits: { ...original, claude } })
}

afterEach(() => {
  cleanup()
  useAppStore.setState({ rateLimits: original })
  window.localStorage.clear()
})

describe('WorktreeCardClaudeUsage (sidebar top)', () => {
  it('shows the session and weekly meters with their percentages', () => {
    setClaude({ session: 38, weekly: 61.6 })
    const html = render(<WorktreeCardClaudeUsage />).container.innerHTML
    expect(html).toContain('data-worktree-claude-usage')
    expect(html).toContain('aria-valuenow="38"')
    expect(html).toContain('aria-valuenow="62"')
  })

  it('keeps only the windows the plan reports', () => {
    setClaude({ weekly: 10 })
    const html = render(<WorktreeCardClaudeUsage />).container.innerHTML
    expect(html.match(/role="meter"/g)).toHaveLength(1)
  })

  it('shows Claude, Gemini and GPT as three separate sections', () => {
    setClaude({ session: 38 })
    const html = render(<WorktreeCardClaudeUsage />).container.innerHTML
    expect(html.match(/data-usage-provider="(\w+)"/g)).toEqual([
      'data-usage-provider="claude"',
      'data-usage-provider="gemini"',
      'data-usage-provider="gpt"'
    ])
  })

  it('renders nothing before any Claude usage is known', () => {
    setClaude(null)
    expect(render(<WorktreeCardClaudeUsage />).container.innerHTML).toBe('')
  })

  it('folds to one summary line and unfolds again from its title', () => {
    setClaude({ session: 38, weekly: 61.6 })
    const view = render(<WorktreeCardClaudeUsage />)
    const toggle = view.getByRole('button', { name: /usage/i })
    expect(toggle.getAttribute('aria-expanded')).toBe('true')

    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(view.container.innerHTML).not.toContain('role="meter"')
    // Folded, each service shows its fullest window.
    expect(view.container.textContent).toContain('Claude 62%')

    fireEvent.click(toggle)
    expect(view.container.innerHTML.match(/role="meter"/g)).toHaveLength(2)
  })

  it('remembers being folded the next time the sidebar draws it', () => {
    setClaude({ session: 38 })
    const first = render(<WorktreeCardClaudeUsage />)
    fireEvent.click(first.getByRole('button', { name: /usage/i }))
    first.unmount()

    const again = render(<WorktreeCardClaudeUsage />)
    expect(again.getByRole('button', { name: /usage/i }).getAttribute('aria-expanded')).toBe(
      'false'
    )
    expect(again.container.innerHTML).not.toContain('role="meter"')
  })

  it('opens unfolded when the stored choice is unreadable', () => {
    window.localStorage.setItem('shark:sidebarUsageCollapsed', 'maybe')
    setClaude({ session: 38 })
    const view = render(<WorktreeCardClaudeUsage />)
    expect(view.container.innerHTML).toContain('role="meter"')
  })
})
