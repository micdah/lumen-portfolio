import type { Node } from '@babel/types'
import {
  type Convention,
  calleeName,
  calls,
  isScript,
  isTestCode,
  lineOf,
  matchingLines,
  parseFailure,
  parseScript,
  type Violation,
} from './convention.ts'

const WAITING_CALLS = new Set(['waitForTimeout', 'setTimeout', 'sleep'])
const SHELL_SLEEP = /^\s*[^#\s].*?(^|[\s;&|(])sleep\s|^\s*sleep\s/
const PHP_SLEEP = /\b(u|time_nano)?sleep\s*\(/

const MESSAGE = 'tests wait for a state, never for time (ADR 0005)'

function checkScript(path: string, source: string): Violation[] {
  let root: Node
  try {
    root = parseScript(path, source)
  } catch (error) {
    return parseFailure(error)
  }
  const violations: Violation[] = []
  for (const call of calls(root)) {
    const name = calleeName(call)
    if (name !== undefined && WAITING_CALLS.has(name)) {
      violations.push({ line: lineOf(call), message: `${name}(): ${MESSAGE}` })
    }
  }
  return violations
}

function checkLines(source: string, pattern: RegExp): Violation[] {
  return matchingLines(source, pattern).map((line) => ({
    line,
    message: `sleep: ${MESSAGE}`,
  }))
}

export const fixedWaits: Convention = {
  name: 'fixed-waits',
  appliesTo: isTestCode,
  check(path: string, source: string): Violation[] {
    if (isScript(path)) {
      return checkScript(path, source)
    }
    if (path.endsWith('.sh')) {
      return checkLines(source, SHELL_SLEEP)
    }
    if (path.endsWith('.php')) {
      return checkLines(source, PHP_SLEEP)
    }
    return []
  },
}
