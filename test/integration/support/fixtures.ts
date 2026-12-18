import { type Browser, test as base, type Page } from '@playwright/test'

interface VisitorArguments {
  browser: Browser
  baseURL: string | undefined
}

/** Adds `visitor`: a logged-out page beside the admin's `page`. */
export const test = base.extend<{ visitor: Page }>({
  visitor: async (
    { browser, baseURL }: VisitorArguments,
    use: (page: Page) => Promise<void>,
  ): Promise<void> => {
    const context = await browser.newContext({ baseURL })
    await use(await context.newPage())
    await context.close()
  },
})

export { expect } from '@playwright/test'
