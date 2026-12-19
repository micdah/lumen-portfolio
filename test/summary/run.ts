import { existsSync, readFileSync } from 'node:fs'
import { parseJUnit } from './junit.ts'
import { renderSummary, type Suite } from './markdown.ts'

// Usage: node test/summary/run.ts "<label>=<junit.xml>" ...
// Prints the Markdown summary; CI appends it to the run's summary page.
const suites: Suite[] = process.argv.slice(2).map((argument): Suite => {
  const separator = argument.lastIndexOf('=')
  if (separator < 1) {
    throw new Error(`Expected "<label>=<junit.xml>", got "${argument}"`)
  }
  const label = argument.slice(0, separator)
  const path = argument.slice(separator + 1)
  if (!existsSync(path)) {
    return { label, run: null }
  }
  return { label, run: parseJUnit(readFileSync(path, 'utf8'), process.cwd()) }
})

process.stdout.write(renderSummary(suites))
