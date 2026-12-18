import type { Node } from '@babel/types'
import {
  type Convention,
  calleeName,
  calls,
  isScript,
  lineOf,
  parseFailure,
  parseScript,
  TEXT_DOMAIN,
  type Violation,
} from './convention.ts'

/** Index of the text domain argument for each `@wordpress/i18n` function. */
const DOMAIN_ARGUMENT: Record<string, number> = {
  __: 1,
  _x: 2,
  _n: 3,
  _nx: 4,
}

function isTextDomain(argument: Node | undefined): boolean {
  if (argument?.type === 'StringLiteral') {
    return argument.value === TEXT_DOMAIN
  }
  if (
    argument?.type === 'TemplateLiteral' &&
    argument.expressions.length === 0
  ) {
    return argument.quasis[0]?.value.cooked === TEXT_DOMAIN
  }
  return false
}

/** ADR 0004: neither Biome nor Plugin Check catches a missing or wrong domain. */
export const textDomain: Convention = {
  name: 'text-domain',
  appliesTo: isScript,
  check(path: string, source: string): Violation[] {
    let root: Node
    try {
      root = parseScript(path, source)
    } catch (error) {
      return parseFailure(error)
    }
    const violations: Violation[] = []
    for (const call of calls(root)) {
      const name = calleeName(call)
      const index = name === undefined ? undefined : DOMAIN_ARGUMENT[name]
      if (index === undefined) {
        continue
      }
      const hasDomainLast =
        call.arguments.length === index + 1 &&
        isTextDomain(call.arguments[index])
      if (!hasDomainLast) {
        violations.push({
          line: lineOf(call),
          message: `${name}() must pass '${TEXT_DOMAIN}' as its text domain`,
        })
      }
    }
    return violations
  },
}
