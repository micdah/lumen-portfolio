import { addQueryArgs } from '@wordpress/url'
import { type GalleryLimits, parseLimits } from '../gallery/settings.ts'

/** What the server passes to the admin screens (Admin/Pages.php). */
export interface AdminContext {
  screen: 'templates' | 'settings'
  templatesUrl: string
  settingsUrl: string
  uploadUrl: string
  limits: GalleryLimits
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function adminContext(): AdminContext {
  const admin = (window.lumenPortfolio?.admin ?? {}) as Record<string, unknown>
  return {
    screen: admin.screen === 'settings' ? 'settings' : 'templates',
    templatesUrl: text(admin.templatesUrl),
    settingsUrl: text(admin.settingsUrl),
    uploadUrl: text(admin.uploadUrl),
    limits: parseLimits(window.lumenPortfolio?.gallery),
  }
}

export function editUrl(context: AdminContext, key: string): string {
  return addQueryArgs(context.templatesUrl, { template: key })
}

export function newUrl(context: AdminContext): string {
  return addQueryArgs(context.templatesUrl, { action: 'new' })
}
