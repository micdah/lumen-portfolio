import { describe, expect, it } from 'vitest'
import { parseJUnit } from './junit.ts'

const vitest = `<?xml version="1.0" encoding="UTF-8" ?>
<testsuites name="vitest tests" tests="3" failures="1" errors="0" time="0.5">
  <testsuite name="src/a.spec.ts" tests="3" time="0.4">
    <testcase classname="src/a.spec.ts" name="group &gt; passes" time="0.1">
    </testcase>
    <testcase classname="src/a.spec.ts" name="group &gt; fails" time="0.2">
      <failure message="expected 1 to be 2" type="AssertionError">
AssertionError: expected 1 to be 2 &lt;- here
      </failure>
    </testcase>
    <testcase classname="src/a.spec.ts" name="is skipped" time="0">
      <skipped/>
    </testcase>
  </testsuite>
</testsuites>`

const phpunit = `<?xml version="1.0" encoding="UTF-8"?>
<testsuites>
  <testsuite name="/repo/phpunit.xml.dist" tests="2" time="0.002">
    <testsuite name="unit" tests="2" time="0.002">
      <testcase name="clamps" file="/repo/includes/A.spec.php" classname="A" time="0.001"/>
      <testcase name="errors" file="/repo/includes/A.spec.php" classname="A" time="0.001">
        <error type="TypeError">TypeError: boom</error>
      </testcase>
    </testsuite>
  </testsuite>
</testsuites>`

const playwright = `<testsuites id="" name="" tests="1" failures="1" skipped="0" errors="0" time="12.5">
<testsuite name="gallery/editor.test.ts" timestamp="" hostname="chromium" tests="1" time="9">
<testcase name="a deleted image is reported" classname="gallery/editor.test.ts" time="9">
<failure message="editor.test.ts:3:1 a deleted image is reported" type="FAILURE">
<![CDATA[  Error: expect(locator).toBeVisible() failed\u001b[2m <- dim\u001b[22m]]>
</failure>
</testcase>
</testsuite>
</testsuites>`

describe('parseJUnit', () => {
  it('reads Vitest reports', () => {
    const run = parseJUnit(vitest, '/repo')
    expect(run.seconds).toBe(0.5)
    expect(run.cases.map((test) => [test.name, test.outcome])).toEqual([
      ['group > passes', 'passed'],
      ['group > fails', 'failed'],
      ['is skipped', 'skipped'],
    ])
    expect(run.cases[0]?.file).toBe('src/a.spec.ts')
    expect(run.cases[1]?.message).toBe(
      'AssertionError: expected 1 to be 2 <- here',
    )
  })

  it('reads PHPUnit reports, with file paths relative to the repository', () => {
    const run = parseJUnit(phpunit, '/repo')
    expect(run.seconds).toBe(0.002)
    expect(run.cases.map((test) => test.outcome)).toEqual(['passed', 'failed'])
    expect(run.cases[0]?.file).toBe('includes/A.spec.php')
    expect(run.cases[1]?.message).toBe('TypeError: boom')
  })

  it('reads Playwright reports, without terminal colour codes', () => {
    const run = parseJUnit(playwright, '/repo')
    expect(run.seconds).toBe(12.5)
    expect(run.cases[0]?.outcome).toBe('failed')
    expect(run.cases[0]?.message).toBe(
      'Error: expect(locator).toBeVisible() failed <- dim',
    )
  })

  it('falls back to the sum of the tests without a total time', () => {
    const xml =
      '<testsuites><testcase name="a" time="1"/><testcase name="b" time="2"/></testsuites>'
    expect(parseJUnit(xml, '/repo').seconds).toBe(3)
  })
})
