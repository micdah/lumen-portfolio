import { posix } from 'node:path'
import type { Node } from '@babel/types'
import {
  type Convention,
  isProductionCode,
  isScript,
  isSpec,
  isTestCode,
  lineOf,
  matchingLines,
  parseFailure,
  parseScript,
  type Violation,
  walk,
} from './convention.ts'

const MESSAGE = 'production code never imports test code (ADR 0005)'
const PHP_TEST_INCLUDE =
  /\b(require|include)(_once)?\b[^;]*['"][^'"]*(\btest\/|\.spec\.php)/
const SPEC_IMPORT = /\.spec(\.[cm]?[jt]sx?)?$/

function importedPaths(root: Node): { source: string; node: Node }[] {
  const found: { source: string; node: Node }[] = []
  for (const node of walk(root)) {
    if (
      (node.type === 'ImportDeclaration' ||
        node.type === 'ExportNamedDeclaration' ||
        node.type === 'ExportAllDeclaration') &&
      node.source
    ) {
      found.push({ source: node.source.value, node })
    }
    if (
      node.type === 'ImportExpression' &&
      node.source.type === 'StringLiteral'
    ) {
      found.push({ source: node.source.value, node })
    }
    if (node.type === 'CallExpression') {
      const isRequire =
        node.callee.type === 'Identifier' && node.callee.name === 'require'
      const [first] = node.arguments
      if (isRequire && first?.type === 'StringLiteral') {
        found.push({ source: first.value, node })
      }
    }
  }
  return found
}

function importsTestCode(fromPath: string, source: string): boolean {
  if (SPEC_IMPORT.test(source)) {
    return true
  }
  if (!source.startsWith('.')) {
    return false
  }
  const resolved = posix.normalize(posix.join(posix.dirname(fromPath), source))
  return isTestCode(resolved) || isSpec(`${resolved}.ts`)
}

function checkScript(path: string, source: string): Violation[] {
  let root: Node
  try {
    root = parseScript(path, source)
  } catch (error) {
    return parseFailure(error)
  }
  return importedPaths(root)
    .filter((entry) => importsTestCode(path, entry.source))
    .map((entry) => ({
      line: lineOf(entry.node),
      message: `imports ${entry.source}: ${MESSAGE}`,
    }))
}

export const productionImports: Convention = {
  name: 'production-imports',
  appliesTo: isProductionCode,
  check(path: string, source: string): Violation[] {
    if (isScript(path)) {
      return checkScript(path, source)
    }
    if (path.endsWith('.php')) {
      return matchingLines(source, PHP_TEST_INCLUDE).map((line) => ({
        line,
        message: MESSAGE,
      }))
    }
    return []
  },
}
