import type { Outcome, TestCase, TestRun } from './junit.ts'

export interface Suite {
  label: string
  /** Null when the suite left no report, for example because its job failed first. */
  run: TestRun | null
}

const ICONS: Record<Outcome, string> = {
  passed: '✅',
  failed: '❌',
  skipped: '⏭️',
}
const SLOWEST = 5
const ERROR_LINES = 20

function count(run: TestRun, outcome: Outcome): number {
  return run.cases.filter((test) => test.outcome === outcome).length
}

export function duration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds.toFixed(1)} s`
  }
  const minutes = Math.floor(seconds / 60)
  return `${minutes} min ${Math.round(seconds - minutes * 60)} s`
}

/** Keeps text from breaking a Markdown table cell. */
function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

function testTitle(test: TestCase): string {
  return test.file === '' ? test.name : `${test.file} › ${test.name}`
}

function totals(suites: Suite[]): string {
  const rows = suites.map((suite): string => {
    if (suite.run === null) {
      return `| ⚠️ ${cell(suite.label)} | – | – | – | no report |`
    }
    const failed = count(suite.run, 'failed')
    const icon = failed > 0 ? ICONS.failed : ICONS.passed
    return `| ${icon} ${cell(suite.label)} | ${count(suite.run, 'passed')} | ${failed} | ${count(suite.run, 'skipped')} | ${duration(suite.run.seconds)} |`
  })
  return [
    '| Suite | Passed | Failed | Skipped | Time |',
    '| --- | ---: | ---: | ---: | ---: |',
    ...rows,
  ].join('\n')
}

/** A fence longer than any backtick run in the text, so the text can't close it. */
function codeBlock(text: string): string {
  const longest = Math.max(
    2,
    ...[...text.matchAll(/`+/g)].map((match) => match[0].length),
  )
  const fence = '`'.repeat(longest + 1)
  return `${fence}\n${text}\n${fence}`
}

function failures(suites: Suite[]): string {
  const sections: string[] = []
  for (const suite of suites) {
    for (const test of suite.run?.cases ?? []) {
      if (test.outcome !== 'failed') {
        continue
      }
      const lines = (test.message ?? '').split('\n')
      const shown = lines.slice(0, ERROR_LINES)
      if (lines.length > ERROR_LINES) {
        shown.push(`… ${lines.length - ERROR_LINES} more lines in the job log`)
      }
      sections.push(
        `**${suite.label}:** ${testTitle(test)}\n\n${codeBlock(shown.join('\n'))}`,
      )
    }
  }
  return sections.length === 0
    ? ''
    : `### Failed tests\n\n${sections.join('\n\n')}`
}

function slowest(suites: Suite[]): string {
  const all = suites.flatMap((suite) =>
    (suite.run?.cases ?? []).map((test) => ({ suite: suite.label, test })),
  )
  const top = all
    .sort((a, b) => b.test.seconds - a.test.seconds)
    .slice(0, SLOWEST)
  if (top.length === 0) {
    return ''
  }
  const rows = top.map(
    ({ suite, test }): string =>
      `| ${cell(testTitle(test))} | ${cell(suite)} | ${duration(test.seconds)} |`,
  )
  return [
    `### Slowest tests`,
    '',
    '| Test | Suite | Time |',
    '| --- | --- | ---: |',
    ...rows,
  ].join('\n')
}

function everyTest(suites: Suite[]): string {
  const total = suites.reduce(
    (sum, suite) => sum + (suite.run?.cases.length ?? 0),
    0,
  )
  if (total === 0) {
    return ''
  }
  const tables = suites
    .filter((suite) => suite.run !== null && suite.run.cases.length > 0)
    .map((suite): string => {
      const rows = (suite.run?.cases ?? []).map(
        (test): string =>
          `| ${ICONS[test.outcome]} | ${cell(testTitle(test))} | ${duration(test.seconds)} |`,
      )
      return [
        `#### ${suite.label}`,
        '',
        '| | Test | Time |',
        '| --- | --- | ---: |',
        ...rows,
      ].join('\n')
    })
  return `<details>\n<summary>All ${total} tests</summary>\n\n${tables.join('\n\n')}\n\n</details>`
}

/** The test summary shown on a GitHub Actions run's page. */
export function renderSummary(suites: Suite[]): string {
  return [
    '## Tests',
    totals(suites),
    failures(suites),
    slowest(suites),
    everyTest(suites),
  ]
    .filter((part) => part !== '')
    .join('\n\n')
    .concat('\n')
}
