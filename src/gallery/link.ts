import type { TemplateRecord } from '../templates/api.ts'
import { isTemplateKey } from './settings.ts'

/** How a gallery relates to its template. */
export type Link =
  | { kind: 'linked'; template: TemplateRecord }
  | { kind: 'none' }
  | { kind: 'missing'; key: string }
  /** The templates haven't loaded, so the template isn't known yet. */
  | { kind: 'loading'; key: string }
  /** Loading the templates failed. */
  | { kind: 'failed'; key: string }

export function templateLink(
  key: string | undefined,
  templates: TemplateRecord[] | null,
  failed: boolean,
): Link {
  if (!isTemplateKey(key)) {
    return { kind: 'none' }
  }
  if (templates === null) {
    return { kind: failed ? 'failed' : 'loading', key }
  }
  const template = templates.find((candidate) => candidate.key === key)
  return template === undefined
    ? { kind: 'missing', key }
    : { kind: 'linked', template }
}
