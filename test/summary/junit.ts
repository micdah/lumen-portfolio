export type Outcome = 'passed' | 'failed' | 'skipped'

export interface TestCase {
  /** Where the test lives: a file path, relative to the repository when possible. */
  file: string
  name: string
  outcome: Outcome
  seconds: number
  /** The failure or error text, for failed tests. */
  message?: string
}

export interface TestRun {
  cases: TestCase[]
  /** The run's wall-clock time, which parallel runs keep below the sum of their tests. */
  seconds: number
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
}

function decode(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|\w+);/gi,
    (entity: string, code: string): string => {
      if (code.startsWith('#x') || code.startsWith('#X')) {
        return String.fromCodePoint(Number.parseInt(code.slice(2), 16))
      }
      if (code.startsWith('#')) {
        return String.fromCodePoint(Number.parseInt(code.slice(1), 10))
      }
      return ENTITIES[code] ?? entity
    },
  )
}

function attributes(tag: string): Record<string, string> {
  const found: Record<string, string> = {}
  for (const match of tag.matchAll(/([\w:-]+)="([^"]*)"/g)) {
    const [, key, value] = match
    if (key !== undefined && value !== undefined) {
      found[key] = decode(value)
    }
  }
  return found
}

function bodyText(body: string): string {
  const cdata = /<!\[CDATA\[([\s\S]*?)\]\]>/.exec(body)
  const text = cdata?.[1] ?? decode(body)
  // Terminal colour codes some runners leave in their messages.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: matches ANSI escapes
  return text.replace(/\u001b\[[0-9;]*m/g, '').trim()
}

function relativePath(path: string, root: string): string {
  const prefix = root.endsWith('/') ? root : `${root}/`
  return path.startsWith(prefix) ? path.slice(prefix.length) : path
}

function testCase(tag: string, body: string, root: string): TestCase {
  const attrs = attributes(tag)
  const failure = /<(failure|error)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/.exec(
    body,
  )
  let outcome: Outcome = 'passed'
  let message: string | undefined
  if (failure !== null) {
    outcome = 'failed'
    const failureAttrs = attributes(failure[2] ?? '')
    message = bodyText(failure[3] ?? '') || failureAttrs.message || ''
  } else if (/<skipped\b/.test(body)) {
    outcome = 'skipped'
  }
  return {
    file: relativePath(attrs.file ?? attrs.classname ?? '', root),
    name: attrs.name ?? '',
    outcome,
    seconds: Number.parseFloat(attrs.time ?? '0') || 0,
    ...(message === undefined ? {} : { message }),
  }
}

/** Reads a JUnit XML report, as Vitest, PHPUnit and Playwright write them. */
export function parseJUnit(xml: string, root: string): TestRun {
  const cases: TestCase[] = []
  const pattern = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g
  for (const match of xml.matchAll(pattern)) {
    cases.push(testCase(match[1] ?? '', match[2] ?? '', root))
  }

  const total = /<testsuites?\b[^>]*?\stime="([^"]*)"/.exec(xml)
  const summed = cases.reduce((sum, test) => sum + test.seconds, 0)
  const seconds = total?.[1] === undefined ? summed : Number(total[1])
  return { cases, seconds: Number.isFinite(seconds) ? seconds : summed }
}
