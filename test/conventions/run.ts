import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import type { Convention } from './convention.ts'
import { fixedWaits } from './fixed-waits.ts'
import { productionImports } from './production-imports.ts'
import { textDomain } from './text-domain.ts'

const conventions: Convention[] = [textDomain, fixedWaits, productionImports]

/** Tracked and new files, so ignored output such as build/ is skipped. */
function repositoryFiles(): string[] {
  const output = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { encoding: 'utf8' },
  )
  return output.split('\0').filter((path) => path !== '' && existsSync(path))
}

let failures = 0
for (const path of repositoryFiles()) {
  const applicable = conventions.filter((convention) =>
    convention.appliesTo(path),
  )
  if (applicable.length === 0) {
    continue
  }
  const source = readFileSync(path, 'utf8')
  for (const convention of applicable) {
    for (const violation of convention.check(path, source)) {
      failures++
      console.error(
        `${path}:${violation.line}: [${convention.name}] ${violation.message}`,
      )
    }
  }
}

if (failures > 0) {
  console.error(`${failures} convention violation(s).`)
  process.exit(1)
}
console.log('Conventions: no violations.')
