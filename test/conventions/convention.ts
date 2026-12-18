import { parse } from '@babel/parser'
import type { CallExpression, Node } from '@babel/types'

export const TEXT_DOMAIN = 'lumen-portfolio'

export interface Violation {
  line: number
  message: string
}

export interface Convention {
  name: string
  appliesTo(path: string): boolean
  check(path: string, source: string): Violation[]
}

const SCRIPT = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/
const SPEC = /\.spec\.(ts|tsx|js|jsx|php)$/

export const isScript = (path: string): boolean => SCRIPT.test(path)

export const isSpec = (path: string): boolean => SPEC.test(path)

/** Unit specs and everything under `test/` (ADR 0005). */
export const isTestCode = (path: string): boolean =>
  path.startsWith('test/') || isSpec(path)

export const isProductionCode = (path: string): boolean =>
  !isTestCode(path) &&
  (path.startsWith('src/') ||
    path.startsWith('includes/') ||
    path === 'lumen-portfolio.php')

export function parseScript(path: string, source: string): Node {
  const jsx = /x$/.test(path) || /\.(js|mjs|cjs)$/.test(path)
  return parse(source, {
    sourceType: 'module',
    plugins: jsx ? ['typescript', 'jsx'] : ['typescript'],
    errorRecovery: false,
  })
}

const SKIPPED_KEYS = new Set([
  'loc',
  'extra',
  'leadingComments',
  'trailingComments',
  'innerComments',
])

function isNode(value: unknown): value is Node {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { type?: unknown }).type === 'string'
  )
}

export function* walk(node: Node): Generator<Node> {
  yield node
  for (const [key, value] of Object.entries(node)) {
    if (SKIPPED_KEYS.has(key)) {
      continue
    }
    const children: unknown[] = Array.isArray(value) ? value : [value]
    for (const child of children) {
      if (isNode(child)) {
        yield* walk(child)
      }
    }
  }
}

/** The called function's name, for `name()`, `a.name()` and `a['name']()`. */
export function calleeName(call: CallExpression): string | undefined {
  const callee = call.callee
  if (callee.type === 'Identifier') {
    return callee.name
  }
  if (
    callee.type === 'MemberExpression' ||
    callee.type === 'OptionalMemberExpression'
  ) {
    const property = callee.property
    if (!callee.computed && property.type === 'Identifier') {
      return property.name
    }
    if (property.type === 'StringLiteral') {
      return property.value
    }
  }
  return undefined
}

export function* calls(root: Node): Generator<CallExpression> {
  for (const node of walk(root)) {
    if (
      node.type === 'CallExpression' ||
      node.type === 'OptionalCallExpression'
    ) {
      yield node as CallExpression
    }
  }
}

export const lineOf = (node: Node): number => node.loc?.start.line ?? 1

/** Line numbers (1-based) of every match of `pattern` in `source`. */
export function matchingLines(source: string, pattern: RegExp): number[] {
  return source
    .split('\n')
    .flatMap((text, index) => (pattern.test(text) ? [index + 1] : []))
}

export function parseFailure(error: unknown): Violation[] {
  const message = error instanceof Error ? error.message : String(error)
  return [{ line: 1, message: `could not parse: ${message}` }]
}
