import { speak } from '@wordpress/a11y'
import {
  Button,
  Modal,
  Notice,
  TextareaControl,
  TextControl,
} from '@wordpress/components'
import { useRef, useState } from '@wordpress/element'
import { __ } from '@wordpress/i18n'
import type { FormEvent, ReactElement } from 'react'
import {
  createTemplate,
  errorMessage,
  isNameTaken,
  type TemplateRecord,
} from '../templates/api.ts'
import { nameProblem, type RefusedName } from '../templates/nameProblem.ts'
import type { TemplateSettings } from './settings.ts'
import '../components/invalid-field.css'

interface Props {
  initialName: string
  settings: TemplateSettings
  onSaved: (template: TemplateRecord) => void
  onClose: () => void
}

/** Asks for a name, then creates a template with the gallery's current look. */
export function SaveAsTemplate({
  initialName,
  settings,
  onSaved,
  onClose,
}: Props): ReactElement {
  const [name, setName] = useState(initialName)
  const [description, setDescription] = useState('')
  const [triedEmpty, setTriedEmpty] = useState(false)
  const [refused, setRefused] = useState<RefusedName | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const nameError = nameProblem(name, triedEmpty, refused)
  const nameField = useRef<HTMLInputElement>(null)

  // Closing can't take back a save that is under way.
  function close(): void {
    if (!isSaving) {
      onClose()
    }
  }

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault()
    if (isSaving) {
      return
    }
    if (name.trim() === '') {
      setTriedEmpty(true)
      nameField.current?.focus()
      return
    }
    setIsSaving(true)
    setError(undefined)
    setRefused(null)
    try {
      onSaved(
        await createTemplate({
          name: name.trim(),
          description: description.trim(),
          settings,
        }),
      )
    } catch (caught) {
      setIsSaving(false)
      if (
        isNameTaken(caught) &&
        nameField.current?.value.trim() === name.trim()
      ) {
        const message = errorMessage(caught, '')
        setRefused({ name: name.trim(), message })
        speak(message, 'assertive')
        nameField.current.focus()
        return
      }
      setError(
        errorMessage(
          caught,
          __('The template couldn’t be saved. Try again.', 'lumen-portfolio'),
        ),
      )
    }
  }

  return (
    <Modal
      title={__('Save as new template', 'lumen-portfolio')}
      onRequestClose={close}
      size="small"
    >
      <form onSubmit={submit} className="lumen-portfolio-save-as">
        <p>
          {__(
            'The new template gets this gallery’s current look. The gallery then links to it, so it has no overrides.',
            'lumen-portfolio',
          )}
        </p>
        {error !== undefined && (
          <Notice status="error" isDismissible={false}>
            {error}
          </Notice>
        )}
        <TextControl
          __next40pxDefaultSize
          __nextHasNoMarginBottom
          ref={nameField}
          label={__('Name', 'lumen-portfolio')}
          value={name}
          onChange={setName}
          aria-invalid={nameError !== undefined}
          help={nameError}
          className={
            nameError === undefined ? undefined : 'lumen-portfolio-invalid'
          }
        />
        <TextareaControl
          __nextHasNoMarginBottom
          label={__('Description (optional)', 'lumen-portfolio')}
          value={description}
          onChange={setDescription}
          rows={2}
        />
        <div className="lumen-portfolio-save-as__actions">
          <Button
            __next40pxDefaultSize
            variant="tertiary"
            onClick={close}
            disabled={isSaving}
            accessibleWhenDisabled
          >
            {__('Cancel', 'lumen-portfolio')}
          </Button>
          <Button
            __next40pxDefaultSize
            variant="primary"
            type="submit"
            isBusy={isSaving}
            disabled={isSaving}
            accessibleWhenDisabled
          >
            {__('Save template', 'lumen-portfolio')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
