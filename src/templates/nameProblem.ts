import { __ } from '@wordpress/i18n'

/** A name the server refused, and why. */
export interface RefusedName {
  name: string
  message: string
}

/** What is wrong with a template's name, once saving it was tried. */
export function nameProblem(
  name: string,
  triedEmpty: boolean,
  refused: RefusedName | null,
): string | undefined {
  if (name.trim() === '') {
    return triedEmpty
      ? __('Enter a name for the template.', 'lumen-portfolio')
      : undefined
  }
  return refused?.name === name.trim() ? refused.message : undefined
}
