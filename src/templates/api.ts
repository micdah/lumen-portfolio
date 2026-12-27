import apiFetch from '@wordpress/api-fetch'
import type { TemplateSettings } from '../gallery/settings.ts'

/** A block type that has templates. Mirrors BlockType in PHP. */
export type BlockType = 'gallery'

/** A template as the plugin's REST routes return it (TemplateRoutes.php). */
export interface TemplateRecord {
  key: string
  block: BlockType
  name: string
  description: string
  settings: TemplateSettings
  isDefault: boolean
  /** How many places use it; only in lists asked with usage. */
  usage?: number
}

/** A post that uses a template. */
export interface Place {
  id: number
  title: string
  status: string
  statusLabel: string
  type: string
  typeLabel: string
  editUrl: string
}

export interface TemplateInput {
  name?: string
  description?: string
  settings?: TemplateSettings
}

const ROOT = '/lumen-portfolio/v1'

export async function fetchTemplates(
  options: { usage?: boolean } = {},
): Promise<TemplateRecord[]> {
  const usage = options.usage === true ? '&usage=true' : ''
  return await apiFetch<TemplateRecord[]>({
    path: `${ROOT}/templates?block=gallery${usage}`,
  })
}

export async function fetchTemplate(key: string): Promise<TemplateRecord> {
  return await apiFetch<TemplateRecord>({ path: `${ROOT}/templates/${key}` })
}

export async function createTemplate(
  input: TemplateInput,
): Promise<TemplateRecord> {
  return await apiFetch<TemplateRecord>({
    path: `${ROOT}/templates`,
    method: 'POST',
    data: { block: 'gallery', ...input },
  })
}

export async function updateTemplate(
  key: string,
  input: TemplateInput,
): Promise<TemplateRecord> {
  return await apiFetch<TemplateRecord>({
    path: `${ROOT}/templates/${key}`,
    method: 'POST',
    data: input,
  })
}

export async function deleteTemplate(key: string): Promise<void> {
  await apiFetch({ path: `${ROOT}/templates/${key}`, method: 'DELETE' })
}

export async function fetchPlaces(key: string): Promise<Place[]> {
  return await apiFetch<Place[]>({ path: `${ROOT}/templates/${key}/usage` })
}

export interface PluginSettings {
  defaultTemplates: { gallery: string | null }
}

export async function fetchSettings(): Promise<PluginSettings> {
  return await apiFetch<PluginSettings>({ path: `${ROOT}/settings` })
}

export async function saveSettings(
  settings: PluginSettings,
): Promise<PluginSettings> {
  return await apiFetch<PluginSettings>({
    path: `${ROOT}/settings`,
    method: 'POST',
    data: settings,
  })
}

/** Whether a save was refused because another template has the name. */
export function isNameTaken(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'lumen_portfolio_template_name_taken'
  )
}

/** The places in an "in use" refusal, or null for any other error. */
export function refusedPlaces(error: unknown): Place[] | null {
  if (typeof error !== 'object' || error === null) {
    return null
  }
  const { code, data } = error as {
    code?: unknown
    data?: { places?: unknown }
  }
  if (code !== 'lumen_portfolio_template_in_use') {
    return null
  }
  return Array.isArray(data?.places) ? (data.places as Place[]) : []
}

/** An error's message from the server, or a fallback. */
export function errorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const { message } = error as { message?: unknown }
    if (typeof message === 'string' && message !== '') {
      return message
    }
  }
  return fallback
}
