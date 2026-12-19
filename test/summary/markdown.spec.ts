import { describe, expect, it } from 'vitest'
import type { TestCase } from './junit.ts'
import { duration, renderSummary, type Suite } from './markdown.ts'

function test(
  name: string,
  outcome: TestCase['outcome'],
  seconds: number,
  message?: string,
): TestCase {
  return {
    file: 'gallery/site.test.ts',
    name,
    outcome,
    seconds,
    ...(message === undefined ? {} : { message }),
  }
}

const passing: Suite = {
  label: 'Vitest',
  run: {
    seconds: 1.25,
    cases: [test('a', 'passed', 0.1), test('b | c', 'skipped', 0)],
  },
}

describe('renderSummary', () => {
  it('totals each suite', () => {
    const summary = renderSummary([passing])
    expect(summary).toContain('| ✅ Vitest | 1 | 0 | 1 | 1.3 s |')
    expect(summary).not.toContain('### Failed tests')
  })

  it('marks a suite that left no report', () => {
    const summary = renderSummary([{ label: 'Playwright, min', run: null }])
    expect(summary).toContain('| ⚠️ Playwright, min | – | – | – | no report |')
  })

  it('shows each failure with its error', () => {
    const failing: Suite = {
      label: 'Playwright, latest',
      run: {
        seconds: 3,
        cases: [test('breaks', 'failed', 3, 'Error: boom\n  at line 1')],
      },
    }
    const summary = renderSummary([failing])
    expect(summary).toContain('| ❌ Playwright, latest | 0 | 1 | 0 | 3.0 s |')
    expect(summary).toContain(
      '**Playwright, latest:** gallery/site.test.ts › breaks\n\n```\nError: boom\n  at line 1\n```',
    )
  })

  it('keeps a long error short and its backticks fenced', () => {
    const message = Array.from(
      { length: 30 },
      (_, line) => `line ${line} \`\`\``,
    ).join('\n')
    const summary = renderSummary([
      {
        label: 'Vitest',
        run: { seconds: 1, cases: [test('long', 'failed', 1, message)] },
      },
    ])
    expect(summary).toContain('````\nline 0 ```')
    expect(summary).toContain(
      'line 19 ```\n… 10 more lines in the job log\n````',
    )
    expect(summary).not.toContain('line 20 ')
  })

  it('lists the slowest tests first, at most five', () => {
    const run = {
      seconds: 20,
      cases: [1, 7, 3, 9, 2, 5].map((seconds) =>
        test(`takes ${seconds}`, 'passed', seconds),
      ),
    }
    const summary = renderSummary([{ label: 'Playwright', run }])
    const slowest = summary.slice(summary.indexOf('### Slowest tests'))
    expect(slowest.indexOf('takes 9')).toBeLessThan(slowest.indexOf('takes 7'))
    expect(slowest.slice(0, slowest.indexOf('<details>'))).not.toContain(
      'takes 1 ',
    )
  })

  it('lists every test in a collapsed section, escaping table cells', () => {
    const summary = renderSummary([passing])
    expect(summary).toContain('<summary>All 2 tests</summary>')
    expect(summary).toContain('| ⏭️ | gallery/site.test.ts › b \\| c | 0.0 s |')
  })
})

describe('duration', () => {
  it('uses seconds below a minute, then minutes', () => {
    expect(duration(0.04)).toBe('0.0 s')
    expect(duration(59.9)).toBe('59.9 s')
    expect(duration(125)).toBe('2 min 5 s')
  })
})
